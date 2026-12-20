import math
import os
import re
import threading
from typing import Any, Optional
import joblib
import numpy as np
import pdfplumber
import pymupdf
from docx import Document
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.config import get_settings

settings = get_settings()

DEFAULT_MATCH_WEIGHTS: dict[str, float] = {
    "semantic": 0.35,
    "lexical": 0.45,
    "ontology": 0.20,
}

DOMAIN_SKILLS: dict[str, list[str]] = {
    "Software/IT": [
        "Python", "Java", "C++", "C#", "JavaScript", "TypeScript", "React", "Next.js",
        "Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot", "Go", "Rust",
        "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Docker", "Kubernetes", "AWS",
        "GCP", "Azure", "Git", "GitHub", "CI/CD", "Linux", "REST API", "GraphQL",
        "Microservices", "System Design", "Tailwind CSS", "HTML", "CSS", "DSA",
        "Data Structures", "Algorithms", "Pytest", "Jest", "Kafka", "Terraform", "Postman",
    ],
    "Data/AI": [
        "Python", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow",
        "Scikit-Learn", "Pandas", "NumPy", "SQL", "NLP", "LLM", "Transformers",
        "HuggingFace", "Computer Vision", "OpenCV", "LangChain", "RAG", "Statistics",
        "A/B Testing", "Power BI", "Tableau", "Spark", "Airflow", "Snowflake",
        "BigQuery", "ETL", "MLOps", "CUDA", "TensorRT", "Feature Engineering",
    ],
    "Civil Engineering": [
        "AutoCAD", "STAAD.Pro", "ETABS", "Revit", "Civil 3D", "Primavera P6",
        "MS Project", "Structural Analysis", "Concrete Design", "RCC Design",
        "Steel Structures", "Surveying", "Total Station", "Geotechnical Engineering",
        "Soil Mechanics", "Quantity Surveying", "BOQ", "Estimation", "Costing",
        "Construction Management", "BIM", "Highway Engineering", "Hydrology",
        "IS Codes", "QA/QC", "Site Supervision", "SAFE", "SAP2000",
    ],
    "Mechanical Engineering": [
        "AutoCAD", "SolidWorks", "CATIA", "Creo", "ANSYS", "Fusion 360", "Siemens NX",
        "GD&T", "FEA", "CFD", "Thermodynamics", "Fluid Mechanics", "Heat Transfer",
        "CAD/CAM", "CNC", "Manufacturing Processes", "Six Sigma", "Lean Manufacturing",
        "Kaizen", "FMEA", "HVAC", "Mechatronics", "Robotics", "Sheet Metal",
        "Tolerance Stack-up", "MATLAB", "Simulink", "Powertrain", "Automotive Engineering",
    ],
    "Electrical": [
        "MATLAB", "Simulink", "ETAP", "AutoCAD Electrical", "PLC", "SCADA",
        "Embedded C", "Microcontrollers", "Arduino", "STM32", "PCB Design",
        "Altium", "KiCad", "Power Systems", "Switchgear", "Protection Relays",
        "High Voltage", "Renewable Energy", "Solar PV", "Battery Management Systems",
        "BMS", "Power Electronics", "Inverters", "IoT", "Verilog", "VHDL", "VLSI",
        "Control Systems", "Instrumentation",
    ],
    "Core Operations": [
        "Supply Chain", "Logistics", "Operations Management", "Six Sigma", "Lean",
        "SAP", "ERP", "Inventory Management", "Procurement", "Vendor Management",
        "Process Improvement", "Project Management", "MS Excel", "SQL", "Power BI",
        "Tableau", "Quality Assurance", "Root Cause Analysis", "Kaizen",
        "Demand Forecasting", "Production Planning", "Fleet Management",
    ],
    "Finance & Commerce": [
        "Financial Modeling", "Valuation", "DCF", "Accounting", "Tally", "IFRS",
        "Taxation", "GST", "Auditing", "Risk Management", "Bloomberg", "MS Excel",
        "Corporate Finance", "Equity Research", "Financial Analysis", "Budgeting",
        "Forecasting", "Portfolio Management", "Derivatives", "Compliance", "CA", "CFA",
    ],
    "Management & Non-Tech": [
        "Product Management", "Strategy", "Market Research", "Stakeholder Management",
        "Business Analysis", "Go-To-Market", "Brand Management", "Consulting",
        "Case Study", "CRM", "Salesforce", "Public Policy", "Communications",
        "HR Operations", "Talent Acquisition", "Growth Marketing", "SEO", "Pricing",
    ],
    "Science & Research": [
        "Molecular Biology", "Biotechnology", "PCR", "ELISA", "CRISPR", "HPLC",
        "Chromatography", "Spectroscopy", "Bioinformatics", "Clinical Research",
        "Lab Safety", "GMP", "Organic Chemistry", "Physics Simulation", "R",
        "Biostatistics", "Genomics", "Cell Culture", "Research Methodology",
    ],
    "Arts & Design": [
        "Figma", "Adobe Creative Suite", "Photoshop", "Illustrator", "InDesign",
        "UI/UX Design", "Typography", "Visual Storytelling", "Copywriting",
        "Editorial Writing", "Content Strategy", "Motion Graphics", "After Effects",
        "Branding", "Prototyping", "User Research", "Wireframing", "Art Direction",
    ],
}

SKILL_ALIASES: dict[str, list[str]] = {
    "STAAD.Pro": ["staad pro", "staad.pro", "staadpro"],
    "Scikit-Learn": ["scikit-learn", "sklearn", "scikit learn"],
    "Node.js": ["node.js", "nodejs", "node js"],
    "Next.js": ["next.js", "nextjs", "next js"],
    "React": ["react", "react.js", "reactjs"],
    "REST API": ["rest api", "restful", "rest apis"],
    "CI/CD": ["ci/cd", "cicd", "github actions", "jenkins"],
    "DSA": ["dsa", "data structures and algorithms", "data structures"],
    "C++": ["c++", "cpp"],
    "C#": ["c#", "csharp"],
    "GD&T": ["gd&t", "geometric dimensioning"],
    "QA/QC": ["qa/qc", "quality control", "quality assurance"],
    "Battery Management Systems": ["battery management", "bms"],
    "Tailwind CSS": ["tailwind", "tailwind css", "tailwindcss"],
    "MS Excel": ["ms excel", "microsoft excel", "excel"],
    "MS Project": ["ms project", "microsoft project"],
    "Primavera P6": ["primavera", "primavera p6"],
    "Siemens NX": ["siemens nx", "ug nx"],
    "CAD/CAM": ["cad/cam", "cad", "cam"],
    "UI/UX Design": ["ui/ux", "ux design", "ui design"],
}

