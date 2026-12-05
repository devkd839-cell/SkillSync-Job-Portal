import difflib
import random
import re
import smtplib
import socket
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Optional
from urllib.parse import urlparse
import dns.resolver
from app.config import get_settings

settings = get_settings()

FREE_EMAIL_PROVIDERS = {
    "gmail.com",
    "yahoo.com",
    "yahoo.co.in",
    "outlook.com",
    "hotmail.com",
    "proton.me",
    "protonmail.com",
    "icloud.com",
    "me.com",
    "live.com",
    "msn.com",
    "ymail.com",
    "rediffmail.com",
    "aol.com",
    "gmx.com",
    "mail.com",
    "tempmail.com",
    "mailinator.com",
    "guerrillamail.com",
    "yopmail.com",
}

COLLEGE_DOMAIN_SUFFIXES = (
    ".edu",
    ".edu.in",
    ".ac.in",
    ".res.in",
    ".ac.uk",
    ".edu.au",
    ".edu.sg",
    ".ac.jp",
    ".ernet.in",
)

SUSPICIOUS_TLDS = (".xyz", ".top", ".click", ".tk", ".ml", ".gq", ".cf", ".buzz", ".loan", ".icu")

KNOWN_BRAND_ROOTS = {
    "google", "microsoft", "atlassian", "razorpay", "zerodha", "swiggy",
    "postman", "nvidia", "larsentoubro", "adani", "tatamotors", "bosch",
    "mahindra", "siemens", "deloitte", "flipkart", "zomato", "goldmansachs",
    "kpmg", "mckinsey", "biocon", "ogilvy", "stripe", "freshworks",
    "iitb", "iitm", "iitd", "nitk", "tifr", "srcc",
}

SCAM_POSTING_PATTERNS = [
    (r"(?:registration|security|processing|training|kit|joining)\s*(?:fee|deposit|charge|amount)", "Requests upfront registration or security fees"),
    (r"(?:pay|transfer|send)\s*(?:₹|rs\.?|inr|\$)\s*\d+", "Requests direct payment from applicants"),
    (r"(?:aadhaar|pan\s*card|bank\s*pin|cvv|upi\s*pin|debit\s*card|credit\s*card)\s*(?:upfront|required|send|share)", "Requests sensitive personal ID or banking details upfront"),
    (r"(?:t\.me/|telegram\.me/|wa\.me/|chat\.whatsapp\.com|bit\.ly/|tinyurl\.com/)", "Uses unverified off-platform messaging or obfuscated redirect links"),
    (r"(?:guaranteed\s*(?:job|placement)|no\s*interview\s*required|earn\s*(?:₹|rs\.?)\s*\d{4,}\s*(?:daily|per\s*day))", "Contains unrealistic guaranteed-placement or daily-cash clickbait"),
]


def extract_email_domain(email: str) -> str:
    return email.strip().lower().split("@")[-1]


def extract_website_domain(website: Optional[str]) -> Optional[str]:
    if not website or not website.strip():
        return None
    raw = website.strip().lower()
    if not raw.startswith(("http://", "https://")):
        raw = f"https://{raw}"
    parsed = urlparse(raw)
    host = parsed.netloc or parsed.path.split("/")[0]
    host = host.split(":")[0]
    if host.startswith("www."):
        host = host[4:]
    return host or None


def is_free_email(domain: str) -> bool:
    return domain.lower() in FREE_EMAIL_PROVIDERS


def is_college_domain(domain: str) -> bool:
    d = domain.lower()
    return any(d.endswith(suffix) for suffix in COLLEGE_DOMAIN_SUFFIXES)


def domains_match(email_domain: str, website_domain: str) -> bool:
    e = email_domain.lower().lstrip(".")
    w = website_domain.lower().lstrip(".")
    return e == w or e.endswith(f".{w}") or w.endswith(f".{e}")


