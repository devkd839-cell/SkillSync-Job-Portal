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


class NetworkFeaturesOut(BaseModel):
    domain: str
    email_domain: Optional[str] = None
    has_mx_record: bool = False
    has_spf_record: bool = False
    has_dmarc_record: bool = False
    is_free_email: bool = False
    is_academic_domain: bool = False
    homoglyph_similarity_score: float = 0.0
    impersonation_flag: bool = False
    matched_protected_brand: Optional[str] = None
    suspicious_tld: bool = False
    domain_mismatch: bool = False
    has_linkedin_or_cin: bool = False
    mx_detail: Optional[str] = None
    spf_detail: Optional[str] = None
    dmarc_detail: Optional[str] = None


class TrustBreakdownOut(BaseModel):
    overall_trust_score: int
    text_risk_score: float
    network_risk_score: float
    impersonation_flag: bool
    fraud_probability: float = 0.0
    model_source: str = "calibrated_fallback"
    top_risk_factors: list[str] = []
    network_features: Optional[NetworkFeaturesOut] = None


class MatchBreakdownOut(BaseModel):
    semantic_score: float
    lexical_skill_score: float
    ontology_partial_score: float
    weighted_final_score: float
    weights_used: dict[str, float] = {}


class CounterfactualUpliftOut(BaseModel):
    skill: str
    projected_score: float
    score_delta: float
    label: str


class AttributionTermOut(BaseModel):
    term: str
    weight: float
    category: str


class OntologyMatchOut(BaseModel):
    required: str
    matched_via: str
    similarity: float


class MatchExplainabilityOut(BaseModel):
    weights_used: dict[str, float] = {}
    ontology_matches: list[OntologyMatchOut] = []
    positive_attributions: list[AttributionTermOut] = []
    negative_attributions: list[AttributionTermOut] = []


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
    trust_breakdown: Optional[TrustBreakdownOut] = None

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
    match_breakdown: Optional[MatchBreakdownOut] = None
    counterfactual_uplifts: list[CounterfactualUpliftOut] = []
    explainability: Optional[MatchExplainabilityOut] = None
    blind_mode: bool = False
    raw_match_score: Optional[float] = None
    blind_match_score: Optional[float] = None
    bias_delta: Optional[float] = None
    redacted_fields: dict[str, int] = {}
    domain_compatible: Optional[bool] = None
    matched_skills: list[str] = []
    missing_skills: list[str] = []
    adversarial_risk: float = 0.0
    adversarial_flagged: bool = False
    adversarial_reasons: list[str] = []
    trust_breakdown: Optional[TrustBreakdownOut] = None
    is_applied: bool = False
    application_status: Optional[str] = None
    is_saved: bool = False
    notified_candidates_count: int = 0


class ContactInquiryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    subject: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=10, max_length=3000)


class InterviewQuestionOut(BaseModel):
    topic: str
    difficulty: str
    question: str
    evaluation_focus: str


class RoadmapStepOut(BaseModel):
    days: str
    focus: str
    action: str


class InterviewPrepOut(BaseModel):
    job_title: str
    domain: str
    technical_questions: list[InterviewQuestionOut]
    roadmap_7_day: list[RoadmapStepOut]
    behavioral_tip: str


class JobPreflightRequest(BaseModel):
    company_name: str = ""
    company_domain: Optional[str] = None
    company_overview: str = ""
    title: str = ""
    domain: str = "Software/IT"
    compensation_display: str = ""
    description: str = ""
    required_skills: list[str] = []
    hr_contact_email: str = ""


class JobPreflightOut(BaseModel):
    is_publishable: bool
    reason: str
    estimated_matched_candidates: int
    trust_breakdown: TrustBreakdownOut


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
    raw_ats_score: Optional[int] = None
    blind_ats_score: Optional[int] = None
    bias_delta: Optional[int] = None
    blind_mode: bool = False
    redacted_fields: dict[str, int] = {}
    ats_breakdown: dict[str, int]
    ats_counterfactuals: list[CounterfactualUpliftOut] = []
    improvement_tips: list[str]
    has_metrics: bool
    has_links: bool
    adversarial_risk: float = 0.0
    adversarial_flagged: bool = False
    adversarial_reasons: list[str] = []
    updated_at: datetime


class ResumeReviseRequest(BaseModel):
    revised_text: str = Field(min_length=40)
    blind_mode: bool = False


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