_RAW_ONTOLOGY_EDGES: list[tuple[str, str, float]] = [
    ("PostgreSQL", "MySQL", 0.80),
    ("PostgreSQL", "SQL", 0.85),
    ("MySQL", "SQL", 0.85),
    ("PostgreSQL", "MongoDB", 0.55),
    ("Redis", "PostgreSQL", 0.50),
    ("React", "Next.js", 0.84),
    ("React", "TypeScript", 0.72),
    ("React", "JavaScript", 0.80),
    ("TypeScript", "JavaScript", 0.86),
    ("FastAPI", "Django", 0.78),
    ("FastAPI", "Flask", 0.82),
    ("FastAPI", "Python", 0.75),
    ("Django", "Flask", 0.80),
    ("FastAPI", "REST API", 0.78),
    ("Node.js", "Express", 0.84),
    ("Node.js", "TypeScript", 0.70),
    ("Docker", "Kubernetes", 0.78),
    ("Docker", "CI/CD", 0.68),
    ("Kubernetes", "Terraform", 0.68),
    ("AWS", "GCP", 0.76),
    ("AWS", "Azure", 0.75),
    ("Pytest", "Jest", 0.62),
    ("Microservices", "System Design", 0.75),
    ("Microservices", "Kafka", 0.70),
    ("PyTorch", "TensorFlow", 0.84),
    ("PyTorch", "Deep Learning", 0.82),
    ("TensorFlow", "Deep Learning", 0.82),
    ("Scikit-Learn", "Machine Learning", 0.84),
    ("Pandas", "NumPy", 0.82),
    ("LLM", "RAG", 0.82),
    ("LLM", "LangChain", 0.80),
    ("LLM", "Transformers", 0.84),
    ("LLM", "NLP", 0.78),
    ("HuggingFace", "Transformers", 0.85),
    ("Power BI", "Tableau", 0.84),
    ("Spark", "Airflow", 0.70),
    ("Snowflake", "BigQuery", 0.80),
    ("STAAD.Pro", "ETABS", 0.86),
    ("STAAD.Pro", "SAP2000", 0.84),
    ("ETABS", "SAFE", 0.80),
    ("ETABS", "Structural Analysis", 0.78),
    ("AutoCAD", "Civil 3D", 0.80),
    ("AutoCAD", "Revit", 0.74),
    ("Revit", "BIM", 0.86),
    ("Primavera P6", "MS Project", 0.84),
    ("BOQ", "Estimation", 0.86),
    ("Estimation", "Costing", 0.84),
    ("BOQ", "Quantity Surveying", 0.88),
    ("RCC Design", "Concrete Design", 0.88),
    ("RCC Design", "IS Codes", 0.76),
    ("SolidWorks", "CATIA", 0.84),
    ("SolidWorks", "Creo", 0.82),
    ("SolidWorks", "Siemens NX", 0.80),
    ("SolidWorks", "Fusion 360", 0.80),
    ("SolidWorks", "AutoCAD", 0.70),
    ("ANSYS", "FEA", 0.88),
    ("ANSYS", "CFD", 0.82),
    ("GD&T", "Tolerance Stack-up", 0.85),
    ("Lean Manufacturing", "Six Sigma", 0.84),
    ("Kaizen", "Lean Manufacturing", 0.80),
    ("FMEA", "Six Sigma", 0.75),
    ("MATLAB", "Simulink", 0.88),
    ("Simulink", "Control Systems", 0.76),
    ("Altium", "KiCad", 0.86),
    ("Altium", "PCB Design", 0.86),
    ("KiCad", "PCB Design", 0.84),
    ("Embedded C", "Microcontrollers", 0.84),
    ("STM32", "Microcontrollers", 0.82),
    ("STM32", "Arduino", 0.76),
    ("PLC", "SCADA", 0.84),
    ("ETAP", "Power Systems", 0.82),
    ("Battery Management Systems", "BMS", 0.96),
    ("Battery Management Systems", "Power Electronics", 0.78),
    ("Verilog", "VHDL", 0.86),
    ("Verilog", "VLSI", 0.82),
    ("Financial Modeling", "Valuation", 0.86),
    ("Valuation", "DCF", 0.88),
    ("Financial Modeling", "Equity Research", 0.78),
    ("Accounting", "IFRS", 0.84),
    ("Accounting", "Auditing", 0.78),
    ("Accounting", "Tally", 0.76),
    ("GST", "Taxation", 0.86),
    ("MS Excel", "Financial Analysis", 0.78),
    ("Budgeting", "Forecasting", 0.82),
    ("PCR", "Molecular Biology", 0.84),
    ("PCR", "Genomics", 0.78),
    ("CRISPR", "Molecular Biology", 0.76),
    ("HPLC", "Chromatography", 0.88),
    ("HPLC", "Spectroscopy", 0.78),
    ("Bioinformatics", "Biostatistics", 0.78),
    ("Bioinformatics", "R", 0.76),
    ("Figma", "Prototyping", 0.84),
    ("Figma", "Wireframing", 0.84),
    ("Figma", "UI/UX Design", 0.86),
    ("Photoshop", "Illustrator", 0.80),
]

SKILL_ONTOLOGY: dict[str, dict[str, float]] = {}
for _src, _dst, _w in _RAW_ONTOLOGY_EDGES:
    SKILL_ONTOLOGY.setdefault(_src, {})[_dst] = _w
    SKILL_ONTOLOGY.setdefault(_dst, {})[_src] = _w

DOMAIN_EDUCATION_CUES: dict[str, list[str]] = {
    "Software/IT": [
        "computer science", "information technology", "software engineering",
        "b.tech cse", "b.e. cse", "mca", "bca", "computer applications", "computing",
    ],
    "Data/AI": [
        "data science", "artificial intelligence", "machine learning",
        "ai & ml", "ai/ml", "computational statistics", "business analytics",
    ],
    "Civil Engineering": [
        "civil engineering", "structural engineering", "construction engineering",
        "b.tech civil", "b.e. civil", "geotechnical", "transportation engineering",
    ],
    "Mechanical Engineering": [
        "mechanical engineering", "mechatronics", "automotive engineering",
        "production engineering", "aerospace", "b.tech mechanical", "b.e. mechanical",
    ],
    "Electrical": [
        "electrical engineering", "electronics and communication", "eee", "ece",
        "power engineering", "instrumentation", "vlsi", "embedded systems",
    ],
    "Core Operations": [
        "industrial engineering", "operations management", "supply chain",
        "logistics management", "mba operations",
    ],
    "Finance & Commerce": [
        "b.com", "m.com", "chartered accountant", "finance", "commerce",
        "economics", "accounting", "bba finance", "mba finance",
    ],
    "Management & Non-Tech": [
        "mba", "bba", "management", "public policy", "human resources", "marketing",
    ],
    "Science & Research": [
        "b.sc", "m.sc", "biotechnology", "chemistry", "physics", "biology",
        "life sciences", "microbiology", "biochemistry",
    ],
    "Arts & Design": [
        "b.des", "m.des", "fine arts", "b.a.", "m.a.", "graphic design",
        "communication design", "journalism", "literature", "visual arts",
    ],
}

COMPATIBLE_DOMAINS: dict[str, set[str]] = {
    "Software/IT": {"Software/IT", "Data/AI"},
    "Data/AI": {"Data/AI", "Software/IT"},
    "Civil Engineering": {"Civil Engineering"},
    "Mechanical Engineering": {"Mechanical Engineering"},
    "Electrical": {"Electrical"},
    "Core Operations": {"Core Operations", "Management & Non-Tech"},
    "Finance & Commerce": {"Finance & Commerce", "Management & Non-Tech"},
    "Management & Non-Tech": {"Management & Non-Tech", "Core Operations", "Finance & Commerce"},
    "Science & Research": {"Science & Research"},
    "Arts & Design": {"Arts & Design"},
}

DOMAIN_KEY_TOOLS: dict[str, list[str]] = {
    "Software/IT": ["Git", "SQL", "Docker", "REST API", "TypeScript", "AWS"],
    "Data/AI": ["Python", "SQL", "Scikit-Learn", "PyTorch", "Pandas", "MLOps"],
    "Civil Engineering": ["AutoCAD", "STAAD.Pro", "ETABS", "Revit", "Primavera P6", "BOQ"],
    "Mechanical Engineering": ["SolidWorks", "ANSYS", "AutoCAD", "CATIA", "GD&T", "FEA"],
    "Electrical": ["MATLAB", "Simulink", "ETAP", "PLC", "SCADA", "PCB Design"],
    "Core Operations": ["MS Excel", "SQL", "SAP", "Six Sigma", "Supply Chain", "Power BI"],
    "Finance & Commerce": ["Financial Modeling", "MS Excel", "DCF", "Accounting", "Valuation", "IFRS"],
    "Management & Non-Tech": ["Strategy", "Market Research", "Business Analysis", "Stakeholder Management", "Go-To-Market"],
    "Science & Research": ["PCR", "HPLC", "Bioinformatics", "Research Methodology", "Biostatistics"],
    "Arts & Design": ["Figma", "Adobe Creative Suite", "Typography", "Visual Storytelling", "Prototyping"],
}

FRAUD_TEXT_SIGNALS: list[tuple[str, str, float]] = [
    (r"(?:registration|security|processing|training|kit|joining)\s*(?:fee|deposit|charge|amount)", "Requests upfront registration or security fee", 0.42),
    (r"(?:pay|transfer|send)\s*(?:₹|rs\.?|inr|\$)\s*\d+", "Requests direct monetary transfer from applicants", 0.40),
    (r"(?:aadhaar|pan\s*card|bank\s*pin|cvv|upi\s*pin|debit\s*card|credit\s*card)\s*(?:upfront|required|send|share)", "Requests sensitive banking or government ID upfront", 0.44),
    (r"(?:t\.me/|telegram\.me/|wa\.me/|chat\.whatsapp\.com|bit\.ly/|tinyurl\.com/)", "Uses obfuscated redirect or off-platform chat links", 0.28),
    (r"(?:guaranteed\s*(?:job|placement)|no\s*interview\s*required|earn\s*(?:₹|rs\.?)\s*\d{4,}\s*(?:daily|per\s*day))", "Contains unrealistic guaranteed-job or daily-payout clickbait", 0.36),
    (r"(?:work\s*from\s*home\s*typing|data\s*entry\s*earn\s*\d+|wire\s*transfer|western\s*union|gift\s*card)", "Matches high-risk recruitment scam phrasing", 0.34),
]

FRAUD_STRUCTURED_FEATURE_ORDER = [
    "has_mx_record",
    "has_spf_record",
    "has_dmarc_record",
    "is_free_email",
    "is_academic_domain",
    "homoglyph_similarity_score",
    "suspicious_tld",
    "domain_mismatch",
    "has_linkedin_or_cin",
    "fee_signal_hits",
    "payment_signal_hits",
    "id_harvest_hits",
    "offplatform_link_hits",
    "clickbait_hits",
    "word_count_scaled",
]