def verify_domain_mx(domain: str) -> tuple[bool, str]:
    try:
        resolver = dns.resolver.Resolver()
        resolver.lifetime = 4.0
        resolver.timeout = 2.0
        answers = resolver.resolve(domain, "MX")
        records = [str(r.exchange).rstrip(".") for r in answers]
        if records:
            return True, f"Verified MX records ({records[0]})"
        return False, f"No active mail servers (MX records) found for '{domain}'."
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.resolver.NoNameservers):
        return False, f"Domain '{domain}' does not have valid MX mail servers."
    except Exception:
        try:
            socket.gethostbyname(domain)
            return True, "Domain resolved via DNS fallback"
        except Exception:
            if not settings.enforce_strict_mx:
                return True, "MX check bypassed in offline mode"
            return False, f"Could not verify active mail servers for domain '{domain}'."


def _check_typosquatting(domain: str) -> Optional[str]:
    root = domain.split(".")[0].lower()
    if root in KNOWN_BRAND_ROOTS:
        return None
    normalized = root.translate(str.maketrans({"0": "o", "1": "l", "3": "e", "5": "s", "4": "a", "7": "t"}))
    if normalized in KNOWN_BRAND_ROOTS:
        return f"Domain '{domain}' uses homoglyph characters impersonating '{normalized}'."
    for known in KNOWN_BRAND_ROOTS:
        ratio = max(
            difflib.SequenceMatcher(None, root, known).ratio(),
            difflib.SequenceMatcher(None, normalized, known).ratio(),
        )
        if 0.76 <= ratio < 1.0 and abs(len(root) - len(known)) <= 3:
            return f"Domain '{domain}' closely resembles '{known}' (possible brand typosquatting)."
    return None


def _check_name_domain_consistency(company_name: str, domain: str) -> bool:
    clean_name = re.sub(r"[^a-z0-9\s]", " ", company_name.lower())
    tokens = [t for t in clean_name.split() if len(t) >= 2 and t not in {"inc", "ltd", "pvt", "llc", "india", "corp", "university", "college", "institute", "of", "and", "the"}]
    if not tokens:
        return True
    domain_root = domain.lower().split(".")[0]
    initials = "".join(t[0] for t in tokens)
    if initials and (initials in domain_root or domain_root in initials):
        return True
    for tok in tokens:
        if tok in domain_root or difflib.SequenceMatcher(None, tok, domain_root).ratio() >= 0.65:
            return True
    return False


def ai_verify_organization(
    email: str,
    full_name: str,
    org_type: str,
    company_name: str,
    company_website: Optional[str],
    linkedin_or_cin_url: Optional[str] = None,
) -> tuple[bool, bool, int, str, Optional[str]]:
    email_domain = extract_email_domain(email)

    if is_free_email(email_domain):
        return (
            False,
            True,
            10,
            "AI Trust Guard rejected registration: Please register using your official corporate or institutional email address.",
            None,
        )

    if org_type == "college" and not is_college_domain(email_domain):
        return (
            False,
            True,
            18,
            "AI Trust Guard rejected college registration: Academic organizers must use an official college email domain (.edu, .ac.in, .edu.in, .res.in).",
            None,
        )

    website_domain = extract_website_domain(company_website)
    if not website_domain or "." not in website_domain:
        return (
            False,
            True,
            20,
            "AI Trust Guard rejected registration: A valid official company or college website domain is required.",
            None,
        )

    if not domains_match(email_domain, website_domain):
        return (
            False,
            True,
            22,
            f"AI Trust Guard flagged domain mismatch: Email domain '@{email_domain}' does not match website '{website_domain}'.",
            None,
        )

    typo_reason = _check_typosquatting(website_domain)
    if typo_reason:
        return (False, True, 15, f"AI Trust Guard flagged suspicious impersonation: {typo_reason}", None)

    mx_ok, mx_reason = verify_domain_mx(email_domain)
    if not mx_ok:
        return (False, True, 25, f"AI Trust Guard rejected unverified domain: {mx_reason}", None)

    trust_score = 78
    notes = [mx_reason]

    if website_domain.endswith(SUSPICIOUS_TLDS):
        trust_score -= 35
        notes.append(f"High-risk TLD detected on '{website_domain}'")

    if sum(1 for ch in website_domain.split(".")[0] if ch.isdigit()) >= 3:
        trust_score -= 22
        notes.append("Excessive numeric pattern in domain")

    combined_identity = f"{full_name} {company_name} {email}".lower()
    if re.search(r"\b(?:scam|fake|easy\s*cash|crypto\s*earn|quick\s*money|pay\s*fee|instant\s*loan)\b", combined_identity):
        trust_score -= 45
        notes.append("Suspicious risk keywords in organizer identity")

    if not _check_name_domain_consistency(company_name, website_domain):
        trust_score -= 18
        notes.append(f"Organization name '{company_name}' has weak lexical alignment with '{website_domain}'")
    else:
        trust_score += 10
        notes.append("Organization name aligns with verified domain")

    if linkedin_or_cin_url and linkedin_or_cin_url.strip():
        trust_score += 8
        notes.append("LinkedIn/CIN verification URL supplied")

    if org_type == "college" and is_college_domain(email_domain):
        trust_score += 6
        notes.append("Recognized academic TLD verified")

    trust_score = max(0, min(99, trust_score))
    is_suspicious = trust_score < 65
    summary = " | ".join(notes)

    if is_suspicious:
        return (
            False,
            True,
            trust_score,
            f"AI Trust Guard blocked suspicious organization (Trust Score {trust_score}/100): {summary}",
            website_domain,
        )

    return (True, False, trust_score, f"AI Verified (Trust Score {trust_score}/100): {summary}", website_domain)


