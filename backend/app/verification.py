import difflib
import random
import re
import smtplib
import socket
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Any, Optional
from urllib.parse import urlparse
import dns.resolver
from app.config import get_settings
from app.ml_engine import predict_fraud_probability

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
    "iitb", "iitm", "iitd", "nitk", "tifr", "srcc", "skillsync",
}

SCAM_POSTING_PATTERNS = [
    (r"(?:registration|security|processing|training|kit|joining)\s*(?:fee|deposit|charge|amount)", "Requests upfront registration or security fees"),
    (r"(?:pay|transfer|send)\s*(?:₹|rs\.?|inr|\$)\s*\d+", "Requests direct payment from applicants"),
    (r"(?:aadhaar|pan\s*card|bank\s*pin|cvv|upi\s*pin|debit\s*card|credit\s*card)\s*(?:upfront|required|send|share)", "Requests sensitive personal ID or banking details upfront"),
    (r"(?:t\.me/|telegram\.me/|wa\.me/|chat\.whatsapp\.com|bit\.ly/|tinyurl\.com/)", "Uses unverified off-platform messaging or obfuscated redirect links"),
    (r"(?:guaranteed\s*(?:job|placement)|no\s*interview\s*required|earn\s*(?:₹|rs\.?)\s*\d{4,}\s*(?:daily|per\s*day))", "Contains unrealistic guaranteed-placement or daily-cash clickbait"),
]

_DNS_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_DNS_CACHE_TTL_SECONDS = 900.0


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


def _levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ch_a in enumerate(a, start=1):
        curr = [i]
        for j, ch_b in enumerate(b, start=1):
            cost = 0 if ch_a == ch_b else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def compute_homoglyph_similarity(domain: str) -> tuple[float, Optional[str], bool, Optional[str]]:
    clean_domain = (domain or "").strip().lower()
    if not clean_domain or "." not in clean_domain:
        return 0.0, None, False, None

    root = clean_domain.split(".")[0]
    if root in KNOWN_BRAND_ROOTS:
        return 0.0, root, False, None

    normalized = (
        root.replace("rn", "m")
        .replace("vv", "w")
        .replace("cl", "d")
        .translate(str.maketrans({"0": "o", "1": "l", "3": "e", "5": "s", "4": "a", "7": "t", "8": "b"}))
    )

    if normalized in KNOWN_BRAND_ROOTS:
        return (
            1.0,
            normalized,
            True,
            f"Domain '{clean_domain}' uses confusable homoglyph characters impersonating '{normalized}'.",
        )

    best_score = 0.0
    best_brand: Optional[str] = None

    for known in KNOWN_BRAND_ROOTS:
        if len(root) > len(known) + 4:
            for tok in re.split(r"[-_]", normalized):
                if tok == known:
                    return (
                        0.96,
                        known,
                        True,
                        f"Domain '{clean_domain}' embeds protected brand token '{known}' alongside deceptive prefix/suffix.",
                    )

        max_len = max(len(root), len(known), 1)
        lev_raw = 1.0 - (_levenshtein_distance(root, known) / max_len)
        lev_norm = 1.0 - (_levenshtein_distance(normalized, known) / max(len(normalized), len(known), 1))
        seq_norm = difflib.SequenceMatcher(None, normalized, known).ratio()
        sim = max(lev_raw, lev_norm, seq_norm)
        if sim > best_score:
            best_score = sim
            best_brand = known

    best_score = round(best_score, 4)
    if best_brand and best_score >= 0.76 and abs(len(root) - len(best_brand)) <= 4:
        return (
            best_score,
            best_brand,
            True,
            f"Domain '{clean_domain}' closely resembles protected brand '{best_brand}' (homoglyph similarity {best_score:.2f}).",
        )

    return best_score, best_brand, False, None


def _check_typosquatting(domain: str) -> Optional[str]:
    _score, _brand, flagged, reason = compute_homoglyph_similarity(domain)
    return reason if flagged else None