_FRAUD_MODEL_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "artifacts",
    "fraud_fusion_model.pkl",
)
_fraud_model_bundle: Any = None
_fraud_model_checked = False

_model_lock = threading.Lock()
_transformer_model: Any = None
_transformer_failed = False


def _get_transformer():
    global _transformer_model, _transformer_failed
    if not settings.enable_transformer_model or _transformer_failed:
        return None
    if _transformer_model is not None:
        return _transformer_model
    with _model_lock:
        if _transformer_model is not None or _transformer_failed:
            return _transformer_model
        try:
            from sentence_transformers import SentenceTransformer
            try:
                _transformer_model = SentenceTransformer(settings.transformer_model_name, local_files_only=True)
            except Exception:
                _transformer_model = SentenceTransformer(settings.transformer_model_name)
        except Exception:
            _transformer_failed = True
            _transformer_model = None
        return _transformer_model


def warmup_model() -> None:
    _get_transformer()


def _load_fraud_model_bundle() -> Optional[dict[str, Any]]:
    global _fraud_model_bundle, _fraud_model_checked
    if _fraud_model_checked:
        return _fraud_model_bundle
    _fraud_model_checked = True
    if os.path.exists(_FRAUD_MODEL_PATH):
        try:
            loaded = joblib.load(_FRAUD_MODEL_PATH)
            if isinstance(loaded, dict) and "fusion_clf" in loaded and "text_pipeline" in loaded:
                _fraud_model_bundle = loaded
        except Exception:
            _fraud_model_bundle = None
    return _fraud_model_bundle


def reload_fraud_model_bundle() -> Optional[dict[str, Any]]:
    global _fraud_model_checked, _fraud_model_bundle
    _fraud_model_checked = False
    _fraud_model_bundle = None
    return _load_fraud_model_bundle()


def extract_fraud_text_signals(jd_text: str) -> tuple[list[str], list[int]]:
    corpus = jd_text or ""
    reasons: list[str] = []
    counts: list[int] = []
    for pattern, reason, _weight in FRAUD_TEXT_SIGNALS:
        matches = re.findall(pattern, corpus, flags=re.IGNORECASE)
        hits = len(matches)
        counts.append(min(3, hits))
        if hits > 0:
            reasons.append(reason)
    return reasons, counts


def build_fraud_feature_vector(jd_text: str, structured_features: dict[str, Any]) -> tuple[np.ndarray, list[str]]:
    reasons, signal_counts = extract_fraud_text_signals(jd_text)
    word_count = len(re.findall(r"\b\w+\b", jd_text or ""))
    vec = [
        1.0 if structured_features.get("has_mx_record", True) else 0.0,
        1.0 if structured_features.get("has_spf_record", False) else 0.0,
        1.0 if structured_features.get("has_dmarc_record", False) else 0.0,
        1.0 if structured_features.get("is_free_email", False) else 0.0,
        1.0 if structured_features.get("is_academic_domain", False) else 0.0,
        float(structured_features.get("homoglyph_similarity_score", 0.0) or 0.0),
        1.0 if structured_features.get("suspicious_tld", False) else 0.0,
        1.0 if structured_features.get("domain_mismatch", False) else 0.0,
        1.0 if structured_features.get("has_linkedin_or_cin", False) else 0.0,
        float(signal_counts[0]),
        float(signal_counts[1]),
        float(signal_counts[2]),
        float(signal_counts[3]),
        float(signal_counts[4] + signal_counts[5]),
        min(1.0, word_count / 120.0),
    ]
    return np.array(vec, dtype=float), reasons


def _sigmoid(x: float) -> float:
    x_clamped = max(-18.0, min(18.0, x))
    return 1.0 / (1.0 + math.exp(-x_clamped))


def predict_fraud_probability(jd_text: str, structured_features: dict[str, Any]) -> dict[str, Any]:
    text = (jd_text or "").strip()
    struct_vec, text_reasons = build_fraud_feature_vector(text, structured_features)

    network_factors: list[str] = []
    if structured_features.get("is_free_email"):
        network_factors.append("Free personal email provider used for hiring contact")
    if not structured_features.get("has_mx_record", True):
        network_factors.append("Domain lacks active DNS MX mail exchange records")
    if not structured_features.get("has_spf_record", False) and not structured_features.get("is_academic_domain", False):
        network_factors.append("Missing SPF (v=spf1) email authentication TXT record")
    if not structured_features.get("has_dmarc_record", False) and not structured_features.get("is_academic_domain", False):
        network_factors.append("Missing DMARC spoofing protection policy")
    if structured_features.get("domain_mismatch"):
        network_factors.append("Email domain does not align with declared official website")
    if structured_features.get("suspicious_tld"):
        network_factors.append("High-risk or disposable TLD detected")
    homo_score = float(structured_features.get("homoglyph_similarity_score", 0.0) or 0.0)
    impersonation_flag = bool(structured_features.get("impersonation_flag", False) or homo_score >= 0.76)
    if impersonation_flag:
        brand = structured_features.get("matched_protected_brand") or "known brand"
        network_factors.append(f"High homoglyph/typosquatting similarity ({homo_score:.2f}) targeting '{brand}'")

    top_risk_factors = list(dict.fromkeys(text_reasons + network_factors))

    raw_text_logit = -2.4
    for (_pat, _reason, wt), hit_count in zip(FRAUD_TEXT_SIGNALS, [struct_vec[9], struct_vec[10], struct_vec[11], struct_vec[12], struct_vec[13], 0.0]):
        if hit_count > 0:
            raw_text_logit += wt * 5.2
    if struct_vec[14] < 0.22:
        raw_text_logit += 0.9
        if not text_reasons:
            top_risk_factors.append("Unusually sparse job description text")

    heuristic_text_prob = _sigmoid(raw_text_logit)

    net_logit = -2.5
    if not structured_features.get("has_mx_record", True):
        net_logit += 2.2
    if structured_features.get("is_free_email"):
        net_logit += 2.6
    if not structured_features.get("has_spf_record", False):
        net_logit += 0.45
    if not structured_features.get("has_dmarc_record", False):
        net_logit += 0.40
    if structured_features.get("domain_mismatch"):
        net_logit += 1.15
    if structured_features.get("suspicious_tld"):
        net_logit += 1.5
    if impersonation_flag:
        net_logit += 3.1
    elif homo_score >= 0.55:
        net_logit += 0.8
    if structured_features.get("is_academic_domain"):
        net_logit -= 0.75
    if structured_features.get("has_linkedin_or_cin"):
        net_logit -= 0.45

    network_prob = _sigmoid(net_logit)

    bundle = _load_fraud_model_bundle()
    model_source = "calibrated_fallback"
    text_prob = heuristic_text_prob
    fraud_prob = _sigmoid(-0.2 + 2.35 * (text_prob - 0.35) + 2.15 * (network_prob - 0.35))

    if bundle is not None:
        try:
            text_pipeline = bundle["text_pipeline"]
            fusion_clf = bundle["fusion_clf"]
            clf_text_prob = float(text_pipeline.predict_proba([text])[0][1])
            if text_reasons:
                text_prob = max(clf_text_prob, heuristic_text_prob * 0.9)
            else:
                text_prob = 0.35 * clf_text_prob + 0.65 * heuristic_text_prob
            fusion_text_feature = clf_text_prob if text_reasons else min(clf_text_prob, text_prob)
            fusion_input = np.hstack([[fusion_text_feature], struct_vec]).reshape(1, -1)
            clf_fusion_prob = float(fusion_clf.predict_proba(fusion_input)[0][1])
            if text_reasons or impersonation_flag or structured_features.get("is_free_email"):
                fraud_prob = max(clf_fusion_prob, _sigmoid(-0.1 + 2.4 * (heuristic_text_prob - 0.35) + 2.1 * (network_prob - 0.35)))
            else:
                calibrated_clean = _sigmoid(-0.3 + 2.1 * (text_prob - 0.35) + 2.0 * (network_prob - 0.35))
                fraud_prob = 0.55 * clf_fusion_prob + 0.45 * calibrated_clean
            model_source = bundle.get("model_name", "trained_fusion_pkl")
        except Exception:
            model_source = "calibrated_fallback"

    fraud_prob = float(max(0.01, min(0.99, fraud_prob)))
    text_risk_score = round(float(max(0.0, min(100.0, text_prob * 100.0))), 1)
    network_risk_score = round(float(max(0.0, min(100.0, network_prob * 100.0))), 1)
    overall_trust_score = int(max(1, min(99, round((1.0 - fraud_prob) * 100.0))))

    return {
        "fraud_probability": round(fraud_prob, 4),
        "overall_trust_score": overall_trust_score,
        "text_risk_score": text_risk_score,
        "network_risk_score": network_risk_score,
        "impersonation_flag": impersonation_flag,
        "model_source": model_source,
        "top_risk_factors": top_risk_factors[:6],
    }


