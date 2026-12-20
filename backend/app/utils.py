import json
from datetime import datetime, timezone
from typing import Optional
from app.ml_engine import analyze_resume_text, compute_job_match
from app.models import Application, Job, Notification, Resume, User
from app.schemas import (
    ApplicationOut,
    CounterfactualUpliftOut,
    JobOut,
    MatchBreakdownOut,
    MatchExplainabilityOut,
    NotificationOut,
    ResumeOut,
    TrustBreakdownOut,
    UserOut,
)
from app.verification import evaluate_organization_trust, evaluate_posting_trust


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


def serialize_user_with_trust(user: User, live_dns: bool = False) -> UserOut:
    out = UserOut.model_validate(user)
    if user.role == "hr":
        org_eval = evaluate_organization_trust(
            email=user.email,
            full_name=user.full_name,
            org_type=user.org_type or "corporate",
            company_name=user.company_name or "",
            company_website=user.company_website,
            linkedin_or_cin_url=user.linkedin_or_cin_url,
            perform_live_dns=live_dns,
        )
        tb = org_eval.get("trust_breakdown")
        if tb:
            if user.is_verified and not user.is_suspicious and user.ai_trust_score:
                tb["overall_trust_score"] = max(tb["overall_trust_score"], user.ai_trust_score)
            out.trust_breakdown = TrustBreakdownOut(**tb)
    return out


def serialize_resume(
    resume: Resume,
    blind_mode: bool = False,
    parsed_override: Optional[dict] = None,
) -> ResumeOut:
    audit = parsed_override
    if audit is None:
        try:
            cache_key = f"res_{resume.id}_{resume.updated_at}"
            audit = analyze_resume_text(
                resume.raw_text,
                blind_mode=blind_mode,
                file_path=resume.file_path,
                adv_cache_key=cache_key,
            )
        except Exception:
            audit = None

    raw_ats = audit["raw_ats_score"] if audit else resume.ats_score
    blind_ats = audit["blind_ats_score"] if audit else resume.ats_score
    bias_delta = audit["bias_delta"] if audit else 0
    redacted_fields = audit["redacted_fields"] if audit else {}
    active_score = (blind_ats if blind_mode else resume.ats_score) if audit else resume.ats_score
    active_breakdown = (audit["ats_breakdown"] if audit else None) or parse_json_dict(resume.ats_breakdown)
    active_tips = (audit["improvement_tips"] if audit else None) or parse_json_list(resume.improvement_tips)
    counterfactuals = [CounterfactualUpliftOut(**c) for c in (audit.get("ats_counterfactuals", []) if audit else [])]
    adv_risk = audit.get("adversarial_risk", 0.0) if audit else 0.0
    adv_flagged = audit.get("adversarial_flagged", False) if audit else False
    adv_reasons = audit.get("adversarial_reasons", []) if audit else []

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
        ats_score=active_score,
        raw_ats_score=raw_ats,
        blind_ats_score=blind_ats,
        bias_delta=bias_delta,
        blind_mode=blind_mode,
        redacted_fields=redacted_fields,
        ats_breakdown=active_breakdown,
        ats_counterfactuals=counterfactuals,
        improvement_tips=active_tips,
        has_metrics=resume.has_metrics,
        has_links=resume.has_links,
        adversarial_risk=adv_risk,
        adversarial_flagged=adv_flagged,
        adversarial_reasons=adv_reasons,
        updated_at=resume.updated_at,
    )


def serialize_job(
    job: Job,
    resume: Optional[Resume] = None,
    application: Optional[Application] = None,
    is_saved: bool = False,
    is_flagged_by_me: bool = False,
    notified_candidates_count: int = 0,
    blind_mode: bool = False,
    live_dns: bool = False,
    include_trust_breakdown: bool = True,
) -> JobOut:
    req_skills = parse_json_list(job.required_skills)
    match_score = None
    match_breakdown = None
    counterfactual_uplifts: list[CounterfactualUpliftOut] = []
    explainability = None
    raw_match_score = None
    blind_match_score = None
    bias_delta = None
    redacted_fields: dict[str, int] = {}
    domain_compatible = None
    matched_skills: list[str] = []
    missing_skills: list[str] = []
    adversarial_risk = 0.0
    adversarial_flagged = False
    adversarial_reasons: list[str] = []

    if resume is not None:
        res_skills = parse_json_list(resume.extracted_skills)
        cache_key = f"res_{resume.id}_{resume.updated_at}"
        match_data = compute_job_match(
            resume_text=resume.raw_text,
            resume_domain=resume.detected_domain,
            resume_skills=res_skills,
            job_title=job.title,
            job_domain=job.domain,
            job_description=job.description,
            job_required_skills=req_skills,
            blind_mode=blind_mode,
            resume_file_path=resume.file_path,
            adv_cache_key=cache_key,
        )
        match_score = match_data["match_score"]
        domain_compatible = match_data["domain_compatible"]
        matched_skills = match_data["matched_skills"]
        missing_skills = match_data["missing_skills"]
        raw_match_score = match_data["raw_match_score"]
        blind_match_score = match_data["blind_match_score"]
        bias_delta = match_data["bias_delta"]
        redacted_fields = match_data["redacted_fields"]
        adversarial_risk = match_data.get("adversarial_risk", 0.0)
        adversarial_flagged = match_data.get("adversarial_flagged", False)
        adversarial_reasons = match_data.get("adversarial_reasons", [])
        match_breakdown = MatchBreakdownOut(
            semantic_score=match_data["semantic_score"],
            lexical_skill_score=match_data["lexical_skill_score"],
            ontology_partial_score=match_data["ontology_partial_score"],
            weighted_final_score=match_data["weighted_final_score"],
            weights_used=match_data["explainability"]["weights_used"],
        )
        counterfactual_uplifts = [
            CounterfactualUpliftOut(**item) for item in match_data.get("counterfactual_uplifts", [])
        ]
        explainability = MatchExplainabilityOut(**match_data["explainability"])

    hr_user = job.hr_user
    hr_verified = hr_user.is_verified if hr_user else True
    hr_suspicious = hr_user.is_suspicious if hr_user else False
    hr_trust_score = hr_user.ai_trust_score if hr_user else 92
    hr_website = job.company_domain or (hr_user.company_website if hr_user else None)
    hr_org_type = (hr_user.org_type if hr_user and hr_user.org_type else job.org_type) or "corporate"
    hr_linkedin = hr_user.linkedin_or_cin_url if hr_user else None

    trust_breakdown_out = None
    if include_trust_breakdown:
        post_eval = evaluate_posting_trust(
            hr_is_suspicious=hr_suspicious,
            hr_trust_score=hr_trust_score,
            hr_company_website=hr_website,
            title=job.title,
            company_name=job.company_name,
            company_overview=job.company_overview,
            description=job.description,
            compensation_display=job.compensation_display,
            hr_contact_email=job.hr_contact_email,
            hr_linkedin_or_cin_url=hr_linkedin,
            perform_live_dns=live_dns,
        )
        trust_breakdown_out = TrustBreakdownOut(**post_eval["trust_breakdown"])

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
        match_breakdown=match_breakdown,
        counterfactual_uplifts=counterfactual_uplifts,
        explainability=explainability,
        blind_mode=blind_mode,
        raw_match_score=raw_match_score,
        blind_match_score=blind_match_score,
        bias_delta=bias_delta,
        redacted_fields=redacted_fields,
        domain_compatible=domain_compatible,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        adversarial_risk=adversarial_risk,
        adversarial_flagged=adversarial_flagged,
        adversarial_reasons=adversarial_reasons,
        trust_breakdown=trust_breakdown_out,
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