def _query_dns_records(domain: str, live_dns: bool = True) -> dict[str, Any]:
    clean_domain = (domain or "").strip().lower()
    now_ts = time.time()

    cached = _DNS_CACHE.get(clean_domain)
    if cached and (now_ts - cached[0]) < _DNS_CACHE_TTL_SECONDS:
        return cached[1]

    if not live_dns or not clean_domain or "." not in clean_domain:
        is_known = clean_domain.split(".")[0] in KNOWN_BRAND_ROOTS or is_college_domain(clean_domain)
        is_susp_tld = clean_domain.endswith(SUSPICIOUS_TLDS)
        fallback_mx = bool(is_known and not is_free_email(clean_domain) and not is_susp_tld)
        return {
            "has_mx_record": fallback_mx,
            "has_spf_record": is_known,
            "has_dmarc_record": is_known,
            "mx_detail": "Cached corporate/academic verification" if fallback_mx else "DNS live audit pending",
            "spf_detail": "SPF expected for verified domain" if is_known else "Not queried in fast list mode",
            "dmarc_detail": "DMARC expected for verified domain" if is_known else "Not queried in fast list mode",
            "mx_records": [],
        }

    resolver = dns.resolver.Resolver()
    resolver.lifetime = 1.8
    resolver.timeout = 1.0

    has_mx = False
    mx_records: list[str] = []
    mx_detail = f"No active MX mail servers found for '{clean_domain}'."

    try:
        answers = resolver.resolve(clean_domain, "MX")
        mx_records = [str(r.exchange).rstrip(".") for r in answers]
        if mx_records:
            has_mx = True
            mx_detail = f"Verified MX records ({mx_records[0]})"
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer):
        has_mx = False
        mx_detail = f"Domain '{clean_domain}' does not have valid MX mail servers."
    except Exception:
        try:
            socket.gethostbyname(clean_domain)
            has_mx = True
            mx_detail = "Domain resolved via A/host DNS fallback"
        except Exception:
            is_known_or_acad = clean_domain.split(".")[0] in KNOWN_BRAND_ROOTS or is_college_domain(clean_domain)
            if not settings.enforce_strict_mx or (is_known_or_acad and not clean_domain.endswith(SUSPICIOUS_TLDS)):
                has_mx = True
                mx_detail = "DNS offline fallback (verified domain allowlist)"
            else:
                has_mx = False
                mx_detail = f"DNS unreachable in offline environment for '{clean_domain}'."

    has_spf = False
    spf_detail = "No v=spf1 TXT record found"
    try:
        txt_answers = resolver.resolve(clean_domain, "TXT")
        for rdata in txt_answers:
            txt_val = "".join(
                s.decode("utf-8", errors="ignore") if isinstance(s, bytes) else str(s)
                for s in rdata.strings
            )
            if "v=spf1" in txt_val.lower():
                has_spf = True
                spf_detail = txt_val[:90]
                break
    except Exception:
        spf_detail = "SPF record unavailable or lookup timed out"

    has_dmarc = False
    dmarc_detail = "No _dmarc v=DMARC1 policy record found"
    try:
        dmarc_answers = resolver.resolve(f"_dmarc.{clean_domain}", "TXT")
        for rdata in dmarc_answers:
            txt_val = "".join(
                s.decode("utf-8", errors="ignore") if isinstance(s, bytes) else str(s)
                for s in rdata.strings
            )
            if "v=dmarc1" in txt_val.lower():
                has_dmarc = True
                dmarc_detail = txt_val[:90]
                break
    except Exception:
        dmarc_detail = "DMARC record unavailable or lookup timed out"

    result = {
        "has_mx_record": has_mx,
        "has_spf_record": has_spf,
        "has_dmarc_record": has_dmarc,
        "mx_detail": mx_detail,
        "spf_detail": spf_detail,
        "dmarc_detail": dmarc_detail,
        "mx_records": mx_records,
    }
    _DNS_CACHE[clean_domain] = (now_ts, result)
    return result


def verify_domain_mx(domain: str) -> tuple[bool, str]:
    dns_info = _query_dns_records(domain, live_dns=True)
    return dns_info["has_mx_record"], dns_info["mx_detail"]


