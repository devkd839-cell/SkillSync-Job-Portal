from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.auth import require_candidate
from app.database import get_db
from app.ml_engine import compute_job_match
from app.models import Application, Job, Notification, Resume, User
from app.utils import days_until, parse_json_list

router = APIRouter(prefix="/api/coordinator", tags=["Placement Coordinator"])


class CoordinatorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1500)
    job_id: Optional[int] = None


def _find_mentioned_job(db: Session, text: str, explicit_job_id: Optional[int]) -> Optional[Job]:
    if explicit_job_id is not None:
        job = db.query(Job).filter(Job.id == explicit_job_id).first()
        if job:
            return job

    lower = text.lower()
    active_jobs = db.query(Job).filter(Job.is_active.is_(True), Job.is_hidden.is_(False)).all()

    best_job = None
    best_hits = 0
    for j in active_jobs:
        hits = 0
        if j.company_name.lower() in lower:
            hits += 3
        if j.title.lower() in lower:
            hits += 4
        for token in j.title.lower().split():
            if len(token) >= 4 and token in lower:
                hits += 1
        for token in j.company_name.lower().split():
            if len(token) >= 3 and token in lower:
                hits += 2
        if hits > best_hits:
            best_hits = hits
            best_job = j

    return best_job if best_hits >= 2 else None


def _build_recruiter_card(job: Job) -> dict:
    hr = job.hr_user
    return {
        "job_id": job.id,
        "job_title": job.title,
        "company_name": job.company_name,
        "opportunity_type": job.opportunity_type,
        "compensation_display": job.compensation_display,
        "days_remaining": days_until(job.deadline_date),
        "hr_name": hr.full_name if hr else "Verified Coordinator",
        "hr_email": job.hr_contact_email,
        "org_type": (hr.org_type if hr and hr.org_type else job.org_type) or "corporate",
        "company_website": hr.company_website if hr else job.company_domain,
        "is_verified": hr.is_verified if hr else True,
        "is_suspicious": hr.is_suspicious if hr else False,
        "ai_trust_score": hr.ai_trust_score if hr else 94,
        "ai_notes": hr.ai_verification_notes if hr else "AI Verified Organization",
        "linkedin_url": hr.linkedin_or_cin_url if hr else None,
        "flag_count": job.flag_count,
    }


