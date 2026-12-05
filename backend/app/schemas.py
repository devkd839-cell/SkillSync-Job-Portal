from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field

DOMAIN_LITERAL = Literal[
    "Software/IT",
    "Data/AI",
    "Civil Engineering",
    "Mechanical Engineering",
    "Electrical",
    "Core Operations",
    "Finance & Commerce",
    "Management & Non-Tech",
    "Science & Research",
    "Arts & Design",
]

OPPORTUNITY_LITERAL = Literal[
    "Full-Time",
    "Part-Time/Half-Time",
    "Internship",
    "Hackathon",
]


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2, max_length=120)
    role: Literal["candidate", "hr"] = "candidate"
    candidate_type: Optional[Literal["student", "employee"]] = None
    org_type: Optional[Literal["corporate", "college"]] = None
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    linkedin_or_cin_url: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class DemoLoginRequest(BaseModel):
    role: Literal["candidate", "hr", "college", "hr_unverified"]


class OtpVerifyRequest(BaseModel):
    otp_code: str = Field(min_length=6, max_length=6)


class HrProfileUpdate(BaseModel):
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    linkedin_or_cin_url: Optional[str] = None


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    candidate_type: Optional[str] = None
    org_type: Optional[str] = None
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    linkedin_or_cin_url: Optional[str] = None
    is_verified: bool = True
    is_suspicious: bool = False
    ai_trust_score: int = 90
    ai_verification_notes: Optional[str] = None

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    demo_otp: Optional[str] = None


class JobCreate(BaseModel):
    company_name: str = Field(min_length=2, max_length=200)
    company_domain: Optional[str] = None
    logo_url: Optional[str] = None
    company_overview: str = Field(min_length=10)
    org_type: Optional[Literal["corporate", "college"]] = None
    title: str = Field(min_length=2, max_length=200)
    domain: DOMAIN_LITERAL
    opportunity_type: OPPORTUNITY_LITERAL
    work_mode: Literal["Remote", "On-Site", "Hybrid"]
    location: str = Field(min_length=2, max_length=200)
    experience_level: Literal["Fresher / 0-1 yrs", "1-3 yrs", "3+ yrs"]
    compensation_display: str = Field(min_length=2, max_length=120)
    min_package_lpa: float = Field(ge=0.0, default=0.0)
    description: str = Field(min_length=20)
    required_skills: list[str] = Field(min_length=1)
    deadline_date: datetime
    hr_contact_email: EmailStr


class JobReportCreate(BaseModel):
    reason: Literal[
        "Asking for registration or security fees",
        "Requesting personal ID/bank documents upfront",
        "Suspicious impersonation or fake company",
        "Misleading compensation or scam links",
    ]
    details: Optional[str] = None


class JobOut(BaseModel):
    id: int
    hr_id: int
    company_name: str
    company_domain: Optional[str] = None
    logo_url: Optional[str] = None
    company_overview: str
    org_type: str
    title: str
    domain: str
    opportunity_type: str
    work_mode: str
    location: str
    experience_level: str
    compensation_display: str
    min_package_lpa: float
    description: str
    required_skills: list[str]
    deadline_date: datetime
    hr_contact_email: str
    hr_is_verified: bool = True
    hr_org_type: str = "corporate"
    hr_linkedin_or_cin_url: Optional[str] = None
    flag_count: int = 0
    is_hidden: bool = False
    is_flagged_by_me: bool = False
    is_active: bool
    created_at: datetime
    days_remaining: int
    match_score: Optional[float] = None
    domain_compatible: Optional[bool] = None
    matched_skills: list[str] = []
    missing_skills: list[str] = []
    is_applied: bool = False
    application_status: Optional[str] = None
    is_saved: bool = False
    notified_candidates_count: int = 0


class ContactInquiryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    subject: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=10, max_length=3000)


class ResumeOut(BaseModel):
    id: int
    user_id: int
    filename: str
    raw_text: str
    detected_domain: str
    secondary_domains: list[str]
    experience_level: str
    education_branch: str
    phone: Optional[str] = None
    links: list[str] = []
    extracted_skills: list[str]
    projects: list[str]
    ats_score: int
    ats_breakdown: dict[str, int]
    improvement_tips: list[str]
    has_metrics: bool
    has_links: bool
    updated_at: datetime


class ResumeReviseRequest(BaseModel):
    revised_text: str = Field(min_length=40)


class ResumeUploadResponse(BaseModel):
    resume: ResumeOut
    matched_jobs_count: int
    new_notifications_count: int


class ApplicationCreate(BaseModel):
    job_id: int
    applicant_name: Optional[str] = None
    applicant_email: Optional[EmailStr] = None
    applicant_phone: Optional[str] = None
    applicant_type: Optional[Literal["student", "employee"]] = None
    education_branch: Optional[str] = None
    experience_level: Optional[str] = None
    skills_summary: Optional[str] = None
    portfolio_url: Optional[str] = None
    cover_note: Optional[str] = None


class ApplicationStatusUpdate(BaseModel):
    status: Literal["Applied", "Under Review", "Shortlisted", "Interview", "Rejected"]


class ApplicationOut(BaseModel):
    id: int
    job_id: int
    candidate_id: int
    candidate_name: str
    candidate_email: str
    applicant_phone: Optional[str] = None
    applicant_type: Optional[str] = None
    skills_summary: Optional[str] = None
    portfolio_url: Optional[str] = None
    cover_note: Optional[str] = None
    resume_id: Optional[int] = None
    resume_filename: Optional[str] = None
    detected_domain: Optional[str] = None
    education_branch: Optional[str] = None
    experience_level: Optional[str] = None
    ats_score: Optional[int] = None
    match_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    status: str
    applied_at: datetime
    updated_at: datetime
    job_title: str
    company_name: str
    company_domain: Optional[str] = None
    logo_url: Optional[str] = None
    domain: str
    opportunity_type: str
    work_mode: str
    location: str
    compensation_display: str
    deadline_date: datetime
    days_remaining: int
    hr_contact_email: str


class NotificationOut(BaseModel):
    id: int
    job_id: int
    notification_type: str = "job_match"
    title: str
    message: str
    match_score: float
    is_read: bool
    created_at: datetime
    company_name: str
    logo_url: Optional[str] = None
    job_title: str
    domain: str
    opportunity_type: str
    compensation_display: str
    deadline_date: datetime
    days_remaining: int
    hr_contact_email: str
    is_applied: bool = False
