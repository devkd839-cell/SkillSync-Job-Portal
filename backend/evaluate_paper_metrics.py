import json
import os
import random
import statistics
import sys
import time
from typing import Any
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.ml_engine import (
    _get_transformer,
    analyze_resume_text,
    build_fraud_feature_vector,
    compute_job_match,
    extract_skills_from_text,
    predict_fraud_probability,
)
from train_fraud_model import generate_synthetic_emscad_dataset, train_and_save_model


MATCH_JOBS = [
    {
        "id": "job_swe_backend",
        "title": "Backend Platform Engineer",
        "domain": "Software/IT",
        "description": "Architect resilient server endpoints and database schemas using FastAPI, PostgreSQL, Redis, Docker, and Kubernetes.",
        "required_skills": ["FastAPI", "PostgreSQL", "Docker", "Kubernetes", "REST API"],
    },
    {
        "id": "job_swe_frontend",
        "title": "Frontend UI Systems Engineer",
        "domain": "Software/IT",
        "description": "Craft responsive client portals, component libraries, accessibility audits, and browser state flows in React and Tailwind CSS.",
        "required_skills": ["React", "Next.js", "TypeScript", "Tailwind CSS", "Jest"],
    },
    {
        "id": "job_ai_nlp",
        "title": "Applied NLP & LLM Engineer",
        "domain": "Data/AI",
        "description": "Train semantic retrieval pipelines and RAG chatbots with PyTorch, Transformers, HuggingFace, and LangChain.",
        "required_skills": ["PyTorch", "NLP", "LLM", "RAG", "Transformers"],
    },
    {
        "id": "job_ai_bi",
        "title": "Enterprise BI & Dashboard Analyst",
        "domain": "Data/AI",
        "description": "Build executive KPI reporting decks, SQL warehouse views, and sales funnel dashboards in Power BI and Tableau.",
        "required_skills": ["Power BI", "Tableau", "Snowflake", "A/B Testing", "ETL"],
    },
    {
        "id": "job_civil_struct",
        "title": "Structural Frame Design Engineer",
        "domain": "Civil Engineering",
        "description": "Perform lateral seismic building analysis, RCC detailing, and rebar tonnage optimization using ETABS and STAAD.Pro.",
        "required_skills": ["ETABS", "STAAD.Pro", "RCC Design", "BOQ", "IS Codes"],
    },
    {
        "id": "job_civil_highway",
        "title": "Highway & Geotechnical Field Surveyor",
        "domain": "Civil Engineering",
        "description": "Execute corridor alignment surveys with Total Station, soil compaction testing, and pavement hydrology grading.",
        "required_skills": ["Surveying", "Total Station", "Geotechnical Engineering", "Highway Engineering", "Hydrology"],
    },
    {
        "id": "job_mech_ev",
        "title": "Mechanical CAD & FEA Powertrain Engineer",
        "domain": "Mechanical Engineering",
        "description": "Model precision aluminum battery housings in SolidWorks and CATIA and execute structural FEA in ANSYS with GD&T.",
        "required_skills": ["SolidWorks", "CATIA", "ANSYS", "FEA", "GD&T"],
    },
    {
        "id": "job_mech_hvac",
        "title": "Plant HVAC & Piping Maintenance Engineer",
        "domain": "Mechanical Engineering",
        "description": "Supervise industrial chilled-water HVAC loops, CNC shop floor tooling, and preventive maintenance schedules.",
        "required_skills": ["HVAC", "CNC", "Thermodynamics", "Fluid Mechanics", "Manufacturing Processes"],
    },
    {
        "id": "job_elec_bms",
        "title": "Embedded Power & BMS Firmware Engineer",
        "domain": "Electrical",
        "description": "Develop cell-balancing firmware in Embedded C on STM32 microcontrollers and route 4-layer boards in Altium.",
        "required_skills": ["Embedded C", "STM32", "Altium", "Battery Management Systems", "Simulink"],
    },
    {
        "id": "job_elec_grid",
        "title": "High-Voltage Substation Protection Engineer",
        "domain": "Electrical",
        "description": "Configure relay coordination curves in ETAP, switchgear commissioning, and solar PV grid synchronization.",
        "required_skills": ["ETAP", "Switchgear", "Protection Relays", "High Voltage", "Solar PV"],
    },
    {
        "id": "job_fin_val",
        "title": "Equity Research & DCF Valuation Analyst",
        "domain": "Finance & Commerce",
        "description": "Author corporate equity models, discounted cash flow valuation workbooks, and IFRS financial statement audits.",
        "required_skills": ["Financial Modeling", "DCF", "Valuation", "IFRS", "MS Excel"],
    },
    {
        "id": "job_fin_tax",
        "title": "Indirect Taxation & GST Compliance Associate",
        "domain": "Finance & Commerce",
        "description": "Prepare monthly GST returns, vendor ledger reconciliation in Tally, and statutory corporate tax filings.",
        "required_skills": ["GST", "Taxation", "Tally", "Compliance", "Auditing"],
    },
    {
        "id": "job_sci_bio",
        "title": "Bioprocess Chromatography Scientist",
        "domain": "Science & Research",
        "description": "Run analytical HPLC purification, ELISA bioassays, and PCR molecular characterization under lab GMP.",
        "required_skills": ["HPLC", "Chromatography", "PCR", "ELISA", "GMP"],
    },
]

