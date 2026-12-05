import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.auth import require_candidate, require_hr
from app.database import get_db
from app.ml_engine import compute_job_match
from app.models import Application, Job, Notification, Resume, User
from app.schemas import ApplicationCreate, ApplicationOut, ApplicationStatusUpdate
from app.utils import parse_json_list, serialize_application

router = APIRouter(prefix="/api/applications", tags=["Applications"])


@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_to_job(
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    job = db.query(Job).filter(Job.id == payload.job_id, Job.is_active.is_(True)).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    existing = (
        db.query(Application)
        .filter(Application.job_id == job.id, Application.candidate_id == candidate.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You have already applied to this role")

    resume = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    req_skills = parse_json_list(job.required_skills)

    if resume:
        match_data = compute_job_match(
            resume_text=resume.raw_text,
            resume_domain=resume.detected_domain,
            resume_skills=parse_json_list(resume.extracted_skills),
            job_title=job.title,
            job_domain=job.domain,
            job_description=job.description,
            job_required_skills=req_skills,
        )
        match_score = match_data["match_score"]
        matched_skills = match_data["matched_skills"]
        missing_skills = match_data["missing_skills"]
    else:
        manual_skills = [s.strip().lower() for s in (payload.skills_summary or "").split(",") if s.strip()]
        matched_skills = [s for s in req_skills if s.lower() in manual_skills or any(m in s.lower() for m in manual_skills)]
        missing_skills = [s for s in req_skills if s not in matched_skills]
        match_score = round((len(matched_skills) / max(len(req_skills), 1)) * 75.0, 1) if manual_skills else 0.0

    application = Application(
        job_id=job.id,
        candidate_id=candidate.id,
        resume_id=resume.id if resume else None,
        match_score=match_score,
        matched_skills=json.dumps(matched_skills),
        missing_skills=json.dumps(missing_skills),
        applicant_name=(payload.applicant_name or candidate.full_name).strip(),
        applicant_email=(payload.applicant_email or candidate.email).lower(),
        applicant_phone=payload.applicant_phone.strip() if payload.applicant_phone else (resume.phone if resume else None),
        applicant_type=payload.applicant_type or candidate.candidate_type or "student",
        education_branch=payload.education_branch.strip() if payload.education_branch else (resume.education_branch if resume else None),
        experience_level=payload.experience_level.strip() if payload.experience_level else (resume.experience_level if resume else None),
        skills_summary=payload.skills_summary.strip() if payload.skills_summary else (", ".join(parse_json_list(resume.extracted_skills)) if resume else None),
        portfolio_url=payload.portfolio_url.strip() if payload.portfolio_url else None,
        cover_note=payload.cover_note.strip() if payload.cover_note else None,
        status="Applied",
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return serialize_application(application)


@router.get("/mine", response_model=list[ApplicationOut])
def list_my_applications(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    apps = (
        db.query(Application)
        .filter(Application.candidate_id == candidate.id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    return [serialize_application(a) for a in apps]


@router.get("/hr", response_model=list[ApplicationOut])
def list_hr_applications(
    job_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    query = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(Job.hr_id == hr_user.id)
    )
    if job_id is not None:
        query = query.filter(Application.job_id == job_id)

    apps = query.order_by(Application.match_score.desc(), Application.applied_at.desc()).all()
    return [serialize_application(a) for a in apps]


@router.patch("/{application_id}/status", response_model=ApplicationOut)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(Application.id == application_id, Job.hr_id == hr_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    application.status = payload.status

    if payload.status in {"Shortlisted", "Interview"}:
        job = application.job
        cand_name = application.applicant_name or application.candidate.full_name
        if payload.status == "Shortlisted":
            notif_type = "shortlisted"
            notif_title = f"Congratulations! Shortlisted at {job.company_name}"
            notif_message = (
                f"Great news, {cand_name}! {job.company_name} has shortlisted your application for "
                f"{job.title} ({job.compensation_display}). You can contact {job.hr_contact_email} directly for next steps!"
            )
        else:
            notif_type = "interview"
            notif_title = f"Interview Stage: {job.company_name}"
            notif_message = (
                f"Awesome progress, {cand_name}! You've moved to the Interview round for "
                f"{job.title} at {job.company_name}. Watch your inbox or reach out to {job.hr_contact_email}."
            )

        existing_notif = (
            db.query(Notification)
            .filter(
                Notification.user_id == application.candidate_id,
                Notification.job_id == job.id,
                Notification.notification_type == notif_type,
            )
            .first()
        )
        if existing_notif:
            existing_notif.title = notif_title
            existing_notif.message = notif_message
            existing_notif.match_score = application.match_score
            existing_notif.is_read = False
        else:
            db.add(
                Notification(
                    user_id=application.candidate_id,
                    job_id=job.id,
                    notification_type=notif_type,
                    title=notif_title,
                    message=notif_message,
                    match_score=application.match_score,
                    is_read=False,
                )
            )

    db.commit()
    db.refresh(application)
    return serialize_application(application)