def extract_network_features(
    email: str,
    company_website: Optional[str] = None,
    linkedin_or_cin_url: Optional[str] = None,
    perform_live_dns: bool = True,
) -> dict[str, Any]:
    email_domain = extract_email_domain(email)
    website_domain = extract_website_domain(company_website)
    audit_domain = website_domain or email_domain

    free_flag = is_free_email(email_domain)
    academic_flag = is_college_domain(email_domain)
    trusted_corp_tlds = (".com", ".in", ".co.in", ".org", ".io", ".dev", ".ai", ".ac.in", ".edu", ".edu.in")
    same_root_trusted = bool(
        website_domain
        and email_domain.split(".")[0] == website_domain.split(".")[0]
        and email_domain.endswith(trusted_corp_tlds)
        and website_domain.endswith(trusted_corp_tlds)
    )
    domain_mismatch = bool(website_domain and not domains_match(email_domain, website_domain) and not same_root_trusted)
    suspicious_tld = bool(audit_domain.endswith(SUSPICIOUS_TLDS))
    homo_score, matched_brand, impersonation_flag, homo_reason = compute_homoglyph_similarity(audit_domain)
    dns_info = _query_dns_records(email_domain, live_dns=perform_live_dns)

    return {
        "domain": audit_domain,
        "email_domain": email_domain,
        "has_mx_record": bool(dns_info["has_mx_record"]),
        "has_spf_record": bool(dns_info["has_spf_record"]),
        "has_dmarc_record": bool(dns_info["has_dmarc_record"]),
        "is_free_email": free_flag,
        "is_academic_domain": academic_flag,
        "homoglyph_similarity_score": homo_score,
        "impersonation_flag": impersonation_flag,
        "matched_protected_brand": matched_brand if impersonation_flag else None,
        "homoglyph_reason": homo_reason,
        "suspicious_tld": suspicious_tld,
        "domain_mismatch": domain_mismatch,
        "has_linkedin_or_cin": bool(linkedin_or_cin_url and linkedin_or_cin_url.strip()),
        "mx_detail": dns_info["mx_detail"],
        "spf_detail": dns_info["spf_detail"],
        "dmarc_detail": dns_info["dmarc_detail"],
    }


def _check_name_domain_consistency(company_name: str, domain: str) -> bool:
    clean_name = re.sub(r"[^a-z0-9\s]", " ", company_name.lower())
    tokens = [
        t
        for t in clean_name.split()
        if len(t) >= 2
        and t not in {"inc", "ltd", "pvt", "llc", "india", "corp", "university", "college", "institute", "of", "and", "the"}
    ]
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


