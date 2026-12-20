from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import create_access_token, get_current_user, hash_password, require_hr, verify_password
from app.database import get_db
from app.models import User
from app.schemas import (
    AuthResponse,
    DemoLoginRequest,
    HrProfileUpdate,
    OtpVerifyRequest,
    UserLogin,
    UserOut,
    UserRegister,
)
from app.utils import serialize_user_with_trust
from app.verification import ai_verify_organization, extract_website_domain

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    email_clean = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists. Please sign in instead.",
        )

    is_verified = True
    is_suspicious = False
    ai_trust_score = 92
    ai_notes = "Candidate profile verified"
    website_domain = extract_website_domain(payload.company_website)
    org_type = payload.org_type or "corporate"

    if payload.role == "hr":
        if not payload.company_name or not payload.company_name.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Company or college name is required for recruiter registration.",
            )
        allowed, flagged_suspicious, score, reason, verified_website = ai_verify_organization(
            email=email_clean,
            full_name=payload.full_name.strip(),
            org_type=org_type,
            company_name=payload.company_name.strip(),
            company_website=payload.company_website,
            linkedin_or_cin_url=payload.linkedin_or_cin_url,
        )
        if not allowed or flagged_suspicious:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=reason)
        website_domain = verified_website
        is_verified = True
        is_suspicious = False
        ai_trust_score = score
        ai_notes = reason

    user = User(
        email=email_clean,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role=payload.role,
        candidate_type=payload.candidate_type or ("student" if payload.role == "candidate" else None),
        org_type=org_type if payload.role == "hr" else None,
        company_name=payload.company_name.strip() if payload.company_name else None,
        company_website=website_domain if payload.role == "hr" else None,
        linkedin_or_cin_url=payload.linkedin_or_cin_url.strip() if payload.linkedin_or_cin_url else None,
        is_verified=is_verified,
        is_suspicious=is_suspicious,
        ai_trust_score=ai_trust_score,
        ai_verification_notes=ai_notes,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user_with_trust(user, live_dns=True))


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found. Please register as a new user first.",
        )
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if getattr(user, "is_blocked", False):
        reason = f" Reason: {user.blocked_reason}" if user.blocked_reason else ""
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account has been blocked by the platform administrator.{reason}",
        )

    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user_with_trust(user, live_dns=False))


@router.post("/demo-login", response_model=AuthResponse)
def demo_login(payload: DemoLoginRequest, db: Session = Depends(get_db)):
    role_map = {
        "candidate": "aarav.sharma@skillsync.dev",
        "hr": "priya.nair@razorpay.com",
        "college": "campus-hackathon@iitb.ac.in",
        "hr_unverified": "hr-pending@freshworks.com",
    }
    target_email = role_map[payload.role]
    user = db.query(User).filter(User.email == target_email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo account not seeded")

    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user_with_trust(user, live_dns=False))


@router.post("/verify-otp", response_model=UserOut)
def verify_otp(
    payload: OtpVerifyRequest,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    if hr_user.is_suspicious:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="AI Trust Guard flagged this account as suspicious. Posting remains disabled.",
        )
    if hr_user.is_verified:
        return UserOut.model_validate(hr_user)
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if not hr_user.otp_code or hr_user.otp_code != payload.otp_code.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid 6-digit OTP code")
    if hr_user.otp_expires_at and hr_user.otp_expires_at < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP expired.")

    hr_user.is_verified = True
    hr_user.otp_code = None
    hr_user.otp_expires_at = None
    db.commit()
    db.refresh(hr_user)
    return UserOut.model_validate(hr_user)


@router.patch("/hr-profile", response_model=UserOut)
def update_hr_profile(
    payload: HrProfileUpdate,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    if payload.company_name and payload.company_name.strip():
        hr_user.company_name = payload.company_name.strip()
    if payload.company_website is not None:
        hr_user.company_website = extract_website_domain(payload.company_website)
    if payload.linkedin_or_cin_url is not None:
        hr_user.linkedin_or_cin_url = payload.linkedin_or_cin_url.strip() or None
    db.commit()
    db.refresh(hr_user)
    return UserOut.model_validate(hr_user)


@router.get("/demo-accounts")
def list_demo_accounts(db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.id.asc()).all()
    return [
        {
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "candidate_type": u.candidate_type,
            "org_type": u.org_type,
            "company_name": u.company_name,
            "is_verified": u.is_verified,
            "is_suspicious": u.is_suspicious,
            "ai_trust_score": u.ai_trust_score,
        }
        for u in users
    ]


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return serialize_user_with_trust(current_user, live_dns=True)
