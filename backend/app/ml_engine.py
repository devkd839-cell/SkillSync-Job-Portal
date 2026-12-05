import os
import re
import threading
from typing import Any
import numpy as np
import pdfplumber
import pymupdf
from docx import Document
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.config import get_settings

settings = get_settings()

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
            _transformer_model = SentenceTransformer(settings.transformer_model_name)
        except Exception:
            _transformer_failed = True
            _transformer_model = None
        return _transformer_model


def warmup_model() -> None:
    _get_transformer()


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
    "resume",
    "curriculum vitae",
    "cv",
    "professional summary",
    "summary",
    "career objective",
    "objective",
    "profile",
    "about me",
    "education",
    "academic background",
    "technical skills",
    "skills",
    "core competencies",
    "experience",
    "work experience",
    "professional experience",
    "internships",
    "experience & internships",
    "projects",
    "academic projects",
    "certifications",
    "achievements",
    "publications",
    "contact",
    "contact details",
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


def compute_ats_score(text: str, detected_domain: str, extracted_skills: list[str]) -> tuple[int, dict[str, int], list[str], bool, bool]:
    text_lower = text.lower()
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)

    has_name = _has_candidate_name(text)
    has_email = bool(re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text))
    has_phone = _extract_phone(text) is not None
    has_education = any(k in text_lower for k in ["education", "b.tech", "b.e.", "b.com", "b.sc", "b.des", "m.tech", "mba", "bachelor", "master", "university", "college"])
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


def analyze_resume_text(raw_text: str) -> dict[str, Any]:
    if not raw_text or len(raw_text.strip()) < 20:
        raise ValueError("Resume text is too short. Please provide readable resume content.")

    extracted_skills = extract_skills_from_text(raw_text)
    detected_domain, secondary_domains = classify_domain(raw_text, extracted_skills)
    education_branch = _detect_education_branch(raw_text)
    experience_level = _detect_experience_level(raw_text)
    phone, links = _extract_contact_details(raw_text)
    projects = _extract_projects(raw_text)
    ats_score, ats_breakdown, improvement_tips, has_metrics, has_links = compute_ats_score(
        raw_text, detected_domain, extracted_skills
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
        "ats_score": ats_score,
        "ats_breakdown": ats_breakdown,
        "improvement_tips": improvement_tips,
        "has_metrics": has_metrics,
        "has_links": has_links,
    }


def analyze_resume(file_path: str, filename: str) -> dict[str, Any]:
    raw_text = extract_text_from_file(file_path, filename)
    if not raw_text or len(raw_text.strip()) < 20:
        raise ValueError("Could not extract readable text from the uploaded file. Please upload a text-selectable PDF or DOCX resume.")
    return analyze_resume_text(raw_text)


def is_domain_compatible(resume_domain: str, job_domain: str) -> bool:
    allowed = COMPATIBLE_DOMAINS.get(resume_domain, {resume_domain})
    return job_domain in allowed


def compute_job_match(
    resume_text: str,
    resume_domain: str,
    resume_skills: list[str],
    job_title: str,
    job_domain: str,
    job_description: str,
    job_required_skills: list[str],
) -> dict[str, Any]:
    resume_lower = resume_text.lower()
    resume_skill_set = {s.lower() for s in resume_skills}

    matched_skills: list[str] = []
    missing_skills: list[str] = []
    for req in job_required_skills:
        req_lower = req.lower()
        if req_lower in resume_skill_set or _skill_in_text(req, resume_lower):
            matched_skills.append(req)
        else:
            missing_skills.append(req)

    domain_ok = is_domain_compatible(resume_domain, job_domain)
    skill_ratio = len(matched_skills) / max(len(job_required_skills), 1)

    job_text = f"{job_title}. Domain: {job_domain}. Skills: {', '.join(job_required_skills)}. {job_description}"

    tfidf_sim = 0.0
    try:
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        matrix = vectorizer.fit_transform([resume_text, job_text])
        tfidf_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    except Exception:
        tfidf_sim = 0.0

    semantic_sim = tfidf_sim
    model = _get_transformer()
    if model is not None:
        try:
            embeddings = model.encode([resume_text[:2500], job_text[:2000]], normalize_embeddings=True)
            semantic_sim = float(np.dot(embeddings[0], embeddings[1]))
        except Exception:
            semantic_sim = tfidf_sim

    norm_sem = max(0.0, min(1.0, (semantic_sim - 0.18) / 0.55))
    norm_tfidf = max(0.0, min(1.0, (tfidf_sim - 0.05) / 0.35))

    if not domain_ok:
        raw_score = (0.50 * skill_ratio + 0.30 * norm_sem + 0.20 * norm_tfidf) * 32.0
        final_score = round(max(8.0, min(28.0, raw_score)), 1)
    else:
        exact_domain_bonus = 0.08 if resume_domain == job_domain else 0.0
        blended = (0.45 * skill_ratio) + (0.35 * norm_sem) + (0.20 * norm_tfidf) + exact_domain_bonus
        final_score = round(max(42.0, min(97.0, 38.0 + blended * 58.0)), 1)

    return {
        "match_score": final_score,
        "domain_compatible": domain_ok,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
    }