def extract_text_from_file(file_path: str, filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        text_parts: list[str] = []
        try:
            with pymupdf.open(file_path) as doc:
                for page in doc:
                    page_text = page.get_text("text")
                    if page_text:
                        text_parts.append(page_text)
        except Exception:
            pass
        combined = "\n".join(text_parts).strip()
        if len(combined) < 80:
            try:
                plumber_parts: list[str] = []
                with pdfplumber.open(file_path) as pdf:
                    for page in pdf.pages:
                        txt = page.extract_text()
                        if txt:
                            plumber_parts.append(txt)
                plumber_text = "\n".join(plumber_parts).strip()
                if len(plumber_text) > len(combined):
                    combined = plumber_text
            except Exception:
                pass
        return combined

    if ext in {".docx", ".doc"}:
        try:
            doc = Document(file_path)
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_text:
                        parts.append(row_text)
            return "\n".join(parts).strip()
        except Exception:
            return ""

    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read().strip()


def _skill_in_text(skill: str, text_lower: str) -> bool:
    aliases = SKILL_ALIASES.get(skill, [skill.lower()])
    candidates = {skill.lower(), *aliases}
    for term in candidates:
        if re.search(rf"(?<![a-z0-9]){re.escape(term)}(?![a-z0-9])", text_lower):
            return True
    return False


def extract_skills_from_text(text: str) -> list[str]:
    text_lower = text.lower()
    found: list[str] = []
    seen: set[str] = set()
    for skill_list in DOMAIN_SKILLS.values():
        for skill in skill_list:
            if skill not in seen and _skill_in_text(skill, text_lower):
                seen.add(skill)
                found.append(skill)
    return found


def _extract_phone(text: str) -> str | None:
    for match in re.finditer(r"(?:\+?\d{1,3}[\s.-]?)?\(?\d{3,5}\)?[\s.-]?\d{3,5}(?:[\s.-]?\d{3,5})?", text):
        candidate = match.group(0).strip()
        digit_count = sum(1 for ch in candidate if ch.isdigit())
        if 10 <= digit_count <= 14:
            return candidate
    return None


def _extract_contact_details(text: str) -> tuple[str | None, list[str]]:
    phone = _extract_phone(text)
    links = re.findall(r"https?://[^\s|,)>]+", text, flags=re.IGNORECASE)
    cleaned_links = list(dict.fromkeys([lnk.rstrip(".,;") for lnk in links]))
    return phone, cleaned_links


def _detect_education_branch(text: str) -> str:
    text_lower = text.lower()
    branch_patterns = [
        (r"(?:b\.?\s*tech|b\.?\s*e\.?|bachelor|m\.?\s*tech|master)[^\n,.]{0,50}(?:computer science|cse|information technology|software)", "B.Tech / Computer Science & Engineering"),
        (r"(?:b\.?\s*tech|b\.?\s*e\.?|bachelor|m\.?\s*tech|master)[^\n,.]{0,50}(?:data science|artificial intelligence|machine learning|ai\s*&\s*ml)", "B.Tech / Data Science & AI"),
        (r"(?:b\.?\s*tech|b\.?\s*e\.?|bachelor|m\.?\s*tech|master)[^\n,.]{0,50}(?:civil|structural|construction)", "B.Tech / Civil Engineering"),
        (r"(?:b\.?\s*tech|b\.?\s*e\.?|bachelor|m\.?\s*tech|master)[^\n,.]{0,50}(?:mechanical|mechatronics|automotive|production)", "B.Tech / Mechanical Engineering"),
        (r"(?:b\.?\s*tech|b\.?\s*e\.?|bachelor|m\.?\s*tech|master)[^\n,.]{0,50}(?:electrical|electronics|eee|ece|instrumentation)", "B.Tech / Electrical & Electronics Engineering"),
        (r"(?:b\.?\s*com|m\.?\s*com|bba|mba|economics)[^\n,.]{0,50}(?:finance|commerce|accounting|banking)", "B.Com / Finance & Commerce"),
        (r"(?:b\.?\s*sc|m\.?\s*sc)[^\n,.]{0,50}(?:biotech|biology|chemistry|physics|life science)", "B.Sc / M.Sc Science & Research"),
        (r"(?:b\.?\s*des|m\.?\s*des|b\.?\s*a\.?|m\.?\s*a\.?)[^\n,.]{0,50}(?:design|arts|media|journalism|literature)", "B.Des / Arts & Communication Design"),
        (r"(?:mba|bba|b\.?\s*tech)[^\n,.]{0,50}(?:operations|supply chain|industrial)", "Operations & Supply Chain Management"),
    ]
    for pattern, label in branch_patterns:
        if re.search(pattern, text_lower):
            return label

    for domain, cues in DOMAIN_EDUCATION_CUES.items():
        for cue in cues:
            if cue in text_lower:
                return domain
    return "General Engineering / Graduate"


def _detect_experience_level(text: str) -> str:
    text_lower = text.lower()
    year_matches = re.findall(r"(\d+)\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:experience|exp)?", text_lower)
    max_years = max([int(y) for y in year_matches], default=0)
    if max_years >= 3:
        return "3+ yrs"
    if max_years >= 1:
        return "1-3 yrs"
    return "Fresher / 0-1 yrs"


def _extract_projects(text: str) -> list[str]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    projects: list[str] = []
    in_projects = False
    stop_headers = {"experience", "education", "skills", "certifications", "achievements", "publications", "summary"}
    for line in lines:
        lower = line.lower().rstrip(":")
        if "project" in lower and len(line) <= 45:
            in_projects = True
            continue
        if in_projects and any(lower.startswith(h) for h in stop_headers) and len(line) <= 45:
            in_projects = False
            continue
        if in_projects:
            cleaned = line.lstrip("•-*▪ ").strip()
            if len(cleaned) >= 12 and not cleaned.endswith(":"):
                if not cleaned[0].islower() and len(cleaned) <= 120:
                    projects.append(cleaned)
                if len(projects) >= 5:
                    break
    return projects


def classify_domain(text: str, extracted_skills: list[str]) -> tuple[str, list[str]]:
    text_lower = text.lower()
    scores: dict[str, float] = {domain: 0.0 for domain in DOMAIN_SKILLS}

    for domain, cues in DOMAIN_EDUCATION_CUES.items():
        for cue in cues:
            if cue in text_lower:
                scores[domain] += 4.5

    for domain, skills in DOMAIN_SKILLS.items():
        for skill in skills:
            if skill in extracted_skills:
                weight = 1.0 if skill in {"Python", "SQL", "AutoCAD", "MATLAB", "Power BI", "Tableau", "MS Excel"} else 2.2
                scores[domain] += weight

    ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    primary = ranked[0][0] if ranked[0][1] > 0 else "Software/IT"
    compatible = COMPATIBLE_DOMAINS.get(primary, {primary})
    secondary = [d for d, sc in ranked[1:] if d in compatible and sc >= 2.0]
    return primary, secondary


NON_NAME_HEADERS = {
    "resume", "curriculum vitae", "cv", "professional summary", "summary",
    "career objective", "objective", "profile", "about me", "education",
    "academic background", "technical skills", "skills", "core competencies",
    "experience", "work experience", "professional experience", "internships",
    "experience & internships", "projects", "academic projects", "certifications",
    "achievements", "publications", "contact", "contact details",
}

ACTION_VERBS = {
    "architected", "automated", "analyzed", "built", "configured", "created",
    "delivered", "designed", "developed", "drove", "engineered", "executed",
    "implemented", "improved", "increased", "launched", "led", "managed",
    "modeled", "optimized", "orchestrated", "reduced", "refactored", "researched",
    "scaled", "shipped", "spearheaded", "streamlined", "supervised", "validated",
}

CLICHE_WORDS = {
    "hardworking", "hard-working", "team player", "go-getter", "synergy",
    "detail-oriented", "self-motivated", "fast learner", "think outside the box",
    "passionate individual", "dynamic personality",
}


def _has_candidate_name(text: str) -> bool:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()][:5]
    for line in lines:
        lower = line.lower().rstrip(":")
        if lower in NON_NAME_HEADERS:
            continue
        if any(ch in line for ch in ["@", "|", ":", "/", "\\"]) or re.search(r"\d", line):
            continue
        if re.search(r"\b(?:http|www|github|linkedin|email|phone|mobile|address|india|usa)\b", lower):
            continue
        words = line.split()
        if 2 <= len(words) <= 4 and all(re.match(r"^[A-Za-z][A-Za-z'.-]{0,24}$", w) for w in words):
            return True
    return False


