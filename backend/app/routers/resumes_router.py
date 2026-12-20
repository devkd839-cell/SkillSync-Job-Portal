import json
import os
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.auth import get_current_user, require_candidate
from app.config import get_settings
from app.database import get_db
from app.ml_engine import analyze_resume, analyze_resume_text, compute_job_match
from app.models import Job, Notification, Resume, User
from app.schemas import ResumeOut, ResumeReviseRequest, ResumeUploadResponse
from app.seed import ensure_sample_resumes, generate_pdf_resume
from app.utils import parse_json_list, serialize_resume

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])
settings = get_settings()
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}


def _sync_notifications_for_resume(db: Session, candidate: User, resume: Resume, extracted_skills: list[str]) -> tuple[int, int]:
    db.query(Notification).filter(
        Notification.user_id == candidate.id,
        Notification.notification_type == "job_match",
    ).delete()
    active_jobs = db.query(Job).filter(Job.is_active.is_(True), Job.is_hidden.is_(False)).all()
    matched_jobs_count = 0
    new_notifications_count = 0

    for job in active_jobs:
        match_data = compute_job_match(
            resume_text=resume.raw_text,
            resume_domain=resume.detected_domain,
            resume_skills=extracted_skills,
            job_title=job.title,
            job_domain=job.domain,
            job_description=job.description,
            job_required_skills=parse_json_list(job.required_skills),
            resume_file_path=resume.file_path,
            adv_cache_key=f"res_{resume.id}_{resume.updated_at}",
        )
        if match_data["domain_compatible"]:
            matched_jobs_count += 1
            if match_data["match_score"] >= 60.0:
                new_notifications_count += 1
                db.add(
                    Notification(
                        user_id=candidate.id,
                        job_id=job.id,
                        title=f"{int(round(match_data['match_score']))}% Match at {job.company_name}",
                        message=f"Domain-matched {job.domain} {job.opportunity_type.lower()}: {job.title} ({job.compensation_display}).",
                        match_score=match_data["match_score"],
                        is_read=False,
                    )
                )
    return matched_jobs_count, new_notifications_count


def _upsert_resume_record(
    db: Session,
    candidate: User,
    filename: str,
    file_path: str,
    parsed: dict,
) -> Resume:
    resume = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    if resume:
        old_path = resume.file_path
        resume.filename = filename
        resume.file_path = file_path
        resume.raw_text = parsed["raw_text"]
        resume.detected_domain = parsed["detected_domain"]
        resume.secondary_domains = json.dumps(parsed["secondary_domains"])
        resume.experience_level = parsed["experience_level"]
        resume.education_branch = parsed["education_branch"]
        resume.phone = parsed.get("phone")
        resume.links = json.dumps(parsed.get("links", []))
        resume.extracted_skills = json.dumps(parsed["extracted_skills"])
        resume.projects = json.dumps(parsed["projects"])
        resume.ats_score = parsed["ats_score"]
        resume.ats_breakdown = json.dumps(parsed["ats_breakdown"])
        resume.improvement_tips = json.dumps(parsed["improvement_tips"])
        resume.has_metrics = parsed["has_metrics"]
        resume.has_links = parsed["has_links"]
        if old_path and old_path != file_path and os.path.exists(old_path) and "seed_" not in old_path:
            try:
                os.remove(old_path)
            except OSError:
                pass
    else:
        resume = Resume(
            user_id=candidate.id,
            filename=filename,
            file_path=file_path,
            raw_text=parsed["raw_text"],
            detected_domain=parsed["detected_domain"],
            secondary_domains=json.dumps(parsed["secondary_domains"]),
            experience_level=parsed["experience_level"],
            education_branch=parsed["education_branch"],
            phone=parsed.get("phone"),
            links=json.dumps(parsed.get("links", [])),
            extracted_skills=json.dumps(parsed["extracted_skills"]),
            projects=json.dumps(parsed["projects"]),
            ats_score=parsed["ats_score"],
            ats_breakdown=json.dumps(parsed["ats_breakdown"]),
            improvement_tips=json.dumps(parsed["improvement_tips"]),
            has_metrics=parsed["has_metrics"],
            has_links=parsed["has_links"],
        )
        db.add(resume)
    db.flush()
    return resume


@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Please upload a PDF or DOCX resume.",
        )

    safe_name = f"user_{candidate.id}_{uuid.uuid4().hex[:8]}{ext}"
    file_path = os.path.join(settings.upload_dir, safe_name)

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File size must be under 10 MB")

    with open(file_path, "wb") as f:
        f.write(content)

    try:
        parsed = analyze_resume(file_path, file.filename, blind_mode=blind_mode)
    except ValueError as exc:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    resume = _upsert_resume_record(db, candidate, file.filename, file_path, parsed)
    matched_jobs_count, new_notifications_count = _sync_notifications_for_resume(
        db, candidate, resume, parsed["extracted_skills"]
    )
    db.commit()
    db.refresh(resume)

    return ResumeUploadResponse(
        resume=serialize_resume(resume, blind_mode=blind_mode, parsed_override=parsed),
        matched_jobs_count=matched_jobs_count,
        new_notifications_count=new_notifications_count,
    )


@router.post("/revise", response_model=ResumeUploadResponse)
def revise_resume(
    payload: ResumeReviseRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    try:
        parsed = analyze_resume_text(payload.revised_text, blind_mode=payload.blind_mode)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    base_name = f"revised_{candidate.id}_{uuid.uuid4().hex[:8]}.pdf"
    file_path = os.path.join(settings.upload_dir, base_name)
    lines = payload.revised_text.splitlines()
    generate_pdf_resume(file_path, lines)

    existing = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    display_name = (
        f"Revised_{os.path.splitext(existing.filename)[0]}.pdf"
        if existing and existing.filename
        else "Revised_Resume.pdf"
    )
    if display_name.startswith("Revised_Revised_"):
        display_name = display_name.replace("Revised_Revised_", "Revised_", 1)

    resume = _upsert_resume_record(db, candidate, display_name, file_path, parsed)
    matched_jobs_count, new_notifications_count = _sync_notifications_for_resume(
        db, candidate, resume, parsed["extracted_skills"]
    )
    db.commit()
    db.refresh(resume)

    return ResumeUploadResponse(
        resume=serialize_resume(resume, blind_mode=payload.blind_mode, parsed_override=parsed),
        matched_jobs_count=matched_jobs_count,
        new_notifications_count=new_notifications_count,
    )


@router.get("/me", response_model=ResumeOut)
def get_my_resume(
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    resume = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No resume uploaded yet")
    return serialize_resume(resume, blind_mode=blind_mode)


@router.get("/samples")
def list_sample_resumes():
    paths = ensure_sample_resumes()
    return [{"filename": name} for name in sorted(paths.keys())]


@router.get("/samples/{filename}")
def download_sample_resume(filename: str):
    paths = ensure_sample_resumes()
    if filename not in paths:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sample resume not found")
    return FileResponse(paths[filename], media_type="application/pdf", filename=filename)


@router.get("/{resume_id}/download")
def download_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    if current_user.role not in {"hr", "super_admin"} and resume.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to download this resume")
    if not os.path.exists(resume.file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume file missing on disk")

    return FileResponse(resume.file_path, filename=resume.filename)