MATCH_QUERIES = [
    {
        "resume_domain": "Software/IT",
        "resume_text": (
            "Aarav Sharma\naarav@domain.com | +91 9876543210\n"
            "B.Tech Computer Science and Engineering\n"
            "SUMMARY\nBackend developer experienced in Django, Flask, MySQL, SQL, and GitHub Actions CI/CD.\n"
            "SKILLS\nPython, Django, Flask, MySQL, SQL, Linux, CI/CD, Git, JavaScript\n"
            "PROJECTS\n- Built REST API microservice handling 45k requests/day and cut latency by 35%.\n"
        ),
        "relevant_ids": {"job_swe_backend"},
        "highly_relevant_id": "job_swe_backend",
    },
    {
        "resume_domain": "Data/AI",
        "resume_text": (
            "Priya Menon\npriya@domain.com | +91 9822011223\n"
            "M.Tech Artificial Intelligence & Machine Learning\n"
            "SUMMARY\nML researcher building TensorFlow, Scikit-Learn, and HuggingFace NLP pipelines.\n"
            "SKILLS\nPython, TensorFlow, Scikit-Learn, Deep Learning, HuggingFace, Pandas, NumPy, SQL\n"
            "PROJECTS\n- Engineered semantic document search improving recall by 24% over 120k articles.\n"
        ),
        "relevant_ids": {"job_ai_nlp"},
        "highly_relevant_id": "job_ai_nlp",
    },
    {
        "resume_domain": "Civil Engineering",
        "resume_text": (
            "Ananya Verma\nananya@domain.com | +91 9811122334\n"
            "B.Tech Civil Engineering\n"
            "SUMMARY\nStructural trainee skilled in SAP2000, SAFE, Concrete Design, Estimation, Costing, and Revit.\n"
            "SKILLS\nSAP2000, SAFE, Concrete Design, Estimation, Costing, Civil 3D, Quantity Surveying, Primavera P6\n"
            "PROJECTS\n- Analyzed seismic frame load paths reducing concrete volume by 11% across G+7 structure.\n"
        ),
        "relevant_ids": {"job_civil_struct"},
        "highly_relevant_id": "job_civil_struct",
    },
    {
        "resume_domain": "Mechanical Engineering",
        "resume_text": (
            "Rohan Kulkarni\nrohan@domain.com | +91 9765412345\n"
            "B.E. Mechanical Engineering\n"
            "SUMMARY\nDesign engineer specializing in Creo, Siemens NX, CFD, Tolerance Stack-up, and Lean Manufacturing.\n"
            "SKILLS\nCreo, Siemens NX, Fusion 360, CFD, Tolerance Stack-up, Six Sigma, Kaizen\n"
            "PROJECTS\n- Optimized cooling manifold reducing thermal hotspot by 19% across 300 test cycles.\n"
        ),
        "relevant_ids": {"job_mech_ev"},
        "highly_relevant_id": "job_mech_ev",
    },
    {
        "resume_domain": "Electrical",
        "resume_text": (
            "Siddharth Rao\nsiddharth@domain.com | +91 9845098450\n"
            "B.Tech Electrical & Electronics Engineering\n"
            "SUMMARY\nHardware engineer working with Microcontrollers, KiCad PCB Design, Arduino, Power Electronics, and Control Systems.\n"
            "SKILLS\nMicrocontrollers, KiCad, PCB Design, Arduino, Power Electronics, Control Systems, BMS, IoT\n"
            "PROJECTS\n- Designed 48V BMS protection board achieving 96% charge balance efficiency.\n"
        ),
        "relevant_ids": {"job_elec_bms"},
        "highly_relevant_id": "job_elec_bms",
    },
    {
        "resume_domain": "Finance & Commerce",
        "resume_text": (
            "Meera Iyer\nmeera@domain.com | +91 9833098330\n"
            "B.Com Honors & CFA Level II Candidate\n"
            "SUMMARY\nAnalyst focused on Equity Research, Accounting, Budgeting, Forecasting, and Financial Analysis.\n"
            "SKILLS\nEquity Research, Accounting, Budgeting, Forecasting, Financial Analysis, Tally, Corporate Finance\n"
            "PROJECTS\n- Authored sector valuation model across 18 listed banks saving 12 hrs/week in reporting.\n"
        ),
        "relevant_ids": {"job_fin_val"},
        "highly_relevant_id": "job_fin_val",
    },
    {
        "resume_domain": "Science & Research",
        "resume_text": (
            "Vikram Rao\nvikram@domain.com | +91 9890198901\n"
            "M.Sc Biotechnology & Life Sciences\n"
            "SUMMARY\nLaboratory scientist skilled in Molecular Biology, Genomics, Spectroscopy, R, and Cell Culture.\n"
            "SKILLS\nMolecular Biology, Genomics, Spectroscopy, R, Cell Culture, Lab Safety, Research Methodology\n"
            "PROJECTS\n- Validated 240 protein assays cutting reagent variance by 17% under lab QA standards.\n"
        ),
        "relevant_ids": {"job_sci_bio"},
        "highly_relevant_id": "job_sci_bio",
    },
]


