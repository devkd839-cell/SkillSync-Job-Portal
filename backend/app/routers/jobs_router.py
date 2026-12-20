import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.auth import get_current_user, get_optional_user, require_candidate, require_hr
from app.database import get_db
from app.ml_engine import compute_job_match, generate_interview_prep
from app.models import Application, Job, JobReport, Notification, Resume, SavedJob, User
from app.schemas import InterviewPrepOut, JobCreate, JobOut, JobPreflightOut, JobPreflightRequest, JobReportCreate
from app.utils import build_logo_url, parse_json_list, serialize_job
from app.verification import ai_scan_posting_risk, evaluate_posting_trust, extract_email_domain, is_college_domain, is_free_email, verify_domain_mx

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


@router.get("", response_model=list[JobOut])
def list_jobs(
    search: Optional[str] = Query(default=None),
    domain: Optional[str] = Query(default=None),
    work_mode: Optional[str] = Query(default=None),
    opportunity_type: Optional[str] = Query(default=None),
    org_type: Optional[str] = Query(default=None),
    min_package_lpa: Optional[float] = Query(default=None, ge=0.0),
    min_match: Optional[float] = Query(default=None, ge=0.0, le=100.0),
    strict_domain: bool = Query(default=True),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    query = db.query(Job).filter(Job.is_active.is_(True), Job.is_hidden.is_(False))

    if domain and domain != "All":
        query = query.filter(Job.domain == domain)
    if work_mode and work_mode != "All":
        query = query.filter(Job.work_mode == work_mode)
    if opportunity_type and opportunity_type != "All":
        query = query.filter(Job.opportunity_type == opportunity_type)
    if org_type and org_type != "All":
        query = query.filter(Job.org_type == org_type)
    if min_package_lpa is not None and min_package_lpa > 0:
        query = query.filter(Job.min_package_lpa >= min_package_lpa)

    jobs = query.order_by(Job.created_at.desc()).all()

    if search and search.strip():
        q = search.strip().lower()
        jobs = [
            j
            for j in jobs
            if q in j.title.lower()
            or q in j.company_name.lower()
            or q in j.location.lower()
            or q in j.domain.lower()
            or q in j.opportunity_type.lower()
            or q in j.required_skills.lower()
        ]

    resume: Optional[Resume] = None
    app_map: dict[int, Application] = {}
    saved_ids: set[int] = set()
    flagged_ids: set[int] = set()

    if current_user:
        flagged_rows = db.query(JobReport.job_id).filter(JobReport.user_id == current_user.id).all()
        flagged_ids = {r.job_id for r in flagged_rows}

    if current_user and current_user.role == "candidate":
        resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
        apps = db.query(Application).filter(Application.candidate_id == current_user.id).all()
        app_map = {a.job_id: a for a in apps}
        saved = db.query(SavedJob).filter(SavedJob.user_id == current_user.id).all()
        saved_ids = {s.job_id for s in saved}

    serialized: list[JobOut] = []
    for job in jobs:
        out = serialize_job(
            job,
            resume=resume,
            application=app_map.get(job.id),
            is_saved=job.id in saved_ids,
            is_flagged_by_me=job.id in flagged_ids,
            blind_mode=blind_mode,
        )
        if resume is not None and strict_domain and not out.domain_compatible:
            continue
        if min_match is not None and min_match > 0 and (out.match_score is None or out.match_score < min_match):
            continue
        serialized.append(out)

    if resume is not None:
        serialized.sort(key=lambda item: (item.domain_compatible or False, item.match_score or 0.0), reverse=True)

    return serialized


@router.get("/hr/mine", response_model=list[JobOut])
def list_hr_jobs(
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    jobs = db.query(Job).filter(Job.hr_id == hr_user.id).order_by(Job.created_at.desc()).all()
    return [serialize_job(job, live_dns=True) for job in jobs]


@router.get("/trust-safety/overview", response_model=list[JobOut])
def trust_safety_overview(
    db: Session = Depends(get_db),
    _hr_user: User = Depends(require_hr),
):
    jobs = (
        db.query(Job)
        .join(User, Job.hr_id == User.id)
        .filter((Job.flag_count > 0) | (Job.is_hidden.is_(True)) | (User.is_verified.is_(False)))
        .order_by(Job.flag_count.desc(), Job.created_at.desc())
        .all()
    )
    return [serialize_job(job, live_dns=True) for job in jobs]


@router.get("/saved/mine", response_model=list[JobOut])
def list_saved_jobs(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    saved_rows = (
        db.query(SavedJob)
        .filter(SavedJob.user_id == candidate.id)
        .order_by(SavedJob.saved_at.desc())
        .all()
    )
    resume = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    apps = db.query(Application).filter(Application.candidate_id == candidate.id).all()
    app_map = {a.job_id: a for a in apps}

    result: list[JobOut] = []
    for row in saved_rows:
        if row.job and row.job.is_active and not row.job.is_hidden:
            result.append(
                serialize_job(
                    row.job,
                    resume=resume,
                    application=app_map.get(row.job_id),
                    is_saved=True,
                )
            )
    return result


@router.get("/{job_id}", response_model=JobOut)
def get_job(
    job_id: int,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    resume = None
    application = None
    is_saved = False
    is_flagged = False
    if current_user:
        is_flagged = (
            db.query(JobReport)
            .filter(JobReport.job_id == job.id, JobReport.user_id == current_user.id)
            .first()
            is not None
        )
    if current_user and current_user.role == "candidate":
        resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
        application = (
            db.query(Application)
            .filter(Application.job_id == job.id, Application.candidate_id == current_user.id)
            .first()
        )
        is_saved = (
            db.query(SavedJob)
            .filter(SavedJob.user_id == current_user.id, SavedJob.job_id == job.id)
            .first()
            is not None
        )

    return serialize_job(
        job,
        resume=resume,
        application=application,
        is_saved=is_saved,
        is_flagged_by_me=is_flagged,
        blind_mode=blind_mode,
        live_dns=True,
    )


@router.get("/{job_id}/interview-prep", response_model=InterviewPrepOut)
def get_job_interview_prep(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    req_skills = parse_json_list(job.required_skills)
    matched_skills: list[str] = []
    missing_skills = list(req_skills)
    counterfactual_uplifts: list[dict] = []

    if current_user and current_user.role == "candidate":
        resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
        if resume is not None:
            match_data = compute_job_match(
                resume_text=resume.raw_text,
                resume_domain=resume.detected_domain,
                resume_skills=parse_json_list(resume.extracted_skills),
                job_title=job.title,
                job_domain=job.domain,
                job_description=job.description,
                job_required_skills=req_skills,
            )
            matched_skills = match_data["matched_skills"]
            missing_skills = match_data["missing_skills"]
            counterfactual_uplifts = match_data["counterfactual_uplifts"]

    prep = generate_interview_prep(
        job_title=job.title,
        job_domain=job.domain,
        opportunity_type=job.opportunity_type,
        job_description=job.description,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        counterfactual_uplifts=counterfactual_uplifts,
    )
    return InterviewPrepOut(**prep)


@router.post("/preflight", response_model=JobPreflightOut)
def preflight_job_posting(
    payload: JobPreflightRequest,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    contact_email = (payload.hr_contact_email or hr_user.email).strip()
    eval_res = evaluate_posting_trust(
        hr_is_suspicious=hr_user.is_suspicious,
        hr_trust_score=hr_user.ai_trust_score,
        hr_company_website=payload.company_domain or hr_user.company_website,
        title=payload.title or "Draft Role",
        company_name=payload.company_name or hr_user.company_name or "Organization",
        company_overview=payload.company_overview or "",
        description=payload.description or "",
        compensation_display=payload.compensation_display or "",
        hr_contact_email=contact_email,
        hr_linkedin_or_cin_url=hr_user.linkedin_or_cin_url,
        perform_live_dns=True,
    )
    cleaned_skills = [s.strip() for s in payload.required_skills if s.strip()]
    estimated_matches = 0
    if cleaned_skills:
        for res in db.query(Resume).all():
            m = compute_job_match(
                resume_text=res.raw_text,
                resume_domain=res.detected_domain,
                resume_skills=parse_json_list(res.extracted_skills),
                job_title=payload.title or "Draft Role",
                job_domain=payload.domain,
                job_description=payload.description or "",
                job_required_skills=cleaned_skills,
                include_counterfactuals=False,
            )
            if m["domain_compatible"] and m["match_score"] >= 48.0:
                estimated_matches += 1

    return JobPreflightOut(
        is_publishable=eval_res["is_safe"] and hr_user.is_verified and not hr_user.is_suspicious,
        reason=eval_res["reason"],
        estimated_matched_candidates=estimated_matches,
        trust_breakdown=eval_res["trust_breakdown"],
    )


@router.post("", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    if hr_user.is_suspicious or not hr_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="AI Trust Guard blocked this action: Your account is flagged as suspicious or unverified and cannot publish jobs, internships, or hackathons.",
        )

    contact_domain = extract_email_domain(payload.hr_contact_email)
    if is_free_email(contact_domain):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Public HR contact email must be an official corporate or institutional address (no free email providers).",
        )

    effective_org_type = payload.org_type or hr_user.org_type or "corporate"
    if effective_org_type == "college":
        hr_domain = extract_email_domain(hr_user.email)
        if not is_college_domain(hr_domain) or not is_college_domain(contact_domain):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="College internships and hackathons must be verified using an official college/institutional email domain (e.g., .edu, .ac.in, .edu.in).",
            )

    mx_ok, mx_reason = verify_domain_mx(contact_domain)
    if not mx_ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=mx_reason)

    is_safe, _risk_score, risk_reason = ai_scan_posting_risk(
        hr_is_suspicious=hr_user.is_suspicious,
        hr_trust_score=hr_user.ai_trust_score,
        hr_company_website=hr_user.company_website,
        title=payload.title,
        company_name=payload.company_name,
        company_overview=payload.company_overview,
        description=payload.description,
        compensation_display=payload.compensation_display,
        hr_contact_email=payload.hr_contact_email,
    )
    if not is_safe:
        hr_user.is_suspicious = True
        hr_user.is_verified = False
        hr_user.ai_trust_score = max(10, (hr_user.ai_trust_score or 80) - 50)
        hr_user.ai_verification_notes = risk_reason
        db.commit()
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=risk_reason)

    cleaned_skills = [s.strip() for s in payload.required_skills if s.strip()]
    if not cleaned_skills:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Provide at least one required skill")

    derived_domain = (
        payload.company_domain.strip().lower()
        if payload.company_domain and payload.company_domain.strip()
        else (hr_user.company_website or contact_domain)
    )
    logo = build_logo_url(derived_domain, payload.logo_url)
    deadline_naive = payload.deadline_date.replace(tzinfo=None)

    job = Job(
        hr_id=hr_user.id,
        company_name=payload.company_name.strip(),
        company_domain=derived_domain,
        logo_url=logo,
        company_overview=payload.company_overview.strip(),
        org_type=effective_org_type,
        title=payload.title.strip(),
        domain=payload.domain,
        opportunity_type=payload.opportunity_type,
        work_mode=payload.work_mode,
        location=payload.location.strip(),
        experience_level=payload.experience_level,
        compensation_display=payload.compensation_display.strip(),
        min_package_lpa=payload.min_package_lpa,
        description=payload.description.strip(),
        required_skills=json.dumps(cleaned_skills),
        deadline_date=deadline_naive,
        hr_contact_email=payload.hr_contact_email.lower(),
        is_active=True,
    )
    db.add(job)
    db.flush()

    resumes = db.query(Resume).all()
    notified_count = 0
    for res in resumes:
        match_data = compute_job_match(
            resume_text=res.raw_text,
            resume_domain=res.detected_domain,
            resume_skills=parse_json_list(res.extracted_skills),
            job_title=job.title,
            job_domain=job.domain,
            job_description=job.description,
            job_required_skills=cleaned_skills,
        )
        exact_field_match = res.detected_domain == job.domain and match_data["match_score"] >= 48.0
        if match_data["domain_compatible"] and (match_data["match_score"] >= 55.0 or exact_field_match):
            notified_count += 1
            db.add(
                Notification(
                    user_id=res.user_id,
                    job_id=job.id,
                    title=f"{int(round(match_data['match_score']))}% Match at {job.company_name}",
                    message=f"New {job.domain} {job.opportunity_type.lower()} posted: {job.title} ({job.compensation_display}).",
                    match_score=match_data["match_score"],
                    is_read=False,
                )
            )

    db.commit()
    db.refresh(job)
    return serialize_job(job, notified_candidates_count=notified_count, live_dns=True)


@router.post("/{job_id}/report")
def report_suspicious_listing(
    job_id: int,
    payload: JobReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    existing = (
        db.query(JobReport)
        .filter(JobReport.job_id == job_id, JobReport.user_id == current_user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You have already reported this listing")

    db.add(
        JobReport(
            job_id=job_id,
            user_id=current_user.id,
            reason=payload.reason,
            details=payload.details.strip() if payload.details else None,
        )
    )
    job.flag_count = (job.flag_count or 0) + 1
    if job.flag_count >= 3:
        job.is_hidden = True

    db.commit()
    return {
        "flag_count": job.flag_count,
        "is_hidden": job.is_hidden,
        "message": (
            "Listing reached 3 flags and has been automatically hidden for safety review."
            if job.is_hidden
            else "Report submitted. Listings with 3+ flags are automatically hidden."
        ),
    }


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    hr_user: User = Depends(require_hr),
):
    job = db.query(Job).filter(Job.id == job_id, Job.hr_id == hr_user.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found or unauthorized")
    db.delete(job)
    db.commit()


@router.post("/{job_id}/save")
def toggle_save_job(
    job_id: int,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    existing = (
        db.query(SavedJob)
        .filter(SavedJob.user_id == candidate.id, SavedJob.job_id == job_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"saved": False}

    db.add(SavedJob(user_id=candidate.id, job_id=job_id))
    db.commit()
    return {"saved": True}