def redact_personal_identifiers(text: str) -> tuple[str, dict[str, int]]:
    redacted_counts = {
        "name": 0,
        "email": 0,
        "phone": 0,
        "gender": 0,
        "address": 0,
        "college": 0,
    }
    lines = text.splitlines()
    if lines:
        for i in range(min(4, len(lines))):
            line = lines[i].strip()
            lower = line.lower().rstrip(":")
            if lower in NON_NAME_HEADERS:
                continue
            words = line.split()
            if (
                2 <= len(words) <= 4
                and not any(ch in line for ch in ["@", "|", ":", "/", "\\"])
                and not re.search(r"\d", line)
                and all(re.match(r"^[A-Za-z][A-Za-z'.-]{0,24}$", w) for w in words)
            ):
                lines[i] = "[CANDIDATE_NAME]"
                redacted_counts["name"] += 1
                break

    cleaned = "\n".join(lines)

    cleaned, n_label = re.subn(r"(?im)^(name|full\s*name)\s*:\s*[^\n]+", "[CANDIDATE_NAME]", cleaned)
    redacted_counts["name"] += n_label

    cleaned, n_email = re.subn(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", "[EMAIL]", cleaned)
    redacted_counts["email"] += n_email

    cleaned, n_phone = re.subn(
        r"(?:\+?\d{1,3}[\s.-]?)?\(?\d{3,5}\)?[\s.-]?\d{3,5}(?:[\s.-]?\d{3,5})",
        lambda m: "[PHONE]" if 10 <= sum(1 for c in m.group(0) if c.isdigit()) <= 14 else m.group(0),
        cleaned,
    )
    redacted_counts["phone"] += n_phone

    cleaned, n_gender = re.subn(
        r"(?i)\b(?:mr|mrs|ms|miss|shri|smt)\.?\s+|\b(?:gender|sex)\s*:\s*(?:male|female|non-binary|other|m|f)\b|\b(?:male|female|she|her|hers|he|him|his)\b",
        "[PERSON]",
        cleaned,
    )
    redacted_counts["gender"] += n_gender

    cleaned, n_addr = re.subn(
        r"(?im)^(?:address|location|residence)\s*:\s*[^\n]+|\b\d{6}\b|\b(?:bengaluru|bangalore|mumbai|delhi|new delhi|hyderabad|chennai|pune|kolkata|noida|gurgaon|gurugram|india)\b",
        "[LOCATION]",
        cleaned,
    )
    redacted_counts["address"] += n_addr

    cleaned, n_college = re.subn(
        r"\b(?:IIT|NIT|IIIT|BITS|VIT|SRM|SRCC|LSR|DTU|NSUT)\b[A-Za-z0-9 ,.-]{0,30}|\b[A-Z][A-Za-z& ]{2,32}(?:Institute of Technology|University|College of Engineering|School of Management)\b",
        "[INSTITUTION]",
        cleaned,
    )
    redacted_counts["college"] += n_college

    return cleaned, redacted_counts


def compute_ats_score(
    text: str,
    detected_domain: str,
    extracted_skills: list[str],
    preserve_identity_for_blind: bool = False,
    min_word_count_floor: int = 0,
) -> tuple[int, dict[str, int], list[str], bool, bool]:
    text_lower = text.lower()
    words = re.findall(r"\b\w+\b", text)
    word_count = max(len(words), min_word_count_floor) if preserve_identity_for_blind else len(words)

    has_name = _has_candidate_name(text) or (preserve_identity_for_blind and "[candidate_name]" in text_lower)
    has_email = bool(re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)) or (
        preserve_identity_for_blind and "[email]" in text_lower
    )
    has_phone = (_extract_phone(text) is not None) or (preserve_identity_for_blind and "[phone]" in text_lower)
    has_education = any(
        k in text_lower
        for k in ["education", "b.tech", "b.e.", "b.com", "b.sc", "b.des", "m.tech", "mba", "bachelor", "master", "university", "college", "[institution]"]
    )
    has_edu_evidence = bool(re.search(r"(?:cgpa|gpa|%|\b20\d{2}\b)", text_lower))
    has_exp_or_proj = any(k in text_lower for k in ["experience", "internship", "project", "employment", "work history", "research"])
    has_skills_sec = any(k in text_lower for k in ["skills", "technologies", "technical stack", "tools", "competencies"])
    has_summary = any(k in text_lower for k in ["summary", "objective", "profile", "about me"])

    section_score = 0
    section_score += 5 if has_name else 0
    section_score += 4 if (has_email and has_phone) else (1 if (has_email or has_phone) else 0)
    section_score += 4 if (has_education and has_edu_evidence) else (2 if has_education else 0)
    section_score += 5 if has_exp_or_proj else 0
    section_score += 4 if has_skills_sec else 0
    section_score += 3 if has_summary else 0

    bullet_lines = [
        ln.strip()
        for ln in text.splitlines()
        if re.match(r"^\s*(?:•|-|\*|▪|\d+\.)\s+\S+", ln)
    ]
    bullet_count = len(bullet_lines)

    quantified_bullets = 0
    action_verb_bullets = 0
    for b_line in bullet_lines:
        b_lower = b_line.lower()
        first_word = re.sub(r"[^a-z]", "", b_lower.lstrip("•-*▪0123456789. ").split(" ")[0])
        if first_word in ACTION_VERBS or any(f" {v} " in f" {b_lower} " for v in ACTION_VERBS):
            action_verb_bullets += 1
        if re.search(
            r"(?:\d[\d,]*(?:\.\d+)?\s*%|\$\s*\d[\d,]*|\₹\s*\d[\d,]*|\d[\d,]*\+?\s*(?:k|m|cr|lpa|x|ms|hrs|hours|days|users|requests|simulated|kw|mw|kn|mpa|tons|units|projects|clients|samples|assays|launches|models|services|brackets|tests))",
            b_lower,
        ):
            quantified_bullets += 1

    has_metrics = quantified_bullets >= 2
    if quantified_bullets >= 5 and action_verb_bullets >= 4:
        metrics_score = 25
    elif quantified_bullets >= 4:
        metrics_score = 20
    elif quantified_bullets >= 2:
        metrics_score = 13
    elif quantified_bullets == 1:
        metrics_score = 7
    else:
        metrics_score = 0

    domain_skill_set = set(DOMAIN_SKILLS.get(detected_domain, []))
    domain_skill_hits = len([s for s in extracted_skills if s in domain_skill_set])
    total_skill_hits = len(extracted_skills)
    effective_hits = max(domain_skill_hits, min(total_skill_hits, 7))
    if effective_hits >= 12:
        skill_score = 25
    elif effective_hits >= 9:
        skill_score = 21
    elif effective_hits >= 6:
        skill_score = 15
    elif effective_hits >= 4:
        skill_score = 10
    elif effective_hits >= 2:
        skill_score = 5
    else:
        skill_score = 1

    first_person_hits = len(re.findall(r"\b(?:i|my|me|myself|we|our)\b", text_lower))
    cliche_hits = sum(1 for c in CLICHE_WORDS if c in text_lower)

    readability_score = 0
    if 280 <= word_count <= 780:
        readability_score += 8
    elif 200 <= word_count < 280 or 780 < word_count <= 1050:
        readability_score += 5
    elif 130 <= word_count < 200:
        readability_score += 2

    if bullet_count >= 5 and action_verb_bullets >= 4:
        readability_score += 7
    elif bullet_count >= 3:
        readability_score += 4
    elif bullet_count >= 1:
        readability_score += 2

    readability_score = max(0, readability_score - min(4, first_person_hits * 2) - min(3, cliche_hits * 2))

    has_linkedin = "linkedin.com" in text_lower
    has_portfolio_or_code = bool(
        re.search(r"(?:github\.com|gitlab\.com|behance\.net|kaggle\.com|portfolio|https?://)", text_lower)
    )
    has_links = has_linkedin or has_portfolio_or_code

    alignment_score = 4 if domain_skill_hits >= 5 else (2 if domain_skill_hits >= 3 else 0)
    if has_linkedin and has_portfolio_or_code and detected_domain in {"Software/IT", "Data/AI", "Arts & Design"}:
        alignment_score += 6
    elif has_links:
        alignment_score += 4 if detected_domain not in {"Software/IT", "Data/AI"} else 3

    raw_total = section_score + metrics_score + skill_score + readability_score + alignment_score

    tips: list[str] = []
    cap = 100

    if not has_name:
        cap = min(cap, 45)
        tips.append(
            "CRITICAL: Candidate full name is missing from the resume header (ATS score capped at 45/100). Put your full name clearly on the first line."
        )
    if not has_email or not has_phone:
        cap = min(cap, 55)
        missing_contact = "email address" if not has_email else "phone number"
        tips.append(
            f"CRITICAL: Missing {missing_contact} in header (ATS score capped at 55/100). Recruiters cannot contact you without both email and phone."
        )
    if word_count < 180:
        cap = min(cap, 58)
        tips.append(
            f"CRITICAL: Resume is too sparse ({word_count} words). Expand project impact, architecture, and technical responsibilities to at least 260–650 words."
        )
    elif word_count > 1050:
        cap = min(cap, 72)
        tips.append(
            f"Resume is overly dense ({word_count} words). Condense redundant details to stay crisp within 1–2 pages."
        )
    if not has_education:
        cap = min(cap, 65)
        tips.append("CRITICAL: Missing EDUCATION section with degree, institution, graduation year, and CGPA/percentage.")

    total_score = min(cap, max(0, raw_total))

    breakdown = {
        "Section Completeness": section_score,
        "Measurable Impact": metrics_score,
        "Skill & Keyword Density": skill_score,
        "Readability & Format": readability_score,
        "Links & Role Alignment": alignment_score,
    }

    if metrics_score < 20:
        if detected_domain in {"Software/IT", "Data/AI"}:
            tips.append("Add quantified outcomes to project and internship bullets (e.g., 'Reduced API latency by 38%' or 'Handled 120k daily requests').")
        elif detected_domain == "Civil Engineering":
            tips.append("Add quantified metrics to your site or structural bullets (e.g., 'Designed G+5 RCC frame reducing steel tonnage by 11%' or 'Managed BOQ worth ₹4.5 Cr').")
        elif detected_domain == "Mechanical Engineering":
            tips.append("Quantify engineering impact in bullets (e.g., 'Reduced component weight by 16% using FEA' or 'Cut assembly rework by 22%').")
        elif detected_domain == "Electrical":
            tips.append("Include measurable technical benchmarks (e.g., 'Designed 48V BMS achieving 96% efficiency' or 'Reduced relay trip latency by 18 ms').")
        else:
            tips.append("Add quantified impact numbers (%, ₹, time saved, volume handled) inside at least 4 bullet points.")

    missing_tools = [tool for tool in DOMAIN_KEY_TOOLS.get(detected_domain, []) if tool not in extracted_skills]
    if missing_tools:
        sample_tools = ", ".join(missing_tools[:3])
        tips.append(f"Missing key {detected_domain} tools such as {sample_tools} — add verified proficiency if you have project or lab experience.")

    if not has_links:
        if detected_domain in {"Software/IT", "Data/AI"}:
            tips.append("Include clickable GitHub and LinkedIn links in your header so technical recruiters can verify live repositories.")
        else:
            tips.append("Include a LinkedIn profile or portfolio link (e.g., https://linkedin.com/in/yourname) showcasing projects or publications.")

    if not has_summary:
        tips.append("Add a crisp 2-line PROFESSIONAL SUMMARY section at the top targeting your core domain and role.")

    if not has_skills_sec or domain_skill_hits < 6:
        tips.append("Include a dedicated TECHNICAL SKILLS section with at least 8–10 domain-relevant tools and standards.")

    if bullet_count < 5 or action_verb_bullets < 3:
        tips.append("Start at least 5 experience/project bullets with strong action verbs ('Built', 'Designed', 'Reduced', 'Analyzed').")

    if first_person_hits > 0:
        tips.append("Remove first-person pronouns ('I', 'my', 'we') — strict ATS reviewers expect concise action-led phrasing.")

    if cliche_hits > 0:
        tips.append("Replace generic buzzwords ('hardworking', 'team player', 'fast learner') with concrete technical achievements.")

    if not tips:
        tips.append("Strong ATS baseline — tailor your top 3 bullet points to mirror exact keywords from each target job description.")

    return total_score, breakdown, tips, has_metrics, has_links


