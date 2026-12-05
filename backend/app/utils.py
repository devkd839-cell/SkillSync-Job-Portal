import json
from datetime import datetime, timezone
from typing import Optional
from app.ml_engine import compute_job_match
from app.models import Application, Job, Notification, Resume
from app.schemas import ApplicationOut, JobOut, NotificationOut, ResumeOut


def days_until(deadline: datetime) -> int:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    delta = deadline - now
    return max(0, delta.days + (1 if delta.seconds > 0 else 0))


def build_logo_url(company_domain: Optional[str], logo_url: Optional[str]) -> Optional[str]:
    if logo_url and logo_url.strip():
        return logo_url.strip()
    if company_domain and company_domain.strip():
        clean = company_domain.strip().lower().replace("https://", "").replace("http://", "").split("/")[0]
        if clean.startswith("www."):
            clean = clean[4:]
        return f"https://logo.clearbit.com/{clean}"
    return None


def parse_json_list(raw: Optional[str]) -> list[str]:
    if not raw:
        return []
    try:
        val = json.loads(raw)
        return val if isinstance(val, list) else []
    except Exception:
        return []


def parse_json_dict(raw: Optional[str]) -> dict[str, int]:
    if not raw:
        return {}
    try:
        val = json.loads(raw)
        return val if isinstance(val, dict) else {}
    except Exception:
        return {}


def serialize_resume(resume: Resume) -> ResumeOut:
    return ResumeOut(
        id=resume.id,
        user_id=resume.user_id,
        filename=resume.filename,
        raw_text=resume.raw_text,
        detected_domain=resume.detected_domain,
        secondary_domains=parse_json_list(resume.secondary_domains),
        experience_level=resume.experience_level,
        education_branch=resume.education_branch,
        phone=resume.phone,
        links=parse_json_list(resume.links),
        extracted_skills=parse_json_list(resume.extracted_skills),
        projects=parse_json_list(resume.projects),
        ats_score=resume.ats_score,
        ats_breakdown=parse_json_dict(resume.ats_breakdown),
        improvement_tips=parse_json_list(resume.improvement_tips),
        has_metrics=resume.has_metrics,
        has_links=resume.has_links,
        updated_at=resume.updated_at,
    )


def serialize_job(
    job: Job,
    resume: Optional[Resume] = None,
    application: Optional[Application] = None,
    is_saved: bool = False,
    is_flagged_by_me: bool = False,
    notified_candidates_count: int = 0,
) -> JobOut:
    req_skills = parse_json_list(job.required_skills)
    match_score = None
    domain_compatible = None
    matched_skills: list[str] = []
    missing_skills: list[str] = []

    if resume is not None:
        res_skills = parse_json_list(resume.extracted_skills)
        match_data = compute_job_match(
            resume_text=resume.raw_text,
            resume_domain=resume.detected_domain,
            resume_skills=res_skills,
            job_title=job.title,
            job_domain=job.domain,
            job_description=job.description,
            job_required_skills=req_skills,
        )
        match_score = match_data["match_score"]
        domain_compatible = match_data["domain_compatible"]
        matched_skills = match_data["matched_skills"]
        missing_skills = match_data["missing_skills"]

    hr_user = job.hr_user
    hr_verified = hr_user.is_verified if hr_user else True
    hr_org_type = (hr_user.org_type if hr_user and hr_user.org_type else job.org_type) or "corporate"
    hr_linkedin = hr_user.linkedin_or_cin_url if hr_user else None

    return JobOut(
        id=job.id,
        hr_id=job.hr_id,
        company_name=job.company_name,
        company_domain=job.company_domain,
        logo_url=build_logo_url(job.company_domain, job.logo_url),
        company_overview=job.company_overview,
        org_type=job.org_type,
        title=job.title,
        domain=job.domain,
        opportunity_type=job.opportunity_type,
        work_mode=job.work_mode,
        location=job.location,
        experience_level=job.experience_level,
        compensation_display=job.compensation_display,
        min_package_lpa=job.min_package_lpa,
        description=job.description,
        required_skills=req_skills,
        deadline_date=job.deadline_date,
        hr_contact_email=job.hr_contact_email,
        hr_is_verified=hr_verified,
        hr_org_type=hr_org_type,
        hr_linkedin_or_cin_url=hr_linkedin,
        flag_count=job.flag_count,
        is_hidden=job.is_hidden,
        is_flagged_by_me=is_flagged_by_me,
        is_active=job.is_active,
        created_at=job.created_at,
        days_remaining=days_until(job.deadline_date),
        match_score=match_score,
        domain_compatible=domain_compatible,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        is_applied=application is not None,
        application_status=application.status if application else None,
        is_saved=is_saved,
        notified_candidates_count=notified_candidates_count,
    )


def serialize_application(app: Application) -> ApplicationOut:
    job = app.job
    candidate = app.candidate
    resume = app.resume
    return ApplicationOut(
        id=app.id,
        job_id=app.job_id,
        candidate_id=app.candidate_id,
        candidate_name=app.applicant_name or candidate.full_name,
        candidate_email=app.applicant_email or candidate.email,
        applicant_phone=app.applicant_phone or (resume.phone if resume else None),
        applicant_type=app.applicant_type or candidate.candidate_type,
        skills_summary=app.skills_summary,
        portfolio_url=app.portfolio_url,
        cover_note=app.cover_note,
        resume_id=app.resume_id,
        resume_filename=resume.filename if resume else None,
        detected_domain=resume.detected_domain if resume else None,
        education_branch=app.education_branch or (resume.education_branch if resume else None),
        experience_level=app.experience_level or (resume.experience_level if resume else None),
        ats_score=resume.ats_score if resume else None,
        match_score=app.match_score,
        matched_skills=parse_json_list(app.matched_skills),
        missing_skills=parse_json_list(app.missing_skills),
        status=app.status,
        applied_at=app.applied_at,
        updated_at=app.updated_at,
        job_title=job.title,
        company_name=job.company_name,
        company_domain=job.company_domain,
        logo_url=build_logo_url(job.company_domain, job.logo_url),
        domain=job.domain,
        opportunity_type=job.opportunity_type,
        work_mode=job.work_mode,
        location=job.location,
        compensation_display=job.compensation_display,
        deadline_date=job.deadline_date,
        days_remaining=days_until(job.deadline_date),
        hr_contact_email=job.hr_contact_email,
    )


def serialize_notification(notif: Notification, applied_job_ids: set[int]) -> NotificationOut:
    job = notif.job
    return NotificationOut(
        id=notif.id,
        job_id=notif.job_id,
        notification_type=notif.notification_type or "job_match",
        title=notif.title,
        message=notif.message,
        match_score=notif.match_score,
        is_read=notif.is_read,
        created_at=notif.created_at,
        company_name=job.company_name,
        logo_url=build_logo_url(job.company_domain, job.logo_url),
        job_title=job.title,
        domain=job.domain,
        opportunity_type=job.opportunity_type,
        compensation_display=job.compensation_display,
        deadline_date=job.deadline_date,
        days_remaining=days_until(job.deadline_date),
        hr_contact_email=job.hr_contact_email,
        is_applied=job.id in applied_job_ids,
    )