@router.post("/chat")
def chat_with_coordinator(
    payload: CoordinatorChatRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    msg = payload.message.strip()
    lower = msg.lower()

    resume = db.query(Resume).filter(Resume.user_id == candidate.id).first()
    apps = (
        db.query(Application)
        .filter(Application.candidate_id == candidate.id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    unread_notifs = (
        db.query(Notification)
        .filter(Notification.user_id == candidate.id, Notification.is_read.is_(False))
        .all()
    )

    target_job = _find_mentioned_job(db, msg, payload.job_id)

    recruiter_intent = any(
        kw in lower
        for kw in [
            "recruiter", "hr", "who posted", "verified", "fake", "real", "trust",
            "safe", "scam", "fee", "linkedin", "email", "contact", "company", "college",
            "about this role", "about this job", "tell me about",
        ]
    )
    ats_intent = any(
        kw in lower
        for kw in ["ats", "resume", "score", "fix", "improve", "checklist", "cv", "skills"]
    )
    status_intent = any(
        kw in lower
        for kw in ["shortlist", "status", "applied", "application", "interview", "update"]
    )
    recommend_intent = any(
        kw in lower
        for kw in ["match", "recommend", "job", "internship", "hackathon", "deadline", "closing", "suggest", "openings"]
    )

    if target_job and (recruiter_intent or payload.job_id is not None):
        card = _build_recruiter_card(target_job)
        trust_label = (
            "Caution: Flagged / Unverified"
            if (card["is_suspicious"] or not card["is_verified"] or card["flag_count"] > 0)
            else f"AI-Verified ({card['ai_trust_score']}/100)"
        )
        lines = [
            f"Here is the verified breakdown for **{target_job.title}** at **{target_job.company_name}** ({target_job.opportunity_type}):",
            f"• **Posted By:** {card['hr_name']} ({card['hr_email']})",
            f"• **Recruiter Trust Status:** {trust_label} • Website: {card['company_website'] or 'N/A'} • Community Flags: {card['flag_count']}/3",
            f"• **Package / Prize:** {target_job.compensation_display} • **Location:** {target_job.location} ({target_job.work_mode}) • **Closes in:** {card['days_remaining']} days",
        ]
        if card["ai_notes"]:
            lines.append(f"• **AI Verification Audit:** {card['ai_notes']}")

        if resume:
            match_data = compute_job_match(
                resume_text=resume.raw_text,
                resume_domain=resume.detected_domain,
                resume_skills=parse_json_list(resume.extracted_skills),
                job_title=target_job.title,
                job_domain=target_job.domain,
                job_description=target_job.description,
                job_required_skills=parse_json_list(target_job.required_skills),
            )
            if match_data["domain_compatible"]:
                lines.append(
                    f"• **Your AI Fit:** {round(match_data['match_score'])}% match — You already have: {', '.join(match_data['matched_skills']) or 'relevant baseline skills'}. "
                    + (
                        f"Missing to strengthen: {', '.join(match_data['missing_skills'][:4])}."
                        if match_data["missing_skills"]
                        else "All required skills covered!"
                    )
                )
            else:
                lines.append(
                    f"• **Domain Note:** Your resume is detected as **{resume.detected_domain}**, while this role is in **{target_job.domain}**."
                )

        if card["is_suspicious"] or not card["is_verified"]:
            lines.append(
                "⚠️ **Coordinator Advice:** This account is flagged or unverified. Do not pay any registration fees or share sensitive ID documents."
            )
        else:
            lines.append(
                "Everything checks out! You can review the full JD and submit your application or message the recruiter directly."
            )

        return {
            "reply": "\n".join(lines),
            "recruiter_card": card,
            "suggestions": [
                "Show my top domain matches",
                "Check my ATS resume score",
                "Any shortlisted updates?",
            ],
        }

    if status_intent:
        if not apps:
            return {
                "reply": (
                    f"Hi {candidate.full_name}, you haven't submitted any applications yet! "
                    "Browse verified roles, click **View & Apply** to inspect the full JD & recruiter trust card, and submit your application."
                ),
                "recruiter_card": None,
                "suggestions": [
                    "Show my top domain matches",
                    "Check my ATS resume score",
                ],
            }
        shortlisted = [a for a in apps if a.status in {"Shortlisted", "Interview"}]
        lines = [f"You have **{len(apps)}** active application(s):"]
        if shortlisted:
            lines.append("🎉 **Good news!** You've progressed in:")
            for a in shortlisted:
                lines.append(
                    f"• **{a.job.title}** at **{a.job.company_name}** — Status: **{a.status}** (HR: {a.job.hr_contact_email})"
                )
        for a in apps[:5]:
            if a not in shortlisted:
                lines.append(
                    f"• {a.job.title} ({a.job.company_name}) — **{a.status}** • Match {round(a.match_score)}%"
                )
        return {
            "reply": "\n".join(lines),
            "recruiter_card": None,
            "suggestions": [
                "Check my ATS resume score",
                "Show upcoming closing deadlines",
            ],
        }

    if ats_intent:
        if not resume:
            return {
                "reply": (
                    "You haven't uploaded a resume yet! Open **Resume & ATS Engine** to upload your PDF/DOCX resume (or try one of the 6 domain samples). "
                    "I'll compute your strict 100-point ATS score and unlock the **Fix Resume** editor."
                ),
                "recruiter_card": None,
                "suggestions": [
                    "Show my top domain matches",
                    "Show upcoming hackathons",
                ],
            }
        tips = parse_json_list(resume.improvement_tips)
        lines = [
            f"Your active resume **{resume.filename}** is classified under **{resume.detected_domain}** ({resume.education_branch}) with an ATS score of **{resume.ats_score}/100**.",
            "Top fixes recommended by the strict ATS checker:",
        ]
        for tip in tips[:4]:
            lines.append(f"• {tip}")
        lines.append("Use the **Fix Resume** button in the Resume & ATS Engine tab to edit and re-score immediately.")
        return {
            "reply": "\n".join(lines),
            "recruiter_card": None,
            "suggestions": [
                "Show my top domain matches",
                "Check my application statuses",
            ],
        }

    if recommend_intent:
        active_jobs = db.query(Job).filter(Job.is_active.is_(True), Job.is_hidden.is_(False)).all()
        if "hackathon" in lower:
            active_jobs = [j for j in active_jobs if j.opportunity_type == "Hackathon"]
        elif "internship" in lower:
            active_jobs = [j for j in active_jobs if j.opportunity_type == "Internship"]

        if resume:
            res_skills = parse_json_list(resume.extracted_skills)
            scored = []
            for j in active_jobs:
                m = compute_job_match(
                    resume_text=resume.raw_text,
                    resume_domain=resume.detected_domain,
                    resume_skills=res_skills,
                    job_title=j.title,
                    job_domain=j.domain,
                    job_description=j.description,
                    job_required_skills=parse_json_list(j.required_skills),
                )
                if m["domain_compatible"]:
                    scored.append((m["match_score"], j))
            scored.sort(key=lambda pair: pair[0], reverse=True)
            top = scored[:4]
            if not top:
                return {
                    "reply": f"I checked active listings for your **{resume.detected_domain}** profile, and none matched that specific filter right now. Try browsing all types or turning off Strict Domain Lock!",
                    "recruiter_card": None,
                    "suggestions": ["Check my ATS resume score", "Show upcoming hackathons"],
                }
            lines = [f"Top verified **{resume.detected_domain}** recommendations for you:"]
            for score, j in top:
                lines.append(
                    f"• **{j.title}** at **{j.company_name}** — **{round(score)}% Match** • {j.compensation_display} • Closes in {days_until(j.deadline_date)}d (HR: {j.hr_contact_email})"
                )
            lines.append("Ask me *'Tell me about [Company Name]'* to verify the recruiter who posted any of these!")
            return {
                "reply": "\n".join(lines),
                "recruiter_card": _build_recruiter_card(top[0][1]),
                "suggestions": [
                    f"Tell me about the recruiter at {top[0][1].company_name}",
                    "Check my ATS resume score",
                ],
            }

        active_jobs.sort(key=lambda j: days_until(j.deadline_date))
        top_open = active_jobs[:4]
        lines = ["Here are the highest-priority verified openings closing soon:"]
        for j in top_open:
            lines.append(
                f"• **{j.title}** at **{j.company_name}** ({j.opportunity_type}) — {j.compensation_display} • Closes in {days_until(j.deadline_date)}d"
            )
        lines.append("Upload your resume in **Resume & ATS Engine** so I can compute exact match % scores for your field!")
        return {
            "reply": "\n".join(lines),
            "recruiter_card": _build_recruiter_card(top_open[0]) if top_open else None,
            "suggestions": [
                "Show upcoming hackathons",
                "Show internships",
                "Check my application statuses",
            ],
        }

    summary_parts = [
        f"Hello **{candidate.full_name}**! I'm your personal **Placement Coordinator**.",
        f"• **Unread Alerts:** {len(unread_notifs)} | **Applications:** {len(apps)}",
    ]
    if resume:
        summary_parts.append(
            f"• **Active Resume:** {resume.detected_domain} • ATS Score **{resume.ats_score}/100**"
        )
    else:
        summary_parts.append("• **Resume Status:** Not uploaded yet (upload anytime for personalized ATS & domain matching)")
    summary_parts.append(
        "Ask me about **who posted any job**, whether a **company or college recruiter is AI-verified**, your **ATS fixes**, **shortlist updates**, or **best matching internships & hackathons**."
    )

    return {
        "reply": "\n".join(summary_parts),
        "recruiter_card": None,
        "suggestions": [
            "Show my top domain matches",
            "Any shortlisted updates?",
            "Check my ATS resume score",
            "Show upcoming hackathons",
        ],
    }