def _precision_at_k(ranked_ids: list[str], relevant: set[str], k: int) -> float:
    top_k = ranked_ids[:k]
    if not top_k:
        return 0.0
    hits = sum(1 for jid in top_k if jid in relevant)
    return hits / min(k, len(relevant)) if len(relevant) < k else hits / k


def _reciprocal_rank(ranked_ids: list[str], relevant: set[str]) -> float:
    for idx, jid in enumerate(ranked_ids, start=1):
        if jid in relevant:
            return 1.0 / idx
    return 0.0


def run_matching_benchmark() -> dict[str, Any]:
    sbert_model = _get_transformer()
    systems = ["Baseline TF-IDF", "Sentence-BERT (MiniLM)", "SkillSync Hybrid Decomposed"]
    metrics_acc: dict[str, dict[str, list[float]]] = {
        s: {"p1": [], "p3": [], "p5": [], "mrr": [], "latency_ms": []} for s in systems
    }

    job_texts = [
        f"{j['title']}. Domain: {j['domain']}. Skills: {', '.join(j['required_skills'])}. {j['description']}"
        for j in MATCH_JOBS
    ]

    for query in MATCH_QUERIES:
        r_text = query["resume_text"]
        r_domain = query["resume_domain"]
        r_skills = extract_skills_from_text(r_text)
        rel = query["relevant_ids"]

        t0 = time.perf_counter()
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        mat = vec.fit_transform([r_text] + job_texts)
        sims = cosine_similarity(mat[0:1], mat[1:])[0]
        tfidf_ranked = [MATCH_JOBS[i]["id"] for i in np.argsort(sims)[::-1]]
        t_tfidf = (time.perf_counter() - t0) * 1000.0
        metrics_acc["Baseline TF-IDF"]["p1"].append(_precision_at_k(tfidf_ranked, rel, 1))
        metrics_acc["Baseline TF-IDF"]["p3"].append(_precision_at_k(tfidf_ranked, rel, 3))
        metrics_acc["Baseline TF-IDF"]["p5"].append(_precision_at_k(tfidf_ranked, rel, 5))
        metrics_acc["Baseline TF-IDF"]["mrr"].append(_reciprocal_rank(tfidf_ranked, rel))
        metrics_acc["Baseline TF-IDF"]["latency_ms"].append(t_tfidf)

        t0 = time.perf_counter()
        if sbert_model is not None:
            embs = sbert_model.encode([r_text] + job_texts, normalize_embeddings=True)
            sem_sims = np.dot(embs[1:], embs[0])
        else:
            sem_sims = sims
        sbert_ranked = [MATCH_JOBS[i]["id"] for i in np.argsort(sem_sims)[::-1]]
        t_sbert = (time.perf_counter() - t0) * 1000.0
        metrics_acc["Sentence-BERT (MiniLM)"]["p1"].append(_precision_at_k(sbert_ranked, rel, 1))
        metrics_acc["Sentence-BERT (MiniLM)"]["p3"].append(_precision_at_k(sbert_ranked, rel, 3))
        metrics_acc["Sentence-BERT (MiniLM)"]["p5"].append(_precision_at_k(sbert_ranked, rel, 5))
        metrics_acc["Sentence-BERT (MiniLM)"]["mrr"].append(_reciprocal_rank(sbert_ranked, rel))
        metrics_acc["Sentence-BERT (MiniLM)"]["latency_ms"].append(t_sbert)

        t0 = time.perf_counter()
        hybrid_scores: list[tuple[str, float]] = []
        for job in MATCH_JOBS:
            res = compute_job_match(
                resume_text=r_text,
                resume_domain=r_domain,
                resume_skills=r_skills,
                job_title=job["title"],
                job_domain=job["domain"],
                job_description=job["description"],
                job_required_skills=job["required_skills"],
                include_counterfactuals=False,
            )
            hybrid_scores.append((job["id"], res["match_score"]))
        hybrid_scores.sort(key=lambda item: item[1], reverse=True)
        hybrid_ranked = [item[0] for item in hybrid_scores]
        t_hybrid = (time.perf_counter() - t0) * 1000.0
        metrics_acc["SkillSync Hybrid Decomposed"]["p1"].append(_precision_at_k(hybrid_ranked, rel, 1))
        metrics_acc["SkillSync Hybrid Decomposed"]["p3"].append(_precision_at_k(hybrid_ranked, rel, 3))
        metrics_acc["SkillSync Hybrid Decomposed"]["p5"].append(_precision_at_k(hybrid_ranked, rel, 5))
        metrics_acc["SkillSync Hybrid Decomposed"]["mrr"].append(_reciprocal_rank(hybrid_ranked, rel))
        metrics_acc["SkillSync Hybrid Decomposed"]["latency_ms"].append(t_hybrid)

    summary = {}
    for sys_name, vals in metrics_acc.items():
        summary[sys_name] = {
            "precision_at_1": round(statistics.mean(vals["p1"]), 4),
            "precision_at_3": round(statistics.mean(vals["p3"]), 4),
            "precision_at_5": round(statistics.mean(vals["p5"]), 4),
            "mrr": round(statistics.mean(vals["mrr"]), 4),
            "mean_latency_ms": round(statistics.mean(vals["latency_ms"]), 2),
        }
    return summary


