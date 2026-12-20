from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth import require_super_admin
from app.database import get_db
from app.models import Application, ContactInquiry, Job, JobReport, Resume, User
from app.utils import (
    parse_json_dict,
    parse_json_list,
    serialize_application,
    serialize_job,
    serialize_user_with_trust,
)

router = APIRouter(prefix="/api/admin", tags=["Super Admin"])


class UserTrustUpdate(BaseModel):
    is_verified: Optional[bool] = None
    is_suspicious: Optional[bool] = None
    is_blocked: Optional[bool] = None
    blocked_reason: Optional[str] = None
    action: Optional[str] = None  # "keep" | "flag" | "block" | "unblock"


class JobVisibilityUpdate(BaseModel):
    is_hidden: Optional[bool] = None
    is_active: Optional[bool] = None
    reset_flags: bool = False


def _serialize_user_summary(u: User) -> dict:
    return {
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
        "is_blocked": bool(getattr(u, "is_blocked", False)),
        "blocked_reason": getattr(u, "blocked_reason", None),
        "ai_trust_score": u.ai_trust_score,
        "ai_verification_notes": u.ai_verification_notes,
        "jobs_count": len(u.jobs_posted),
        "applications_count": len(u.applications),
        "reports_filed_count": len(u.job_reports),
        "has_resume": u.resume is not None,
        "resume_id": u.resume.id if u.resume else None,
        "resume_filename": u.resume.filename if u.resume else None,
        "created_at": u.created_at,
    }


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
        "blocked_users": db.query(User).filter(User.is_blocked.is_(True)).count(),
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
    return [_serialize_user_summary(u) for u in users]