def _compute_ats_counterfactuals(
    text: str,
    detected_domain: str,
    extracted_skills: list[str],
    base_score: int,
) -> list[dict[str, Any]]:
    uplifts: list[dict[str, Any]] = []
    missing_tools = [t for t in DOMAIN_KEY_TOOLS.get(detected_domain, []) if t not in extracted_skills][:4]
    for tool in missing_tools:
        aug_text = f"{text}\nTECHNICAL SKILLS: {tool}"
        aug_skills = extracted_skills + [tool]
        new_score, _, _, _, _ = compute_ats_score(aug_text, detected_domain, aug_skills)
        delta = new_score - base_score
        if delta > 0:
            uplifts.append(
                {
                    "skill": tool,
                    "projected_score": float(new_score),
                    "score_delta": float(delta),
                    "label": f"+{delta} pts if you add {tool}",
                }
            )
    if base_score < 92 and len(uplifts) < 3:
        aug_metric_text = (
            f"{text}\n- Improved throughput by 32% and cut error rate by 18% across 10,000+ records.\n"
            "- Engineered automated validation saving 14 hrs/week."
        )
        m_score, _, _, _, _ = compute_ats_score(aug_metric_text, detected_domain, extracted_skills)
        m_delta = m_score - base_score
        if m_delta > 0:
            uplifts.append(
                {
                    "skill": "2 Quantified Impact Bullets",
                    "projected_score": float(m_score),
                    "score_delta": float(m_delta),
                    "label": f"+{m_delta} pts with quantified impact bullets",
                }
            )
    uplifts.sort(key=lambda item: item["score_delta"], reverse=True)
    return uplifts[:5]


def analyze_resume_text(
    raw_text: str,
    blind_mode: bool = False,
    file_path: Optional[str] = None,
    adv_cache_key: Optional[str] = None,
) -> dict[str, Any]:
    if not raw_text or len(raw_text.strip()) < 20:
        raise ValueError("Resume text is too short. Please provide readable resume content.")

    from app.adversarial import inspect_resume_adversarial

    adv = inspect_resume_adversarial(raw_text, file_path=file_path, cache_key=adv_cache_key)
    extracted_skills = extract_skills_from_text(raw_text)
    detected_domain, secondary_domains = classify_domain(raw_text, extracted_skills)
    education_branch = _detect_education_branch(raw_text)
    experience_level = _detect_experience_level(raw_text)
    phone, links = _extract_contact_details(raw_text)
    projects = _extract_projects(raw_text)

    raw_ats_score, raw_breakdown, raw_tips, has_metrics, has_links = compute_ats_score(
        raw_text, detected_domain, extracted_skills
    )

    blind_text, redacted_counts = redact_personal_identifiers(raw_text)
    blind_skills = extract_skills_from_text(blind_text)
    raw_word_count = len(re.findall(r"\b\w+\b", raw_text))
    blind_ats_score, blind_breakdown, blind_tips, _, _ = compute_ats_score(
        blind_text,
        detected_domain,
        blind_skills,
        preserve_identity_for_blind=True,
        min_word_count_floor=raw_word_count,
    )
    bias_delta = int(raw_ats_score - blind_ats_score)

    active_score = blind_ats_score if blind_mode else raw_ats_score
    active_breakdown = blind_breakdown if blind_mode else raw_breakdown
    active_tips = blind_tips if blind_mode else raw_tips
    if adv["is_flagged"]:
        top_reason = adv["reasons"][0] if adv["reasons"] else "Suspicious manipulation signal detected."
        security_tip = f"[SECURITY] Adversarial pattern flagged (risk {adv['adversarial_risk']:.2f}): {top_reason}"
        active_tips = [security_tip] + [t for t in active_tips if not t.startswith("[SECURITY]")]
    ats_counterfactuals = _compute_ats_counterfactuals(
        blind_text if blind_mode else raw_text,
        detected_domain,
        blind_skills if blind_mode else extracted_skills,
        active_score,
    )

    return {
        "raw_text": raw_text,
        "detected_domain": detected_domain,
        "secondary_domains": secondary_domains,
        "experience_level": experience_level,
        "education_branch": education_branch,
        "phone": phone,
        "links": links,
        "extracted_skills": extracted_skills,
        "projects": projects,
        "ats_score": active_score,
        "raw_ats_score": raw_ats_score,
        "blind_ats_score": blind_ats_score,
        "bias_delta": bias_delta,
        "blind_mode": blind_mode,
        "redacted_fields": redacted_counts,
        "ats_breakdown": active_breakdown,
        "ats_counterfactuals": ats_counterfactuals,
        "improvement_tips": active_tips,
        "has_metrics": has_metrics,
        "has_links": has_links,
        "adversarial_risk": adv["adversarial_risk"],
        "adversarial_flagged": adv["is_flagged"],
        "adversarial_reasons": adv["reasons"],
    }