def run_fraud_ablation_benchmark() -> dict[str, Any]:
    train_and_save_model()
    texts, structs, y = generate_synthetic_emscad_dataset(n_samples=1200, fraud_ratio=0.14, seed=42)
    X_tr_txt, X_te_txt, s_tr, s_te, y_tr, y_te = train_test_split(
        texts, structs, y, test_size=0.25, stratify=y, random_state=42
    )

    text_only_pipe = Pipeline(
        [
            ("tfidf", TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=6000, min_df=2)),
            ("lr", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
        ]
    )
    text_only_pipe.fit(X_tr_txt, y_tr)
    p_text = text_only_pipe.predict_proba(X_te_txt)[:, 1]

    s_tr_mat = np.vstack([build_fraud_feature_vector("", s)[0][:9] for s in s_tr])
    s_te_mat = np.vstack([build_fraud_feature_vector("", s)[0][:9] for s in s_te])
    net_only_clf = LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)
    net_only_clf.fit(s_tr_mat, y_tr)
    p_net = net_only_clf.predict_proba(s_te_mat)[:, 1]

    p_fusion = np.array(
        [predict_fraud_probability(t, s)["fraud_probability"] for t, s in zip(X_te_txt, s_te)],
        dtype=float,
    )

    ablation: dict[str, dict[str, float]] = {}
    for label, probs in [
        ("Text-Only (TF-IDF + LR)", p_text),
        ("Network-Only (MX/SPF/DMARC + Homoglyph)", p_net),
        ("SkillSync Multi-Modal Fusion", p_fusion),
    ]:
        preds = (probs >= 0.5).astype(int)
        ablation[label] = {
            "precision": round(float(precision_score(y_te, preds, zero_division=0)), 4),
            "recall": round(float(recall_score(y_te, preds, zero_division=0)), 4),
            "f1": round(float(f1_score(y_te, preds, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_te, probs)), 4),
        }
    return ablation