@router.get("/users/{user_id}")
def get_user_profile_admin(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    summary = _serialize_user_summary(user)

    # Trust breakdown for HR / College accounts
    trust_breakdown = None
    if user.role == "hr":
        try:
            serialized = serialize_user_with_trust(user, live_dns=True)
            trust_breakdown = (
                serialized.trust_breakdown.model_dump()
                if serialized.trust_breakdown
                else None
            )
        except Exception:
            trust_breakdown = None

    # Everything this user has posted (jobs/internships/hackathons) + reports on each post
    posted_jobs = []
    for j in sorted(user.jobs_posted, key=lambda x: x.created_at, reverse=True):
        j_data = serialize_job(j).model_dump()
        j_data["applications_count"] = len(j.applications)
        j_data["reports"] = [
            {
                "id": rep.id,
                "reason": rep.reason,
                "details": rep.details,
                "reporter_name": rep.reporter.full_name if rep.reporter else "Unknown",
                "reporter_email": rep.reporter.email if rep.reporter else "Unknown",
                "created_at": rep.created_at,
            }
            for rep in sorted(j.reports, key=lambda r: r.created_at, reverse=True)
        ]
        posted_jobs.append(j_data)

    # Resume details (with links, phone, skills, projects, ATS score)
    resume_detail = None
    if user.resume:
        r = user.resume
        resume_detail = {
            "id": r.id,
            "filename": r.filename,
            "detected_domain": r.detected_domain,
            "secondary_domains": parse_json_list(r.secondary_domains),
            "experience_level": r.experience_level,
            "education_branch": r.education_branch,
            "phone": r.phone,
            "links": parse_json_list(r.links),
            "extracted_skills": parse_json_list(r.extracted_skills),
            "projects": parse_json_list(r.projects),
            "ats_score": r.ats_score,
            "ats_breakdown": parse_json_dict(r.ats_breakdown),
            "improvement_tips": parse_json_list(r.improvement_tips),
            "updated_at": r.updated_at,
        }

    # Applications submitted by this user
    apps_submitted = [
        serialize_application(a).model_dump()
        for a in sorted(user.applications, key=lambda x: x.applied_at, reverse=True)
    ]

    # Reports filed by this user against other listings
    reports_filed = [
        {
            "id": rep.id,
            "job_id": rep.job_id,
            "job_title": rep.job.title if rep.job else "Deleted listing",
            "company_name": rep.job.company_name if rep.job else "—",
            "reason": rep.reason,
            "details": rep.details,
            "created_at": rep.created_at,
        }
        for rep in sorted(user.job_reports, key=lambda r: r.created_at, reverse=True)
    ]

    # Contact inquiries submitted using this user's email
    inquiries = (
        db.query(ContactInquiry)
        .filter(ContactInquiry.email.ilike(user.email))
        .order_by(ContactInquiry.created_at.desc())
        .all()
    )
    inquiry_items = [
        {
            "id": inq.id,
            "name": inq.name,
            "email": inq.email,
            "subject": inq.subject,
            "message": inq.message,
            "created_at": inq.created_at,
        }
        for inq in inquiries
    ]

    # Collect known phone & external profile links for quick scanning
    phones = []
    if resume_detail and resume_detail["phone"]:
        phones.append(resume_detail["phone"])
    for a in apps_submitted:
        if a.get("applicant_phone") and a["applicant_phone"] not in phones:
            phones.append(a["applicant_phone"])

    profile_links = []
    if user.linkedin_or_cin_url:
        profile_links.append({"label": "LinkedIn / CIN", "url": user.linkedin_or_cin_url})
    if user.company_website:
        site = user.company_website
        url = site if site.startswith(("http://", "https://")) else f"https://{site}"
        profile_links.append({"label": "Official Website", "url": url})
    if resume_detail:
        for link in resume_detail["links"]:
            if link and not any(item["url"] == link for item in profile_links):
                lbl = "LinkedIn" if "linkedin.com" in link.lower() else "GitHub" if "github.com" in link.lower() else "Profile Link"
                profile_links.append({"label": lbl, "url": link})
    for a in apps_submitted:
        purl = a.get("portfolio_url")
        if purl and not any(item["url"] == purl for item in profile_links):
            lbl = "LinkedIn" if "linkedin.com" in purl.lower() else "GitHub" if "github.com" in purl.lower() else "Portfolio"
            profile_links.append({"label": lbl, "url": purl})

    return {
        "user": summary,
        "trust_breakdown": trust_breakdown,
        "phones": phones,
        "profile_links": profile_links,
        "jobs_posted": posted_jobs,
        "resume": resume_detail,
        "applications": apps_submitted,
        "reports_filed": reports_filed,
        "inquiries": inquiry_items,
    }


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

    action = (payload.action or "").strip().lower()
    jobs_hidden_count = 0

    if action == "keep":
        user.is_verified = True
        user.is_suspicious = False
        user.is_blocked = False
        user.blocked_reason = None
        user.ai_trust_score = max(user.ai_trust_score or 90, 90)
        user.ai_verification_notes = "Kept & verified by Super Admin."
    elif action == "flag":
        user.is_suspicious = True
        user.is_verified = False
        user.ai_trust_score = min(user.ai_trust_score or 30, 35)
        user.ai_verification_notes = payload.blocked_reason or "Flagged as suspicious by Super Admin."
    elif action == "block":
        user.is_blocked = True
        user.is_suspicious = True
        user.is_verified = False
        user.blocked_reason = (payload.blocked_reason or "").strip() or "Blocked by Super Admin for policy review."
        user.ai_trust_score = min(user.ai_trust_score or 10, 15)
        user.ai_verification_notes = f"Blocked by Super Admin: {user.blocked_reason}"
        # Hide all listings posted by this blocked user immediately
        for job in user.jobs_posted:
            if not job.is_hidden or job.is_active:
                job.is_hidden = True
                job.is_active = False
                jobs_hidden_count += 1
    elif action == "unblock":
        user.is_blocked = False
        user.blocked_reason = None
        user.is_verified = True
        user.is_suspicious = False
        user.ai_trust_score = max(user.ai_trust_score or 85, 85)
        user.ai_verification_notes = "Unblocked & restored by Super Admin."
    else:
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
        if payload.is_blocked is not None:
            user.is_blocked = payload.is_blocked
            if payload.is_blocked:
                user.is_verified = False
                user.is_suspicious = True
                user.blocked_reason = (payload.blocked_reason or "").strip() or "Blocked by Super Admin."
                for job in user.jobs_posted:
                    job.is_hidden = True
                    job.is_active = False
                    jobs_hidden_count += 1
            else:
                user.blocked_reason = None

    db.commit()
    db.refresh(user)
    res = _serialize_user_summary(user)
    res["jobs_hidden_count"] = jobs_hidden_count
    return res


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


@router.get("/jobs/{job_id}/applicants")
def get_job_applicants_admin(
    job_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_super_admin),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    job_data = serialize_job(job).model_dump()
    job_data["hr_name"] = job.hr_user.full_name if job.hr_user else "Unknown"
    job_data["applications_count"] = len(job.applications)

    reports = [
        {
            "id": rep.id,
            "reason": rep.reason,
            "details": rep.details,
            "reporter_name": rep.reporter.full_name if rep.reporter else "Unknown",
            "reporter_email": rep.reporter.email if rep.reporter else "Unknown",
            "created_at": rep.created_at,
        }
        for rep in sorted(job.reports, key=lambda r: r.created_at, reverse=True)
    ]

    applicants = []
    sorted_apps = sorted(job.applications, key=lambda a: (a.match_score or 0.0, a.applied_at), reverse=True)
    for a in sorted_apps:
        item = serialize_application(a).model_dump()
        cand = a.candidate
        res = a.resume
        item["candidate_is_blocked"] = bool(getattr(cand, "is_blocked", False)) if cand else False
        item["candidate_is_suspicious"] = bool(cand.is_suspicious) if cand else False
        item["candidate_account_email"] = cand.email if cand else item["candidate_email"]
        item["resume_links"] = parse_json_list(res.links) if res else []
        item["resume_projects"] = parse_json_list(res.projects) if res else []
        item["resume_skills"] = parse_json_list(res.extracted_skills) if res else []
        applicants.append(item)

    return {
        "job": job_data,
        "applicants_count": len(applicants),
        "applicants": applicants,
        "reports": reports,
    }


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
        job.is_active = True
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
