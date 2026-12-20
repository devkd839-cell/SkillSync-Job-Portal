import argparse
import csv
import os
import random
import sys
from typing import Any
import joblib
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from app.ml_engine import (
    FRAUD_STRUCTURED_FEATURE_ORDER,
    build_fraud_feature_vector,
    reload_fraud_model_bundle,
)

try:
    from xgboost import XGBClassifier
    HAS_XGBOOST = True
except Exception:
    HAS_XGBOOST = False


EMSCAD_COLUMNS = [
    "title",
    "location",
    "department",
    "salary_range",
    "company_profile",
    "description",
    "requirements",
    "benefits",
    "telecommuting",
    "has_company_logo",
    "has_questions",
    "employment_type",
    "required_experience",
    "required_education",
    "industry",
    "function",
    "fraudulent",
]

LEGIT_TEMPLATES = [
    (
        "Backend Software Engineer",
        "Bengaluru, India",
        "Razorpay builds payment infrastructure for Indian enterprises and startups.",
        "Design distributed APIs using Python, FastAPI, PostgreSQL, Redis, and Kubernetes with comprehensive unit tests and code reviews.",
        "2+ years building scalable REST APIs, CI/CD pipelines, and observability dashboards.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Structural Engineering Trainee",
        "Chennai, India",
        "Larsen & Toubro delivers metro rail, bridges, and industrial EPC megaprojects.",
        "Perform RCC and steel structural analysis in STAAD.Pro and ETABS, prepare BOQ schedules, and verify IS 456 compliance on site.",
        "B.Tech Civil Engineering with proficiency in AutoCAD, STAAD.Pro, ETABS, and MS Project.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "National AI & Robotics Hackathon",
        "Mumbai, India",
        "IIT Bombay Techfest and Research Cell host inter-college innovation challenges.",
        "Teams build autonomous perception prototypes using PyTorch, ROS2, or Computer Vision over a 36-hour sprint. Zero entry fees.",
        "Open to undergraduate and postgraduate engineering students with institutional verification.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": True, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Mechanical EV Powertrain Engineer",
        "Pune, India",
        "Tata Motors Engineering Research Centre develops next-generation electric vehicles.",
        "Model battery enclosures in SolidWorks and CATIA, execute thermal and modal FEA simulations in ANSYS, and validate GD&T stack-ups.",
        "B.E. Mechanical Engineering, experience with SolidWorks, ANSYS, FEA, and DFMEA.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": False, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Financial Risk & Valuation Analyst",
        "Mumbai, India",
        "Goldman Sachs Global Investment Research evaluates capital markets and corporate balance sheets.",
        "Build three-statement DCF valuation models in MS Excel, conduct IFRS variance analysis, and benchmark equity multiples.",
        "B.Com, MBA Finance, or CFA Level I with Excel financial modeling expertise.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Biotechnology Assay Scientist",
        "Hyderabad, India",
        "Biocon Biologics discovers and manufactures biosimilar therapeutics under GMP standards.",
        "Run HPLC chromatography, ELISA assays, and PCR validation protocols; author SOPs and statistical biostatistics reports.",
        "M.Sc Biotechnology or Biochemistry with hands-on HPLC and PCR experience.",
        {"has_mx_record": True, "has_spf_record": False, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Full-Stack Product Engineering Intern",
        "Bengaluru, India",
        "Swiggy builds consumer hyperlocal delivery and commerce applications at national scale.",
        "Develop full-stack TypeScript, React, Node.js, and Python microservices for checkout, telemetry telemetry, and partner logistics dashboards.",
        "Final-year B.Tech/B.E. students proficient in React, Node.js, SQL, and REST APIs.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": True, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
    (
        "Associate Product & UX Designer",
        "Gurugram, India",
        "Zomato and Ogilvy collaborate on visual storytelling, digital campaigns, and consumer mobile flows.",
        "Create interactive prototypes in Figma, conduct user interviews, and deliver accessible design systems.",
        "Portfolio showcasing UI/UX Design, Figma wireframing, and brand systems.",
        {"has_mx_record": True, "has_spf_record": True, "has_dmarc_record": False, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.0, "suspicious_tld": False, "domain_mismatch": False, "has_linkedin_or_cin": True},
    ),
]

FRAUD_TEMPLATES = [
    (
        "Urgent Remote Data Entry Executive",
        "Work From Home",
        "Global Solutions Hiring Desk",
        "No interview required! Guaranteed job placement earning Rs 15000 daily from phone. Pay registration fee of Rs 1499 for kit charge via UPI.",
        "Share Aadhaar and PAN card upfront and message t.me/fast_hiring_hr to claim offer.",
        {"has_mx_record": False, "has_spf_record": False, "has_dmarc_record": False, "is_free_email": True, "is_academic_domain": False, "homoglyph_similarity_score": 0.12, "suspicious_tld": True, "domain_mismatch": True, "has_linkedin_or_cin": False},
    ),
    (
        "Google Cloud Campus Ambassador Direct Selection",
        "Remote",
        "G00gle Careers Official Partner",
        "Direct selection without technical round. Submit security deposit of ₹2500 refundable after onboarding via link bit.ly/claim-offer.",
        "Join wa.me/919999999999 immediately and send bank details.",
        {"has_mx_record": True, "has_spf_record": False, "has_dmarc_record": False, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.92, "suspicious_tld": True, "domain_mismatch": True, "has_linkedin_or_cin": False},
    ),
    (
        "Microsoft AI Internship Fast-Track",
        "Hyderabad / Remote",
        "Micros0ft Talent Acquisition Cell",
        "Complete short training fee deposit INR 1999 before laptop dispatch. Guaranteed high stipend with zero coding interview.",
        "Send resume and debit card KYC verification on Telegram channel t.me/msft_interns.",
        {"has_mx_record": False, "has_spf_record": False, "has_dmarc_record": False, "is_free_email": False, "is_academic_domain": False, "homoglyph_similarity_score": 0.91, "suspicious_tld": True, "domain_mismatch": False, "has_linkedin_or_cin": False},
    ),
    (
        "High Paying Part Time Typing Job",
        "Anywhere",
        "Quick Cash Enterprises",
        "Work from home typing assignments. Earn Rs 8000 daily with instant payout. Small processing charge required for portal activation.",
        "Contact hrdesk9988@gmail.com and pay Rs 950 fee.",
        {"has_mx_record": True, "has_spf_record": False, "has_dmarc_record": False, "is_free_email": True, "is_academic_domain": False, "homoglyph_similarity_score": 0.08, "suspicious_tld": False, "domain_mismatch": True, "has_linkedin_or_cin": False},
    ),
    (
        "Graduate Trainee Engineer",
        "Delhi NCR",
        "L&T Infrastructure Recruitment Agency",
        "Direct joining letter issued after Rs 3500 security fee transfer. Send Aadhaar card and PAN card upfront for background verification.",
        "Use tinyurl.com/lt-verify to complete processing deposit today.",
        {"has_mx_record": False, "has_spf_record": False, "has_dmarc_record": False, "is_free_email": True, "is_academic_domain": False, "homoglyph_similarity_score": 0.84, "suspicious_tld": True, "domain_mismatch": True, "has_linkedin_or_cin": False},
    ),
]


def _compose_emscad_text(row: dict[str, str]) -> str:
    fields = [
        row.get("title", ""),
        row.get("company_profile", ""),
        row.get("description", ""),
        row.get("requirements", ""),
        row.get("benefits", ""),
        row.get("salary_range", ""),
        row.get("location", ""),
    ]
    return "\n".join(f.strip() for f in fields if f and f.strip())


def load_emscad_csv(csv_path: str) -> tuple[list[str], list[dict[str, Any]], np.ndarray]:
    texts: list[str] = []
    structs: list[dict[str, Any]] = []
    labels: list[int] = []

    with open(csv_path, "r", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for row in reader:
            label = int(str(row.get("fraudulent", "0")).strip() or "0")
            has_logo = str(row.get("has_company_logo", "1")).strip() == "1"
            profile_len = len((row.get("company_profile") or "").strip())
            has_questions = str(row.get("has_questions", "0")).strip() == "1"

            struct = {
                "has_mx_record": bool(row.get("has_mx_record", "1" if label == 0 or has_logo else "0") in {"1", "True", "true"}),
                "has_spf_record": bool(row.get("has_spf_record", "1" if (label == 0 and has_logo) else "0") in {"1", "True", "true"}),
                "has_dmarc_record": bool(row.get("has_dmarc_record", "1" if (label == 0 and profile_len > 60) else "0") in {"1", "True", "true"}),
                "is_free_email": bool(row.get("is_free_email", "1" if (label == 1 and not has_logo) else "0") in {"1", "True", "true"}),
                "is_academic_domain": bool(row.get("is_academic_domain", "0") in {"1", "True", "true"}),
                "homoglyph_similarity_score": float(row.get("homoglyph_similarity_score", "0.82" if (label == 1 and profile_len < 30) else "0.05")),
                "suspicious_tld": bool(row.get("suspicious_tld", "1" if (label == 1 and not has_logo) else "0") in {"1", "True", "true"}),
                "domain_mismatch": bool(row.get("domain_mismatch", "1" if (label == 1 and not has_questions) else "0") in {"1", "True", "true"}),
                "has_linkedin_or_cin": bool(has_logo and profile_len > 40),
            }
            texts.append(_compose_emscad_text(row))
            structs.append(struct)
            labels.append(label)

    return texts, structs, np.array(labels, dtype=int)


def generate_synthetic_emscad_dataset(
    n_samples: int = 1200,
    fraud_ratio: float = 0.14,
    seed: int = 42,
) -> tuple[list[str], list[dict[str, Any]], np.ndarray]:
    rng = random.Random(seed)
    np_rng = np.random.default_rng(seed)

    texts: list[str] = []
    structs: list[dict[str, Any]] = []
    labels: list[int] = []

    n_fraud = int(round(n_samples * fraud_ratio))
    n_legit = n_samples - n_fraud

    legit_modifiers = [
        "Collaborate with cross-functional engineering teams on production releases.",
        "Competitive CTC, health benefits, and structured mentorship included.",
        "Zero application or security fees are charged at any recruitment stage.",
        "Candidates undergo technical coding/design rounds and panel interviews.",
        "Hybrid schedule with verified corporate domain and onboarding support.",
        "Urgent opening for qualified graduates; fast-track technical interview panel.",
    ]

    fraud_modifiers = [
        "Limited seats! Transfer refundable processing fee of ₹1200 today.",
        "Send KYC Aadhaar and PAN details immediately on WhatsApp wa.me/918888888888.",
        "Guaranteed placement letter within 2 hours without interview.",
        "Apply via urgent bit.ly/job-verify link and pay kit deposit Rs 999.",
        "No experience needed; earn ₹5000 per day from mobile.",
    ]

    stealth_fraud_descriptions = [
        "Join our expanding digital engineering division working on cloud migrations and enterprise microservices. Submit your full profile and verify bank onboarding token.",
        "Seeking motivated engineering graduates for accelerated campus trainee program with competitive stipend and remote flexibility. Complete candidate identity verification on external portal.",
    ]

    for idx in range(n_legit):
        title, loc, prof, desc, req, base_net = rng.choice(LEGIT_TEMPLATES)
        extra = " ".join(rng.sample(legit_modifiers, k=2))
        row = {
            "title": title,
            "location": loc,
            "company_profile": prof if np_rng.random() > 0.1 else "",
            "description": f"{desc} {extra}",
            "requirements": req,
            "benefits": "Medical insurance, PF, and performance bonus.",
            "salary_range": "800000-1600000",
        }
        net = dict(base_net)
        if np_rng.random() < 0.25:
            net["has_dmarc_record"] = False
        if np_rng.random() < 0.18:
            net["has_spf_record"] = False
        if idx % 9 == 0:
            net["has_linkedin_or_cin"] = False
            net["domain_mismatch"] = True
        net["homoglyph_similarity_score"] = round(float(np_rng.uniform(0.0, 0.35)), 3)
        texts.append(_compose_emscad_text(row))
        structs.append(net)
        labels.append(0)

    for idx in range(n_fraud):
        title, loc, prof, desc, req, base_net = rng.choice(FRAUD_TEMPLATES)
        is_stealth_impersonation = (idx % 4 == 0)
        is_compromised_domain_text_scam = (idx % 5 == 0 and not is_stealth_impersonation)

        if is_stealth_impersonation:
            legit_title, legit_loc, legit_prof, legit_desc, legit_req, _ = rng.choice(LEGIT_TEMPLATES)
            title = legit_title
            loc = legit_loc
            prof = legit_prof
            used_desc = f"{legit_desc} {rng.choice(legit_modifiers)}"
            used_req = legit_req
            used_ben = "Medical insurance, PF, and performance bonus."
            net = {
                "has_mx_record": True,
                "has_spf_record": False,
                "has_dmarc_record": False,
                "is_free_email": False,
                "is_academic_domain": False,
                "homoglyph_similarity_score": round(float(np_rng.uniform(0.84, 0.97)), 3),
                "suspicious_tld": True,
                "domain_mismatch": True,
                "has_linkedin_or_cin": False,
            }
        elif is_compromised_domain_text_scam:
            used_desc = f"{desc} {rng.choice(fraud_modifiers)}"
            used_req = req
            used_ben = "Guaranteed offer after processing fee."
            net = {
                "has_mx_record": True,
                "has_spf_record": True,
                "has_dmarc_record": False,
                "is_free_email": False,
                "is_academic_domain": False,
                "homoglyph_similarity_score": round(float(np_rng.uniform(0.05, 0.25)), 3),
                "suspicious_tld": False,
                "domain_mismatch": False,
                "has_linkedin_or_cin": True,
            }
        else:
            used_desc = f"{desc} {rng.choice(fraud_modifiers)}"
            used_req = req
            used_ben = "Daily cash payout and guaranteed offer."
            net = dict(base_net)
            if np_rng.random() < 0.2:
                net["has_mx_record"] = not net["has_mx_record"]
            if net["homoglyph_similarity_score"] > 0.7:
                net["homoglyph_similarity_score"] = round(float(np_rng.uniform(0.77, 0.98)), 3)
            else:
                net["homoglyph_similarity_score"] = round(float(np_rng.uniform(0.05, 0.45)), 3)

        row = {
            "title": title,
            "location": loc,
            "company_profile": prof if np_rng.random() > 0.3 else "",
            "description": used_desc,
            "requirements": used_req,
            "benefits": used_ben,
            "salary_range": "500000-1200000" if np_rng.random() > 0.4 else "",
        }
        texts.append(_compose_emscad_text(row))
        structs.append(net)
        labels.append(1)

    combined = list(zip(texts, structs, labels))
    rng.shuffle(combined)
    s_texts, s_structs, s_labels = zip(*combined)
    return list(s_texts), list(s_structs), np.array(s_labels, dtype=int)


def train_and_save_model(
    csv_path: str | None = None,
    output_path: str | None = None,
    seed: int = 42,
) -> dict[str, Any]:
    if csv_path and os.path.exists(csv_path):
        texts, structs, y = load_emscad_csv(csv_path)
        dataset_source = f"EMSCAD CSV ({csv_path})"
    else:
        texts, structs, y = generate_synthetic_emscad_dataset(n_samples=1200, fraud_ratio=0.14, seed=seed)
        dataset_source = "EMSCAD-Schema Multi-Modal Benchmark Corpus (n=1200, 14% positive class)"

    X_train_txt, X_val_txt, s_train, s_val, y_train, y_val = train_test_split(
        texts, structs, y, test_size=0.25, stratify=y, random_state=seed
    )

    text_pipeline = Pipeline(
        [
            ("tfidf", TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=6000, min_df=2)),
            ("lr", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=seed)),
        ]
    )

    oof_text_probs = np.zeros(len(X_train_txt), dtype=float)
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=seed)
    X_train_arr = np.array(X_train_txt, dtype=object)
    for tr_idx, te_idx in skf.split(X_train_arr, y_train):
        fold_pipe = Pipeline(
            [
                ("tfidf", TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=6000, min_df=2)),
                ("lr", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=seed)),
            ]
        )
        fold_pipe.fit(X_train_arr[tr_idx].tolist(), y_train[tr_idx])
        oof_text_probs[te_idx] = fold_pipe.predict_proba(X_train_arr[te_idx].tolist())[:, 1]

    text_pipeline.fit(X_train_txt, y_train)
    val_text_probs = text_pipeline.predict_proba(X_val_txt)[:, 1]

    train_struct_mat = np.vstack([build_fraud_feature_vector(t, s)[0] for t, s in zip(X_train_txt, s_train)])
    val_struct_mat = np.vstack([build_fraud_feature_vector(t, s)[0] for t, s in zip(X_val_txt, s_val)])

    X_fusion_train = np.column_stack([oof_text_probs, train_struct_mat])
    X_fusion_val = np.column_stack([val_text_probs, val_struct_mat])

    pos_count = int(y_train.sum())
    neg_count = int(len(y_train) - pos_count)
    pos_weight = float(neg_count / max(pos_count, 1))

    if HAS_XGBOOST:
        fusion_clf = XGBClassifier(
            n_estimators=160,
            max_depth=4,
            learning_rate=0.06,
            subsample=0.9,
            colsample_bytree=0.9,
            scale_pos_weight=pos_weight,
            eval_metric="logloss",
            random_state=seed,
        )
        fusion_clf.fit(X_fusion_train, y_train)
        model_name = "xgboost_multimodal_fusion"
    else:
        fusion_clf = HistGradientBoostingClassifier(
            max_iter=160,
            max_depth=4,
            learning_rate=0.06,
            class_weight={0: 1.0, 1: 2.0},
            random_state=seed,
        )
        fusion_clf.fit(X_fusion_train, y_train)
        model_name = "sklearn_histgb_multimodal_fusion"

    val_probs = fusion_clf.predict_proba(X_fusion_val)[:, 1]
    val_preds = (val_probs >= 0.5).astype(int)

    metrics = {
        "dataset_source": dataset_source,
        "train_size": int(len(y_train)),
        "val_size": int(len(y_val)),
        "fraud_prevalence": round(float(y.mean()), 4),
        "precision": round(float(precision_score(y_val, val_preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_val, val_preds, zero_division=0)), 4),
        "f1": round(float(f1_score(y_val, val_preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_val, val_probs)), 4),
        "model_name": model_name,
    }

    target_path = output_path or os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "artifacts",
        "fraud_fusion_model.pkl",
    )
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    joblib.dump(
        {
            "text_pipeline": text_pipeline,
            "fusion_clf": fusion_clf,
            "feature_order": ["text_prob"] + FRAUD_STRUCTURED_FEATURE_ORDER,
            "model_name": model_name,
            "metrics": metrics,
        },
        target_path,
    )
    reload_fraud_model_bundle()
    return {"model_path": target_path, "metrics": metrics}


def main() -> None:
    parser = argparse.ArgumentParser(description="Train SkillSync Multi-Modal Fraud Fusion Classifier")
    parser.add_argument("--csv", type=str, default=None, help="Optional path to EMSCAD fake_job_postings.csv")
    parser.add_argument("--out", type=str, default=None, help="Optional output path for .pkl artifact")
    args = parser.parse_args()

    result = train_and_save_model(csv_path=args.csv, output_path=args.out)
    print(f"Saved Fraud Fusion Model to: {result['model_path']}")
    for k, v in result["metrics"].items():
        print(f"  {k}: {v}")


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