def evaluate_organization_trust(
    email: str,
    full_name: str,
    org_type: str,
    company_name: str,
    company_website: Optional[str],
    linkedin_or_cin_url: Optional[str] = None,
    perform_live_dns: bool = True,
) -> dict[str, Any]:
    email_domain = extract_email_domain(email)
    website_domain = extract_website_domain(company_website)
    network_features = extract_network_features(
        email=email,
        company_website=company_website,
        linkedin_or_cin_url=linkedin_or_cin_url,
        perform_live_dns=perform_live_dns,
    )

    identity_corpus = f"{company_name} {full_name} {email} {website_domain or ''}".strip()
    fusion = predict_fraud_probability(identity_corpus, network_features)

    if network_features["is_free_email"]:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 10,
            "reason": "AI Trust Guard rejected registration: Please register using your official corporate or institutional email address.",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 10,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(88.0, fusion["network_risk_score"]),
                "impersonation_flag": fusion["impersonation_flag"],
                "fraud_probability": max(0.9, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": ["Uses free personal email provider"] + fusion["top_risk_factors"],
                "network_features": network_features,
            },
        }

    if org_type == "college" and not network_features["is_academic_domain"]:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 18,
            "reason": "AI Trust Guard rejected college registration: Academic organizers must use an official college email domain (.edu, .ac.in, .edu.in, .res.in).",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 18,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(80.0, fusion["network_risk_score"]),
                "impersonation_flag": fusion["impersonation_flag"],
                "fraud_probability": max(0.82, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": ["College account lacks official .edu/.ac.in domain"] + fusion["top_risk_factors"],
                "network_features": network_features,
            },
        }

    if not website_domain or "." not in website_domain:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 20,
            "reason": "AI Trust Guard rejected registration: A valid official company or college website domain is required.",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 20,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": 82.0,
                "impersonation_flag": False,
                "fraud_probability": 0.80,
                "model_source": fusion["model_source"],
                "top_risk_factors": ["Missing valid official website domain"],
                "network_features": network_features,
            },
        }

    if network_features["domain_mismatch"]:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 22,
            "reason": f"AI Trust Guard flagged domain mismatch: Email domain '@{email_domain}' does not match website '{website_domain}'.",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 22,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(82.0, fusion["network_risk_score"]),
                "impersonation_flag": fusion["impersonation_flag"],
                "fraud_probability": max(0.78, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": [f"Email '@{email_domain}' mismatches website '{website_domain}'"],
                "network_features": network_features,
            },
        }

    if network_features["impersonation_flag"] and network_features["homoglyph_reason"]:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 15,
            "reason": f"AI Trust Guard flagged suspicious impersonation: {network_features['homoglyph_reason']}",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 15,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(92.0, fusion["network_risk_score"]),
                "impersonation_flag": True,
                "fraud_probability": max(0.88, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": [network_features["homoglyph_reason"]] + fusion["top_risk_factors"],
                "network_features": network_features,
            },
        }

    if not network_features["has_mx_record"]:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": 25,
            "reason": f"AI Trust Guard rejected unverified domain: {network_features['mx_detail']}",
            "website_domain": None,
            "trust_breakdown": {
                "overall_trust_score": 25,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(80.0, fusion["network_risk_score"]),
                "impersonation_flag": False,
                "fraud_probability": max(0.75, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": [network_features["mx_detail"]],
                "network_features": network_features,
            },
        }

    trust_score = 78
    notes = [network_features["mx_detail"]]

    if network_features["has_spf_record"]:
        trust_score += 4
        notes.append("SPF verified")
    if network_features["has_dmarc_record"]:
        trust_score += 4
        notes.append("DMARC verified")

    if network_features["suspicious_tld"]:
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
        trust_score += 8
        notes.append("Organization name aligns with verified domain")

    if network_features["has_linkedin_or_cin"]:
        trust_score += 6
        notes.append("LinkedIn/CIN verification URL supplied")

    if org_type == "college" and network_features["is_academic_domain"]:
        trust_score += 6
        notes.append("Recognized academic TLD verified")

    trust_score = max(0, min(99, trust_score))
    is_suspicious = trust_score < 65
    summary = " | ".join(notes)

    trust_breakdown = {
        "overall_trust_score": trust_score,
        "text_risk_score": fusion["text_risk_score"],
        "network_risk_score": fusion["network_risk_score"],
        "impersonation_flag": fusion["impersonation_flag"],
        "fraud_probability": fusion["fraud_probability"],
        "model_source": fusion["model_source"],
        "top_risk_factors": fusion["top_risk_factors"],
        "network_features": network_features,
    }

    if is_suspicious:
        return {
            "allowed": False,
            "is_suspicious": True,
            "trust_score": trust_score,
            "reason": f"AI Trust Guard blocked suspicious organization (Trust Score {trust_score}/100): {summary}",
            "website_domain": website_domain,
            "trust_breakdown": trust_breakdown,
        }

    return {
        "allowed": True,
        "is_suspicious": False,
        "trust_score": trust_score,
        "reason": f"AI Verified (Trust Score {trust_score}/100): {summary}",
        "website_domain": website_domain,
        "trust_breakdown": trust_breakdown,
    }


def ai_verify_organization(
    email: str,
    full_name: str,
    org_type: str,
    company_name: str,
    company_website: Optional[str],
    linkedin_or_cin_url: Optional[str] = None,
) -> tuple[bool, bool, int, str, Optional[str]]:
    res = evaluate_organization_trust(
        email=email,
        full_name=full_name,
        org_type=org_type,
        company_name=company_name,
        company_website=company_website,
        linkedin_or_cin_url=linkedin_or_cin_url,
        perform_live_dns=True,
    )
    return (
        res["allowed"],
        res["is_suspicious"],
        res["trust_score"],
        res["reason"],
        res["website_domain"],
    )


