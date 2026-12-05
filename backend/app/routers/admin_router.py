from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth import require_super_admin
from app.database import get_db
from app.models import Application, ContactInquiry, Job, Resume, User
from app.utils import serialize_application, serialize_job

router = APIRouter(prefix="/api/admin", tags=["Super Admin"])


class UserTrustUpdate(BaseModel):
    is_verified: Optional[bool] = None
    is_suspicious: Optional[bool] = None


class JobVisibilityUpdate(BaseModel):
    is_hidden: Optional[bool] = None
    is_active: Optional[bool] = None
    reset_flags: bool = False


@router.get("/overview")
def admin_overview(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    return {
        "total_users": db.query(User).filter(User.role != "super_admin").count(),
        "total_candidates": db.query(User).filter(User.role == "candidate").count(),
        "total_hrs": db.query(User).filter(User.role == "hr").count(),
        "suspicious_hrs": db.query(User).filter(User.role == "hr", User.is_suspicious.is_(True)).count(),
        "total_jobs": db.query(Job).count(),
        "hidden_jobs": db.query(Job).filter(Job.is_hidden.is_(True)).count(),
        "total_applications": db.query(Application).count(),
        "total_resumes": db.query(Resume).count(),
        "total_inquiries": db.query(ContactInquiry).count(),
    }


@router.get("/users")
def list_all_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    users = db.query(User).order_by(User.created_at.desc(), User.id.asc()).all()
    result = []
    for u in users:
        result.append(
            {
                "id": u.id,
                "full_name": u.full_name,
                "email": u.email,
                "role": u.role,
                "candidate_type": u.candidate_type,
                "org_type": u.org_type,
                "company_name": u.company_name,
                "company_website": u.company_website,
                "linkedin_or_cin_url": u.linkedin_or_cin_url,
                "is_verified": u.is_verified,
                "is_suspicious": u.is_suspicious,
                "ai_trust_score": u.ai_trust_score,
                "ai_verification_notes": u.ai_verification_notes,
                "jobs_count": len(u.jobs_posted),
                "applications_count": len(u.applications),
                "has_resume": u.resume is not None,
                "resume_id": u.resume.id if u.resume else None,
                "resume_filename": u.resume.filename if u.resume else None,
                "created_at": u.created_at,
            }
        )
    return result


@router.patch("/users/{user_id}/trust")
def update_user_trust(
    user_id: int,
    payload: UserTrustUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.role == "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot modify Super Admin trust state")

    if payload.is_verified is not None:
        user.is_verified = payload.is_verified
    if payload.is_suspicious is not None:
        user.is_suspicious = payload.is_suspicious
        if payload.is_suspicious:
            user.is_verified = False
            user.ai_trust_score = min(user.ai_trust_score or 30, 35)
            user.ai_verification_notes = "Flagged as suspicious by Super Admin."
        else:
            user.is_verified = True
            user.ai_trust_score = max(user.ai_trust_score or 90, 90)
            user.ai_verification_notes = "Approved & verified by Super Admin."

    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "is_verified": user.is_verified,
        "is_suspicious": user.is_suspicious,
        "ai_trust_score": user.ai_trust_score,
        "ai_verification_notes": user.ai_verification_notes,
    }


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.role == "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot remove the platform Super Admin")

    db.delete(user)
    db.commit()


@router.get("/jobs")
def list_all_jobs_admin(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    items = []
    for j in jobs:
        data = serialize_job(j).model_dump()
        data["applications_count"] = len(j.applications)
        data["hr_name"] = j.hr_user.full_name if j.hr_user else "Unknown"
        items.append(data)
    return items


@router.patch("/jobs/{job_id}/visibility")
def update_job_visibility(
    job_id: int,
    payload: JobVisibilityUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if payload.is_hidden is not None:
        job.is_hidden = payload.is_hidden
    if payload.is_active is not None:
        job.is_active = payload.is_active
    if payload.reset_flags:
        job.flag_count = 0
        job.is_hidden = False
    db.commit()
    db.refresh(job)
    return serialize_job(job)


@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job_admin(
    job_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    db.delete(job)
    db.commit()


@router.get("/applications")
def list_all_applications_admin(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    apps = db.query(Application).order_by(Application.applied_at.desc()).all()
    return [serialize_application(a) for a in apps]


@router.delete("/applications/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application_admin(
    application_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    db.delete(app)
    db.commit()


@router.get("/inquiries")
def list_contact_inquiries(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    rows = db.query(ContactInquiry).order_by(ContactInquiry.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "email": r.email,
            "subject": r.subject,
            "message": r.message,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.delete("/inquiries/{inquiry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact_inquiry(
    inquiry_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    row = db.query(ContactInquiry).filter(ContactInquiry.id == inquiry_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inquiry not found")
    db.delete(row)
    db.commit()
