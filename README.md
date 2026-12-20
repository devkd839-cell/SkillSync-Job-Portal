# SkillSync — AI & ML-Powered Job, Internship & Hackathon Portal

SkillSync is a production-ready, full-stack career and campus hiring platform powered by **FastAPI**, **SQLAlchemy**, **PyMuPDF / pdfplumber / python-docx**, **scikit-learn (TF-IDF)**, **sentence-transformers (`all-MiniLM-L6-v2`)**, **dnspython**, and **React (Vite + Tailwind CSS)**.

## Project Architecture

```text
Job_Portal/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── admin_router.py
│   │   │   ├── applications_router.py
│   │   │   ├── auth_router.py
│   │   │   ├── contact_router.py
│   │   │   ├── coordinator_router.py
│   │   │   ├── jobs_router.py
│   │   │   ├── notifications_router.py
│   │   │   └── resumes_router.py
│   │   ├── auth.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── ml_engine.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── seed.py
│   │   ├── utils.py
│   │   └── verification.py
│   ├── .env.example
│   ├── evaluate_paper_metrics.py
│   ├── requirements.txt
│   ├── seed_db.py
│   └── train_fraud_model.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ApplicationTracker.jsx
│   │   │   ├── AuthView.jsx
│   │   │   ├── CompanyLogo.jsx
│   │   │   ├── CoordinatorMascot.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── HrPortal.jsx
│   │   │   ├── JobCard.jsx
│   │   │   ├── JobDetailDrawer.jsx
│   │   │   ├── NotificationCenter.jsx
│   │   │   ├── PlacementCoordinatorBot.jsx
│   │   │   ├── ResumeStudio.jsx
│   │   │   ├── SiteFooter.jsx
│   │   │   ├── SuperAdminPortal.jsx
│   │   │   ├── TiltCard3D.jsx
│   │   │   └── TrustBreakdownPanel.jsx
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── CREDENTIALS.md
└── README.md
```

## Core Features

