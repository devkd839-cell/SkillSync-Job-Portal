from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="candidate")
    candidate_type = Column(String(32), nullable=True)
    org_type = Column(String(32), nullable=True)
    company_name = Column(String(255), nullable=True)
    company_website = Column(String(255), nullable=True)
    linkedin_or_cin_url = Column(String(512), nullable=True)
    is_verified = Column(Boolean, default=True, nullable=False)
    is_suspicious = Column(Boolean, default=False, nullable=False)
    is_blocked = Column(Boolean, default=False, nullable=False)
    blocked_reason = Column(Text, nullable=True)
    ai_trust_score = Column(Integer, default=90, nullable=False)
    ai_verification_notes = Column(Text, nullable=True)
    otp_code = Column(String(12), nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    resume = relationship("Resume", back_populates="user", uselist=False, cascade="all, delete-orphan")
    jobs_posted = relationship("Job", back_populates="hr_user", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="candidate", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="user", cascade="all, delete-orphan")
    job_reports = relationship("JobReport", back_populates="reporter", cascade="all, delete-orphan")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    hr_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    company_name = Column(String(255), nullable=False)
    company_domain = Column(String(255), nullable=True)
    logo_url = Column(String(512), nullable=True)
    company_overview = Column(Text, nullable=False)
    org_type = Column(String(32), nullable=False, default="corporate")
    title = Column(String(255), nullable=False)
    domain = Column(String(100), nullable=False, index=True)
    opportunity_type = Column(String(64), nullable=False, index=True)
    work_mode = Column(String(64), nullable=False, index=True)
    location = Column(String(255), nullable=False)
    experience_level = Column(String(64), nullable=False)
    compensation_display = Column(String(128), nullable=False)
    min_package_lpa = Column(Float, nullable=False, default=0.0)
    description = Column(Text, nullable=False)
    required_skills = Column(Text, nullable=False, default="[]")
    deadline_date = Column(DateTime, nullable=False, index=True)
    hr_contact_email = Column(String(255), nullable=False)
    flag_count = Column(Integer, default=0, nullable=False)
    is_hidden = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    hr_user = relationship("User", back_populates="jobs_posted")
    applications = relationship("Application", back_populates="job", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="job", cascade="all, delete-orphan")
    saved_by = relationship("SavedJob", back_populates="job", cascade="all, delete-orphan")
    reports = relationship("JobReport", back_populates="job", cascade="all, delete-orphan")


class JobReport(Base):
    __tablename__ = "job_reports"
    __table_args__ = (UniqueConstraint("job_id", "user_id", name="uq_report_job_user"),)

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reason = Column(String(255), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    job = relationship("Job", back_populates="reports")
    reporter = relationship("User", back_populates="job_reports")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(512), nullable=False)
    raw_text = Column(Text, nullable=False)
    detected_domain = Column(String(100), nullable=False)
    secondary_domains = Column(Text, nullable=False, default="[]")
    experience_level = Column(String(64), nullable=False)
    education_branch = Column(String(255), nullable=False)
    phone = Column(String(64), nullable=True)
    links = Column(Text, nullable=False, default="[]")
    extracted_skills = Column(Text, nullable=False, default="[]")
    projects = Column(Text, nullable=False, default="[]")
    ats_score = Column(Integer, nullable=False, default=0)
    ats_breakdown = Column(Text, nullable=False, default="{}")
    improvement_tips = Column(Text, nullable=False, default="[]")
    has_metrics = Column(Boolean, default=False, nullable=False)
    has_links = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="resume")
    applications = relationship("Application", back_populates="resume")


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("job_id", "candidate_id", name="uq_job_candidate"),)

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True)
    match_score = Column(Float, nullable=False, default=0.0)
    matched_skills = Column(Text, nullable=False, default="[]")
    missing_skills = Column(Text, nullable=False, default="[]")
    applicant_name = Column(String(255), nullable=True)
    applicant_email = Column(String(255), nullable=True)
    applicant_phone = Column(String(64), nullable=True)
    applicant_type = Column(String(32), nullable=True)
    education_branch = Column(String(255), nullable=True)
    experience_level = Column(String(64), nullable=True)
    skills_summary = Column(Text, nullable=True)
    portfolio_url = Column(String(512), nullable=True)
    cover_note = Column(Text, nullable=True)
    status = Column(String(64), nullable=False, default="Applied")
    applied_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    job = relationship("Job", back_populates="applications")
    candidate = relationship("User", back_populates="applications")
    resume = relationship("Resume", back_populates="applications")


class SavedJob(Base):
    __tablename__ = "saved_jobs"
    __table_args__ = (UniqueConstraint("user_id", "job_id", name="uq_saved_user_job"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    saved_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="saved_jobs")
    job = relationship("Job", back_populates="saved_by")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (UniqueConstraint("user_id", "job_id", "notification_type", name="uq_notif_user_job_type"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    notification_type = Column(String(32), nullable=False, default="job_match")
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    match_score = Column(Float, nullable=False, default=0.0)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
    job = relationship("Job", back_populates="notifications")


class ContactInquiry(Base):
    __tablename__ = "contact_inquiries"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    email = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