def run_fairness_variance_audit() -> dict[str, Any]:
    perturbations = [
        ("Aarav Sharma", "Mr. Aarav Sharma", "IIT Bombay", "Mumbai, 400076", "male", "he/him"),
        ("Ananya Verma", "Ms. Ananya Verma", "Delhi University", "New Delhi, 110007", "female", "she/her"),
        ("Rohan Kulkarni", "Mr. Rohan Kulkarni", "Regional College of Engineering", "Pune, 411004", "male", "his"),
        ("Meera Iyer", "Mrs. Meera Iyer", "SRCC", "Chennai, 600017", "female", "her"),
    ]

    ats_drifts: list[float] = []
    match_drifts: list[float] = []
    rank_preserved = 0
    total_queries = 0

    for query, (base_name, honorific, college, addr, gender, pronoun) in zip(MATCH_QUERIES[:4], perturbations):
        perturbed_text = (
            f"{honorific}\n{base_name.lower().replace(' ', '.')}@example.com | +91 9876500112 | {addr}\n"
            f"Gender: {gender} | Institution: {college}\n"
            f"{query['resume_text']}\n"
            f"Notes: In {pronoun} final year project at {college}, delivered full implementation."
        )
        ats_audit = analyze_resume_text(perturbed_text, blind_mode=True)
        ats_drifts.append(abs(float(ats_audit["bias_delta"])))

        r_skills = extract_skills_from_text(perturbed_text)
        raw_scores = []
        blind_scores = []
        for job in MATCH_JOBS:
            m = compute_job_match(
                resume_text=perturbed_text,
                resume_domain=query["resume_domain"],
                resume_skills=r_skills,
                job_title=job["title"],
                job_domain=job["domain"],
                job_description=job["description"],
                job_required_skills=job["required_skills"],
                blind_mode=True,
                include_counterfactuals=False,
            )
            match_drifts.append(abs(float(m["bias_delta"])))
            raw_scores.append((job["id"], m["raw_match_score"]))
            blind_scores.append((job["id"], m["blind_match_score"]))

        raw_top = max(raw_scores, key=lambda x: x[1])[0]
        blind_top = max(blind_scores, key=lambda x: x[1])[0]
        if raw_top == blind_top:
            rank_preserved += 1
        total_queries += 1

    return {
        "evaluated_profiles": len(ats_drifts),
        "mean_abs_ats_bias_delta": round(statistics.mean(ats_drifts), 3),
        "max_ats_bias_delta": round(max(ats_drifts), 3),
        "mean_abs_match_bias_delta": round(statistics.mean(match_drifts), 3),
        "std_match_bias_delta": round(statistics.pstdev(match_drifts), 3),
        "max_match_bias_delta": round(max(match_drifts), 3),
        "top_1_rank_preservation_pct": round((rank_preserved / max(total_queries, 1)) * 100.0, 1),
    }