- **Warm Editorial Job Portal Experience:** Simple, inviting Linen & Forest theme (`#FAF9F6` canvas, `#FFFFFF` cards, `#0F5C4D` forest emerald, `#C2593B` terracotta highlight) paired with `Fraunces` display typography, `Plus Jakarta Sans` UI copy, `Caveat` handwritten touches, organic spring micro-interactions, and `prefers-reduced-motion` support.
- **Full-Screen Placement Coordinator Chat:** Interactive coordinator assistant (`PlacementCoordinatorBot` + `/api/coordinator`) with a **Full-Screen toggle** (dedicated desktop sidebar with profile snapshot, quick prompts, and alerts switch; `Esc` to exit), time-aware greetings, typing indicator, message timestamps, recruiter verification cards, and proactive shortlist alerts.
- **Smartphone-First Responsive Design:** Native-feeling mobile bottom navigation bar (`Jobs`, `Resume`, `Applied`, `Saved`, `Chat`), collapsible mobile filter bar, full-viewport `100dvh` chat & job detail drawers, safe-area inset support, and `16px` mobile form inputs to prevent iOS auto-zoom.
- **Explainable Decomposed Matcher & Interactive What-If Skill Simulator:** Replaces opaque single-score matching with a configurable weighted blend of **Semantic (`all-MiniLM-L6-v2`)**, **Lexical (`TF-IDF` + weighted core/preferred skills)**, and **Domain Skill-Graph Ontology** partial credit across Tech, AI, Civil, Mechanical, Electrical, Finance, Research, and Design. Includes keyword/ontology attributions, exact counterfactual uplifts (`+X% if you add Docker`), a live interactive **What-If Trajectory Simulator**, and 1-click **Apply to Fix Resume**.
- **Fairness Bias-Blind Evaluation Mode (`blind_mode`):** Optional `blind_mode=true` auditing strips candidate name, email, phone, gender indicators, address, and college/institution names before ATS & job match scoring, returning `bias_delta` and redacted field counts for fairness verification.
- **AI Mock Interview & 7-Day Prep Roadmap:** `GET /api/jobs/{job_id}/interview-prep` generates role-tailored technical/viva questions targeting matched skills and missing gaps alongside a prioritized 7-day learning sprint.
- **Multi-Modal Job Fraud & Impersonation Guard (`TrustBreakdownPanel`):** Combines extended `dnspython` network telemetry (`MX`, `SPF`, `DMARC`, free-email, `.edu/.ac.in`, Levenshtein homoglyph brand similarity) with a trained multi-modal `HistGradientBoosting` / `XGBoost` + `TF-IDF` Fusion Classifier (`train_fraud_model.py`, supporting the EMSCAD dataset schema) and calibrated fallback. Includes an **HR Pre-Flight AI Trust & Candidate Reach Preview** (`POST /api/jobs/preflight`) before publishing.
- **Personal Placement Coordinator Bot:** Interactive astronaut coordinator assistant (`PlacementCoordinatorBot` + `/api/coordinator`) delivering proactive match alerts and letting candidates ask questions about recruiters, AI trust scores, domain fit, application deadlines, and resume readiness.
- **31 Pre-Seeded Listings Across All Fields:** Tech/AI, Civil, Mechanical, Electrical, Core Operations, Finance & Commerce, Management & Non-Tech, Science & Research, Arts & Design, Company Internships, and Verified College Hackathons (`Google`, `Microsoft`, `Razorpay`, `L&T`, `Tata Motors`, `NVIDIA`, `Deloitte`, `Goldman Sachs`, `IIT Bombay`, `IIT Madras`, `TIFR`, `SRCC DU`, etc.).
- **Strict Forensic ATS Resume Checker & Interactive Fix Editor:** Parses PDF/DOCX resumes, enforces header identity/contact/length/action-verb/metric rules, surfaces counterfactual ATS uplifts, and provides a side-by-side **Fix Resume** editor that regenerates the PDF and recalculates the ATS score in real time.
- **Offline-to-Login AI Resume Scanning & Shortlist Alerts:** When HR or a College posts a role, AI scans all stored student/employee resumes and queues notifications for matching candidates—delivered on their next login even if offline. Candidates are also notified when HR shortlists them.
- **Sole Super Admin Governance Console:** Dedicated owner console to oversee and remove any user, recruiter, listing, application, or inquiry.

## IEEE Research Benchmarks & Model Training

```powershell
cd backend
.\.venv\Scripts\python.exe train_fraud_model.py
.\.venv\Scripts\python.exe evaluate_paper_metrics.py
```

- `train_fraud_model.py` supports `--csv path\to\fake_job_postings.csv` (EMSCAD schema) and serializes `backend/artifacts/fraud_fusion_model.pkl`.
- `evaluate_paper_metrics.py` outputs Retrieval (`Precision@K`, `MRR`, latency), Fraud Ablation (`Text-Only` vs `Network-Only` vs `Multi-Modal Fusion`), and Fairness Blind-Mode variance tables to `backend/artifacts/paper_benchmark_results.json` and `paper_benchmark_tables.md`.

## Running Locally

### 1. Backend (FastAPI + ML Engine)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python seed_db.py
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite + Tailwind)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. See `CREDENTIALS.md` for seeded accounts across all roles.

## Deployment (Render + Vercel)

- **Backend (Render):** Use the included [`render.yaml`](render.yaml) Blueprint (root directory `backend`, Python pinned via `backend/runtime.txt`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/api/health`). Set `DATABASE_URL` (PostgreSQL recommended for production), `JWT_SECRET`, and `CORS_ORIGINS` (your Vercel URL, no trailing slash required). Note: `ENABLE_TRANSFORMER_MODEL=false` is set on Render's free tier to stay within 512 MB RAM using the fast TF-IDF + Ontology matcher.
- **Frontend (Vercel):** Root directory `frontend`, Vite build `npm run build` (`dist`), configured with SPA rewrites, security headers, and asset caching in `frontend/vercel.json`. Set `VITE_API_URL` to your Render backend URL.