def ai_scan_posting_risk(
    hr_is_suspicious: bool,
    hr_trust_score: int,
    hr_company_website: Optional[str],
    title: str,
    company_name: str,
    company_overview: str,
    description: str,
    compensation_display: str,
    hr_contact_email: str,
) -> tuple[bool, int, str]:
    if hr_is_suspicious or hr_trust_score < 60:
        return (
            False,
            95,
            "AI Trust Guard blocked posting: Your organization profile is flagged as suspicious and cannot publish jobs, internships, or hackathons.",
        )

    corpus = f"{title}\n{company_name}\n{company_overview}\n{description}\n{compensation_display}"
    findings: list[str] = []
    risk_score = 0

    for pattern, reason in SCAM_POSTING_PATTERNS:
        if re.search(pattern, corpus, flags=re.IGNORECASE):
            findings.append(reason)
            risk_score += 50

    contact_domain = extract_email_domain(hr_contact_email)
    if is_free_email(contact_domain):
        findings.append("Uses a free personal email address instead of an official domain")
        risk_score += 55

    if hr_company_website and not domains_match(contact_domain, hr_company_website):
        typo = _check_typosquatting(contact_domain)
        if typo:
            findings.append(typo)
            risk_score += 60

    if risk_score >= 45 or findings:
        return (
            False,
            min(100, risk_score),
            f"AI Trust Guard blocked suspicious listing: {'; '.join(findings)}.",
        )

    return (True, 0, "AI Content Safety Scan Passed")


def generate_otp() -> tuple[str, datetime]:
    code = f"{random.randint(100000, 999999)}"
    expires = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=15)
    return code, expires


def deliver_otp_email(email: str, full_name: str, otp_code: str) -> bool:
    if settings.smtp_host and settings.smtp_user and settings.smtp_password:
        try:
            msg = EmailMessage()
            msg["Subject"] = "SkillSync Verification Code"
            msg["From"] = settings.smtp_from or settings.smtp_user
            msg["To"] = email
            msg.set_content(
                f"Hello {full_name},\n\nYour 6-digit SkillSync recruiter verification code is: {otp_code}\n\nThis code expires in 15 minutes."
            )
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
            return True
        except Exception:
            pass

    print(f"[SkillSync Verification OTP] To: {email} ({full_name}) | Code: {otp_code}")
    return False