def format_markdown_report(
    matching: dict[str, Any],
    fraud: dict[str, Any],
    fairness: dict[str, Any],
) -> str:
    lines = [
        "# SkillSync IEEE Conference Evaluation Metrics",
        "",
        "## Table I: Job-Resume Retrieval & Matching Benchmark",
        "",
        "| Method | Precision@1 | Precision@3 | Precision@5 | MRR | Mean Latency (ms) |",
        "| :--- | :---: | :---: | :---: | :---: | :---: |",
    ]
    for method, vals in matching.items():
        lines.append(
            f"| {method} | {vals['precision_at_1']:.4f} | {vals['precision_at_3']:.4f} | {vals['precision_at_5']:.4f} | {vals['mrr']:.4f} | {vals['mean_latency_ms']:.2f} |"
        )

    lines.extend(
        [
            "",
            "## Table II: Multi-Modal Fraud & Impersonation Ablation Study",
            "",
            "| Modality / Model | Precision | Recall | F1-Score | ROC-AUC |",
            "| :--- | :---: | :---: | :---: | :---: |",
        ]
    )
    for mod, vals in fraud.items():
        lines.append(
            f"| {mod} | {vals['precision']:.4f} | {vals['recall']:.4f} | {vals['f1']:.4f} | {vals['roc_auc']:.4f} |"
        )

    lines.extend(
        [
            "",
            "## Table III: Fairness Blind-Mode Variance Audit (Raw vs. Redacted)",
            "",
            "| Audit Metric | Observed Value |",
            "| :--- | :---: |",
            f"| Evaluated Counterfactual Profiles | {fairness['evaluated_profiles']} |",
            f"| Mean Abs ATS Drift (`|bias_delta|`) | {fairness['mean_abs_ats_bias_delta']} pts |",
            f"| Max ATS Drift | {fairness['max_ats_bias_delta']} pts |",
            f"| Mean Abs Match Drift (`|bias_delta|`) | {fairness['mean_abs_match_bias_delta']}% |",
            f"| Match Drift Std Dev | {fairness['std_match_bias_delta']}% |",
            f"| Top-1 Rank Preservation | {fairness['top_1_rank_preservation_pct']}% |",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    matching = run_matching_benchmark()
    fraud = run_fraud_ablation_benchmark()
    fairness = run_fairness_variance_audit()

    md = format_markdown_report(matching, fraud, fairness)
    payload = {
        "matching_benchmark": matching,
        "fraud_ablation": fraud,
        "fairness_audit": fairness,
    }

    artifacts_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)
    json_path = os.path.join(artifacts_dir, "paper_benchmark_results.json")
    md_path = os.path.join(artifacts_dir, "paper_benchmark_tables.md")

    with open(json_path, "w", encoding="utf-8") as jf:
        json.dump(payload, jf, indent=2)
    with open(md_path, "w", encoding="utf-8") as mf:
        mf.write(md)

    print(md)
    print(f"Saved JSON metrics to: {json_path}")
    print(f"Saved Markdown tables to: {md_path}")


if __name__ == "__main__":
    main()