def evaluate_posting_trust(
    hr_is_suspicious: bool,
    hr_trust_score: int,
    hr_company_website: Optional[str],
    title: str,
    company_name: str,
    company_overview: str,
    description: str,
    compensation_display: str,
    hr_contact_email: str,
    hr_linkedin_or_cin_url: Optional[str] = None,
    perform_live_dns: bool = True,
) -> dict[str, Any]:
    corpus = f"{title}\n{company_name}\n{company_overview}\n{description}\n{compensation_display}"
    network_features = extract_network_features(
        email=hr_contact_email,
        company_website=hr_company_website,
        linkedin_or_cin_url=hr_linkedin_or_cin_url,
        perform_live_dns=perform_live_dns,
    )
    fusion = predict_fraud_probability(corpus, network_features)

    findings = list(fusion["top_risk_factors"])
    overall_trust = fusion["overall_trust_score"]

    for pattern, reason in SCAM_POSTING_PATTERNS:
        if re.search(pattern, corpus, flags=re.IGNORECASE) and reason not in findings:
            findings.append(reason)

    hard_text_flag = any(
        re.search(pattern, corpus, flags=re.IGNORECASE) for pattern, _ in SCAM_POSTING_PATTERNS
    )

    if hr_is_suspicious or hr_trust_score < 60:
        overall_trust = min(overall_trust, hr_trust_score or 25)
        if "Recruiter account is flagged as suspicious" not in findings:
            findings.insert(0, "Recruiter account is flagged as suspicious or unverified")
        return {
            "is_safe": False,
            "risk_score": 95,
            "reason": "AI Trust Guard blocked posting: Your organization profile is flagged as suspicious and cannot publish jobs, internships, or hackathons.",
            "trust_breakdown": {
                "overall_trust_score": overall_trust,
                "text_risk_score": fusion["text_risk_score"],
                "network_risk_score": max(75.0, fusion["network_risk_score"]),
                "impersonation_flag": fusion["impersonation_flag"],
                "fraud_probability": max(0.85, fusion["fraud_probability"]),
                "model_source": fusion["model_source"],
                "top_risk_factors": findings[:6],
                "network_features": network_features,
            },
        }

    is_blocked = (
        hard_text_flag
        or network_features["is_free_email"]
        or network_features["impersonation_flag"]
        or fusion["fraud_probability"] >= 0.65
    )

    risk_score = int(round(fusion["fraud_probability"] * 100))
    trust_breakdown = {
        "overall_trust_score": overall_trust,
        "text_risk_score": fusion["text_risk_score"],
        "network_risk_score": fusion["network_risk_score"],
        "impersonation_flag": fusion["impersonation_flag"],
        "fraud_probability": fusion["fraud_probability"],
        "model_source": fusion["model_source"],
        "top_risk_factors": findings[:6],
        "network_features": network_features,
    }

    if is_blocked:
        return {
            "is_safe": False,
            "risk_score": min(100, max(55, risk_score)),
            "reason": f"AI Trust Guard blocked suspicious listing: {'; '.join(findings[:4])}.",
            "trust_breakdown": trust_breakdown,
        }

    return {
        "is_safe": True,
        "risk_score": risk_score,
        "reason": "AI Content Safety & Multi-Modal Trust Scan Passed",
        "trust_breakdown": trust_breakdown,
    }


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
    res = evaluate_posting_trust(
        hr_is_suspicious=hr_is_suspicious,
        hr_trust_score=hr_trust_score,
        hr_company_website=hr_company_website,
        title=title,
        company_name=company_name,
        company_overview=company_overview,
        description=description,
        compensation_display=compensation_display,
        hr_contact_email=hr_contact_email,
        perform_live_dns=True,
    )
    return res["is_safe"], res["risk_score"], res["reason"]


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