def analyze_resume(file_path: str, filename: str, blind_mode: bool = False) -> dict[str, Any]:
    raw_text = extract_text_from_file(file_path, filename)
    if not raw_text or len(raw_text.strip()) < 20:
        raise ValueError("Could not extract readable text from the uploaded file. Please upload a text-selectable PDF or DOCX resume.")
    return analyze_resume_text(raw_text, blind_mode=blind_mode, file_path=file_path)


def is_domain_compatible(resume_domain: str, job_domain: str) -> bool:
    allowed = COMPATIBLE_DOMAINS.get(resume_domain, {resume_domain})
    return job_domain in allowed


def _ontology_partial_credit(
    req_skill: str,
    candidate_skills: list[str],
) -> tuple[float, Optional[str]]:
    req_lower = req_skill.lower()
    cand_map = {s.lower(): s for s in candidate_skills}
    if req_lower in cand_map:
        return 1.0, None

    canonical_req = next((k for k in SKILL_ONTOLOGY if k.lower() == req_lower), None)
    if not canonical_req:
        return 0.0, None

    neighbors = SKILL_ONTOLOGY.get(canonical_req, {})
    best_credit = 0.0
    best_bridge: Optional[str] = None

    for neigh, w1 in neighbors.items():
        if neigh.lower() in cand_map and w1 > best_credit:
            best_credit = w1
            best_bridge = cand_map[neigh.lower()]
            continue
        for neigh2, w2 in SKILL_ONTOLOGY.get(neigh, {}).items():
            if neigh2.lower() == req_lower:
                continue
            two_hop = round(w1 * w2 * 0.65, 3)
            if neigh2.lower() in cand_map and two_hop > best_credit:
                best_credit = two_hop
                best_bridge = cand_map[neigh2.lower()]

    return best_credit, best_bridge


def _score_single_match(
    resume_text: str,
    resume_domain: str,
    resume_skills: list[str],
    job_title: str,
    job_domain: str,
    job_description: str,
    job_required_skills: list[str],
    weights: dict[str, float],
    precomputed_semantic: Optional[float] = None,
) -> dict[str, Any]:
    resume_lower = resume_text.lower()
    resume_skill_set = {s.lower() for s in resume_skills}

    matched_skills: list[str] = []
    missing_skills: list[str] = []
    weighted_req_hits = 0.0
    weighted_req_total = 0.0

    ontology_credits: list[float] = []
    ontology_matches: list[dict[str, Any]] = []
    positive_attributions: list[dict[str, Any]] = []
    negative_attributions: list[dict[str, Any]] = []

    num_req = max(len(job_required_skills), 1)
    core_cutoff = max(1, (len(job_required_skills) + 1) // 2)

    for idx, req in enumerate(job_required_skills):
        tier_weight = 1.35 if idx < core_cutoff else 1.0
        weighted_req_total += tier_weight
        req_lower = req.lower()

        if req_lower in resume_skill_set or _skill_in_text(req, resume_lower):
            matched_skills.append(req)
            weighted_req_hits += tier_weight
            ontology_credits.append(1.0)
            positive_attributions.append(
                {
                    "term": req,
                    "weight": round(tier_weight * 12.0, 1),
                    "category": "exact_skill",
                }
            )
        else:
            missing_skills.append(req)
            credit, bridge = _ontology_partial_credit(req, resume_skills)
            ontology_credits.append(credit)
            if credit > 0.0 and bridge:
                ontology_matches.append(
                    {
                        "required": req,
                        "matched_via": bridge,
                        "similarity": round(credit, 2),
                    }
                )
                positive_attributions.append(
                    {
                        "term": f"{req} via {bridge}",
                        "weight": round(credit * 9.0, 1),
                        "category": "ontology_bridge",
                    }
                )
                negative_attributions.append(
                    {
                        "term": req,
                        "weight": round(-(1.0 - credit) * tier_weight * 7.5, 1),
                        "category": "missing_required",
                    }
                )
            else:
                negative_attributions.append(
                    {
                        "term": req,
                        "weight": round(-tier_weight * 10.0, 1),
                        "category": "missing_required",
                    }
                )

    domain_ok = is_domain_compatible(resume_domain, job_domain)
    skill_ratio = weighted_req_hits / max(weighted_req_total, 1e-6)
    ontology_ratio = sum(ontology_credits) / num_req

    job_text = f"{job_title}. Domain: {job_domain}. Skills: {', '.join(job_required_skills)}. {job_description}"

    tfidf_sim = 0.0
    try:
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        matrix = vectorizer.fit_transform([resume_text, job_text])
        tfidf_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])

        features = vectorizer.get_feature_names_out()
        r_vec = matrix[0].toarray()[0]
        j_vec = matrix[1].toarray()[0]
        prod = r_vec * j_vec
        top_idx = np.argsort(prod)[::-1][:4]
        matched_lower = {s.lower() for s in matched_skills}
        for i in top_idx:
            if prod[i] > 0.01:
                phrase = str(features[i])
                if phrase.lower() not in matched_lower and len(phrase) > 2:
                    positive_attributions.append(
                        {
                            "term": phrase,
                            "weight": round(float(prod[i]) * 45.0, 1),
                            "category": "semantic_phrase",
                        }
                    )
    except Exception:
        tfidf_sim = 0.0

    if precomputed_semantic is not None:
        semantic_sim = precomputed_semantic
    else:
        semantic_sim = tfidf_sim
        model = _get_transformer()
        if model is not None:
            try:
                embeddings = model.encode([resume_text[:2500], job_text[:2000]], normalize_embeddings=True)
                semantic_sim = float(np.dot(embeddings[0], embeddings[1]))
            except Exception:
                semantic_sim = tfidf_sim

    norm_sem = max(0.0, min(1.0, (semantic_sim - 0.16) / 0.56))
    norm_tfidf = max(0.0, min(1.0, (tfidf_sim - 0.04) / 0.34))

    semantic_score = round(norm_sem * 100.0, 1)
    lexical_skill_score = round((0.72 * skill_ratio + 0.28 * norm_tfidf) * 100.0, 1)
    ontology_partial_score = round(ontology_ratio * 100.0, 1)

    w_sem = float(weights.get("semantic", DEFAULT_MATCH_WEIGHTS["semantic"]))
    w_lex = float(weights.get("lexical", DEFAULT_MATCH_WEIGHTS["lexical"]))
    w_ont = float(weights.get("ontology", DEFAULT_MATCH_WEIGHTS["ontology"]))
    w_total = max(w_sem + w_lex + w_ont, 1e-6)

    blended_norm = (
        w_sem * (semantic_score / 100.0)
        + w_lex * (lexical_skill_score / 100.0)
        + w_ont * (ontology_partial_score / 100.0)
    ) / w_total

    if not domain_ok:
        final_score = round(max(8.0, min(28.0, blended_norm * 32.0)), 1)
        negative_attributions.insert(
            0,
            {
                "term": f"Domain mismatch ({resume_domain} vs {job_domain})",
                "weight": -24.0,
                "category": "domain_gap",
            },
        )
    else:
        exact_domain_bonus = 0.07 if resume_domain == job_domain else 0.0
        final_score = round(max(42.0, min(98.0, 36.0 + (blended_norm + exact_domain_bonus) * 60.0)), 1)

    positive_attributions.sort(key=lambda x: x["weight"], reverse=True)
    negative_attributions.sort(key=lambda x: x["weight"])

    return {
        "match_score": final_score,
        "weighted_final_score": final_score,
        "semantic_score": semantic_score,
        "lexical_skill_score": lexical_skill_score,
        "ontology_partial_score": ontology_partial_score,
        "domain_compatible": domain_ok,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "ontology_matches": ontology_matches,
        "positive_attributions": positive_attributions[:6],
        "negative_attributions": negative_attributions[:6],
        "raw_semantic_sim": semantic_sim,
        "raw_tfidf_sim": tfidf_sim,
    }


def compute_job_match(
    resume_text: str,
    resume_domain: str,
    resume_skills: list[str],
    job_title: str,
    job_domain: str,
    job_description: str,
    job_required_skills: list[str],
    blind_mode: bool = False,
    weights: Optional[dict[str, float]] = None,
    include_counterfactuals: bool = True,
    resume_file_path: Optional[str] = None,
    adv_cache_key: Optional[str] = None,
) -> dict[str, Any]:
    from app.adversarial import inspect_resume_adversarial

    active_weights = weights or DEFAULT_MATCH_WEIGHTS
    adv = inspect_resume_adversarial(
        resume_text,
        file_path=resume_file_path,
        cache_key=adv_cache_key,
    )
    eval_text = adv["sanitized_text"] if (adv["is_flagged"] and adv.get("sanitized_text")) else resume_text
    eval_skills = resume_skills
    if adv["is_flagged"] and adv["signals"].get("stuffing", {}).get("risk_score", 0.0) >= 0.45:
        eval_skills = extract_skills_from_text(eval_text) or resume_skills

    raw_res = _score_single_match(
        resume_text=eval_text,
        resume_domain=resume_domain,
        resume_skills=eval_skills,
        job_title=job_title,
        job_domain=job_domain,
        job_description=job_description,
        job_required_skills=job_required_skills,
        weights=active_weights,
    )

    bias_delta = 0.0
    raw_score = raw_res["match_score"]
    blind_score = raw_score
    redacted_fields: dict[str, int] = {}

    active_res = raw_res
    active_text = eval_text
    active_skills = eval_skills

    if blind_mode:
        blind_text, redacted_fields = redact_personal_identifiers(eval_text)
        blind_skills = extract_skills_from_text(blind_text) or eval_skills
        blind_res = _score_single_match(
            resume_text=blind_text,
            resume_domain=resume_domain,
            resume_skills=blind_skills,
            job_title=job_title,
            job_domain=job_domain,
            job_description=job_description,
            job_required_skills=job_required_skills,
            weights=active_weights,
        )
        blind_score = blind_res["match_score"]
        bias_delta = round(raw_score - blind_score, 2)
        active_res = blind_res
        active_text = blind_text
        active_skills = blind_skills

    if adv["is_flagged"]:
        penalty_mult = float(adv.get("penalty_multiplier", 1.0))
        pre_active_score = active_res["match_score"]
        raw_score = round(max(0.0, raw_score * penalty_mult), 1)
        blind_score = round(max(0.0, blind_score * penalty_mult), 1)
        bias_delta = round(raw_score - blind_score, 2) if blind_mode else 0.0
        penalized_active = round(max(0.0, pre_active_score * penalty_mult), 1)
        penalty_pts = round(max(0.0, pre_active_score - penalized_active), 1)
        active_res["match_score"] = penalized_active
        active_res["weighted_final_score"] = penalized_active
        active_res["negative_attributions"] = (
            [
                {
                    "term": "Adversarial Resume Guard Penalty",
                    "weight": -penalty_pts,
                    "category": "adversarial_guard",
                }
            ]
            + active_res["negative_attributions"]
        )[:6]

    counterfactual_uplifts: list[dict[str, Any]] = []
    if include_counterfactuals and active_res["missing_skills"]:
        base_score = active_res["match_score"]
        base_sem_sim = active_res["raw_semantic_sim"]
        cf_mult = float(adv.get("penalty_multiplier", 1.0)) if adv["is_flagged"] else 1.0
        for cand_skill in active_res["missing_skills"][:5]:
            aug_text = f"{active_text}\nSkills: {cand_skill}"
            aug_skills = list(dict.fromkeys(active_skills + [cand_skill]))
            sim_boost = min(0.95, base_sem_sim + 0.022)
            cf_res = _score_single_match(
                resume_text=aug_text,
                resume_domain=resume_domain,
                resume_skills=aug_skills,
                job_title=job_title,
                job_domain=job_domain,
                job_description=job_description,
                job_required_skills=job_required_skills,
                weights=active_weights,
                precomputed_semantic=sim_boost,
            )
            projected = round(max(0.0, cf_res["match_score"] * cf_mult), 1)
            delta = round(max(0.0, projected - base_score), 1)
            if delta > 0:
                counterfactual_uplifts.append(
                    {
                        "skill": cand_skill,
                        "projected_score": projected,
                        "score_delta": delta,
                        "label": f"+{delta}% if you add {cand_skill}",
                    }
                )
        counterfactual_uplifts.sort(key=lambda item: item["score_delta"], reverse=True)

    return {
        "match_score": active_res["match_score"],
        "weighted_final_score": active_res["weighted_final_score"],
        "semantic_score": active_res["semantic_score"],
        "lexical_skill_score": active_res["lexical_skill_score"],
        "ontology_partial_score": active_res["ontology_partial_score"],
        "domain_compatible": active_res["domain_compatible"],
        "matched_skills": active_res["matched_skills"],
        "missing_skills": active_res["missing_skills"],
        "counterfactual_uplifts": counterfactual_uplifts,
        "explainability": {
            "weights_used": active_weights,
            "ontology_matches": active_res["ontology_matches"],
            "positive_attributions": active_res["positive_attributions"],
            "negative_attributions": active_res["negative_attributions"],
        },
        "blind_mode": blind_mode,
        "raw_match_score": raw_score,
        "blind_match_score": blind_score,
        "bias_delta": bias_delta,
        "redacted_fields": redacted_fields,
        "adversarial_risk": adv["adversarial_risk"],
        "adversarial_flagged": adv["is_flagged"],
        "adversarial_reasons": adv["reasons"],
    }


def generate_interview_prep(
    job_title: str,
    job_domain: str,
    opportunity_type: str,
    job_description: str,
    matched_skills: list[str],
    missing_skills: list[str],
    counterfactual_uplifts: list[dict[str, Any]],
) -> dict[str, Any]:
    top_matched = matched_skills[:2]
    top_missing = missing_skills[:2]

    questions: list[dict[str, str]] = []
    if top_matched:
        questions.append(
            {
                "topic": f"Core Competency ({', '.join(top_matched)})",
                "difficulty": "Foundational",
                "question": f"Walk through a real project where you used {top_matched[0]} to improve reliability, latency, accuracy, or cost for a {job_domain} workflow.",
                "evaluation_focus": "Concrete architecture decisions, trade-offs, and quantified metrics.",
            }
        )
    else:
        questions.append(
            {
                "topic": f"{job_domain} Fundamentals",
                "difficulty": "Foundational",
                "question": f"What foundational principles and engineering standards guide reliable execution in a {job_title} role within {job_domain}?",
                "evaluation_focus": "Structured problem decomposition and domain terminology.",
            }
        )

    if top_missing:
        target_gap = top_missing[0]
        questions.append(
            {
                "topic": f"Skill-Gap Deep Dive ({target_gap})",
                "difficulty": "Targeted Gap",
                "question": f"How does {target_gap} fit into a production {job_domain} pipeline for {job_title}, and how would you integrate or benchmark it cleanly?",
                "evaluation_focus": "Transferable concepts from related tools and structured learning plan.",
            }
        )
    else:
        questions.append(
            {
                "topic": "End-to-End System Scaling",
                "difficulty": "Intermediate",
                "question": f"If usage or workload on your {job_title} deliverables grew 10x, which bottlenecks appear first and how do you mitigate them?",
                "evaluation_focus": "Scalability, validation, and operational monitoring.",
            }
        )

    desc_excerpt = " ".join((job_description or "").split()[:22])
    mode_hint = "36-hour sprint prototype" if opportunity_type == "Hackathon" else "production deliverable"
    questions.append(
        {
            "topic": f"{opportunity_type} Case Simulation",
            "difficulty": "Applied",
            "question": f"Given the scope ('{desc_excerpt}...'), design a modular {mode_hint} covering inputs, validation, failure modes, and measurable KPIs.",
            "evaluation_focus": "Practical clarity, edge-case handling, and verification criteria.",
        }
    )

    ranked_gaps = [u["skill"] for u in counterfactual_uplifts if u.get("skill")] or missing_skills
    gap_1 = ranked_gaps[0] if len(ranked_gaps) > 0 else f"Advanced {job_domain} Standards"
    gap_2 = ranked_gaps[1] if len(ranked_gaps) > 1 else "Benchmarking & Edge-Case Testing"

    roadmap_7_day = [
        {
            "days": "Days 1–2",
            "focus": f"Priority Uplift: {gap_1}",
            "action": f"Complete focused documentation review and implement one small standalone exercise using {gap_1}.",
        },
        {
            "days": "Days 3–4",
            "focus": f"Secondary Bridge: {gap_2}",
            "action": f"Connect {gap_2} with your existing strengths ({', '.join(top_matched) if top_matched else job_domain}) inside a mini workflow.",
        },
        {
            "days": "Days 5–6",
            "focus": "Quantified Artifact & Repo",
            "action": f"Document benchmark metrics (%, latency, accuracy, or cost reduction) matching {job_title} deliverables.",
        },
        {
            "days": "Day 7",
            "focus": "ATS Polish & Mock Interview",
            "action": "Update your resume via Fix Resume, verify blind-mode parity, and rehearse concise 90-second STAR answers.",
        },
    ]

    behavioral_tip = (
        f"Prepare 2 STAR stories with hard numbers, verify the recruiter's official domain before sharing personal documents, "
        f"and highlight transferable skills if asked about {', '.join(top_missing) if top_missing else job_domain}."
    )

    return {
        "job_title": job_title,
        "domain": job_domain,
        "technical_questions": questions,
        "roadmap_7_day": roadmap_7_day,
        "behavioral_tip": behavioral_tip,
    }
