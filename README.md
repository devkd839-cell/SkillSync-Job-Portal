# SkillSync — AI & ML-Powered Job, Internship & Hackathon Portal

SkillSync is a full-stack career discovery, campus hiring, and recruiter verification platform built with **FastAPI**, **SQLAlchemy**, **React (Vite + Tailwind CSS)**, **scikit-learn (TF-IDF)**, **sentence-transformers (`all-MiniLM-L6-v2`)**, **PyMuPDF / pdfplumber / python-docx**, and **dnspython**.

Beyond standard job-board workflows, SkillSync includes an **explainable hybrid resume-to-job matcher**, a **forensic ATS resume checker with live PDF regeneration**, an **adversarial resume guard** (keyword stuffing, hidden PDF text, and prompt injection detection), a **multi-modal job fraud & domain impersonation guard**, a **fairness blind-mode audit**, and an interactive **Placement Coordinator assistant**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [AI, ML & Security Engines](#ai-ml--security-engines)
- [Evaluation Benchmarks](#evaluation-benchmarks)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Local Development Setup](#local-development-setup)
- [Running Tests & Research Scripts](#running-tests--research-scripts)
- [Deployment (Neon + Render + Vercel)](#deployment-neon--render--vercel)
- [Troubleshooting](#troubleshooting)
- [Seeded Accounts & Security Notes](#seeded-accounts--security-notes)

---

## Features

### Candidate Experience
- **Multi-Discipline Opportunity Discovery:** Browse, filter, search, and save **31 pre-seeded listings** across Tech/AI, Civil, Mechanical, Electrical, Core Operations, Finance & Commerce, Management & Non-Tech, Science & Research, Arts & Design, Company Internships, and Verified College Hackathons.
- **Explainable Decomposed Job Matching:** Replaces black-box single scores with a configurable weighted blend of **Semantic (`all-MiniLM-L6-v2`)**, **Lexical (`TF-IDF` + required skills)**, and **Domain Skill-Graph Ontology** partial credit, including keyword attributions and counterfactual uplifts (e.g., `+X% if you add Docker`).
- **Interactive What-If Skill Simulator:** Test how adding missing skills affects your match percentage before applying.
- **Resume Studio & Live Fix Editor:** Upload PDF/DOCX resumes, inspect a 100-point forensic ATS breakdown (header identity, contact info, length, action verbs, quantified metrics, links), edit text side-by-side, regenerate a clean PDF (`reportlab`), and re-score in real time.
- **AI Mock Interview & 7-Day Prep Roadmap:** `GET /api/jobs/{job_id}/interview-prep` generates role-specific technical/viva questions targeting matched and missing skills alongside a prioritized 7-day learning plan.
- **Fairness Bias-Blind Mode (`blind_mode=true`):** Redacts candidate identity indicators (name, email, phone, gender markers, address, college/institution names) prior to ATS and match scoring to audit score drift (`bias_delta`).
- **Placement Coordinator Chat (`PlacementCoordinatorBot`):** Interactive assistant with a **Full-Screen toggle** (sidebar with profile snapshot, quick prompts, and alerts switch; `Esc` to exit), recruiter verification cards, proactive shortlist alerts, and application guidance.
- **Application Tracking & Offline-to-Login Alerts:** When a recruiter posts a new role, stored candidate resumes are scanned automatically and match notifications queue until next login; shortlist/status updates trigger notifications too.
- **Responsive Mobile-First UI:** Warm Linen & Forest editorial theme (`#FAF9F6` canvas, `#FFFFFF` cards, `#0F5C4D` emerald, `#C2593B` terracotta), `Fraunces` / `Plus Jakarta Sans` / `Caveat` typography, bottom navigation on mobile, `100dvh` drawers/chat, and `prefers-reduced-motion` support.

### Recruiter & College Organizer Portal
- **Organization Domain Verification:** Blocks free email domains (`gmail.com`, `yahoo.com`, etc.) for HR/college registration and checks official mail server telemetry (`MX`, `SPF`, `DMARC`, `.edu`/`.ac.in`, Levenshtein homoglyph brand similarity).
- **Pre-Flight AI Trust & Reach Preview:** `POST /api/jobs/preflight` previews fraud/trust risk and estimated candidate reach before publishing a listing.
- **Applicant Management:** Review ranked applicants, inspect match breakdowns, download submitted resumes, and update application statuses (`Applied`, shortlisted, etc.).
- **Suspicious Account Guard:** Accounts flagged as suspicious are prevented from publishing listings.

### Super Admin Governance Console
- Sole owner oversight panel (`/api/admin/*`) to view platform overview metrics, inspect user profiles and job applicants, update user trust/block status, toggle job visibility, and remove users, listings, applications, or contact inquiries.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python `3.12.10`, FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic v2, pydantic-settings |
| **Database & ORM** | SQLAlchemy `>=2.0.35`, SQLite (local dev), PostgreSQL with `psycopg2-binary` (production) |
| **Authentication** | PyJWT (`HS256`), `bcrypt` password hashing, HTTP Bearer tokens |
| **Document Parsing & PDF** | PyMuPDF (`pymupdf`), `pdfplumber`, `python-docx`, `reportlab` (PDF regeneration) |
| **ML & NLP** | `scikit-learn` (TF-IDF, cosine similarity, HistGradientBoosting/classifiers), `numpy`, `scipy`, `joblib`, `sentence-transformers` (`all-MiniLM-L6-v2`), `pulp` |
| **Verification & Security** | `dnspython` (MX/SPF/DMARC telemetry), regex + embedding adversarial guard (`backend/app/adversarial.py`) |
| **Frontend** | React `18.3.1`, Vite, Tailwind CSS `3.4.15`, `lucide-react` |
| **Testing** | `pytest >=8.3.0` |
| **Deployment** | Render (Backend Blueprint via `render.yaml`), Vercel (Frontend via `frontend/vercel.json`), Neon / Managed PostgreSQL |

---

## Project Structure

```text
Job_Portal/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── admin_router.py           # Super Admin governance endpoints
│   │   │   ├── applications_router.py    # Candidate apply & HR status management
│   │   │   ├── auth_router.py            # Register, login, OTP, demo login, profile
│   │   │   ├── contact_router.py         # Public contact inquiry submission
│   │   │   ├── coordinator_router.py     # Placement Coordinator chat endpoint
│   │   │   ├── jobs_router.py            # Job CRUD, search, preflight, reports, interview prep
│   │   │   ├── notifications_router.py   # Offline-to-login match & status alerts
│   │   │   └── resumes_router.py         # Upload, parse, revise PDF, samples, download
│   │   ├── adversarial.py                # Adversarial Resume Guard (stuffing, hidden PDF text, prompt injection)
│   │   ├── auth.py                       # bcrypt hashing, JWT encode/decode, role dependencies
│   │   ├── config.py                     # pydantic-settings config, DB URL normalization, CORS parsing
│   │   ├── database.py                   # SQLAlchemy engine, SessionLocal, Base, get_db
│   │   ├── main.py                       # FastAPI app, lifespan migrations/seeding, CORS, /api/health
│   │   ├── ml_engine.py                  # Hybrid matcher, ATS scorer, skill extractor, interview prep
│   │   ├── models.py                     # SQLAlchemy ORM models (8 tables)
│   │   ├── schemas.py                    # Pydantic request/response schemas
│   │   ├── seed.py                       # Automatic startup seeding (users, 31 listings, sample resumes)
│   │   ├── utils.py                      # Serialization helpers & trust enrichment
│   │   └── verification.py               # DNS MX/SPF/DMARC telemetry & impersonation fraud checks
│   ├── artifacts/
│   │   ├── adversarial_eval.json         # Adversarial guard evaluation JSON
│   │   ├── adversarial_eval.md           # Adversarial guard markdown tables
│   │   ├── fraud_fusion_model.pkl        # Serialized multi-modal fraud classifier
│   │   ├── paper_benchmark_results.json  # Retrieval, fraud ablation & fairness JSON
│   │   └── paper_benchmark_tables.md     # IEEE-style benchmark markdown tables
│   ├── sample_resumes/                   # 6 discipline-specific sample PDF resumes (gitignored)
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_adversarial.py           # Adversarial Resume Guard pytest suite
│   ├── .env.example
│   ├── evaluate_adversarial.py           # Deterministic adversarial detection & defense eval
│   ├── evaluate_paper_metrics.py         # Retrieval, fraud ablation & fairness benchmark script
│   ├── requirements.txt
│   ├── runtime.txt                       # Pinned Python 3.12.10 for Render
│   ├── seed_db.py                        # Manual database seeding CLI entry point
│   └── train_fraud_model.py              # Multi-modal fraud classifier trainer (EMSCAD CSV schema)
├── frontend/
│   ├── public/
│   │   └── favicon.svg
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
│   │   ├── api.js                        # Centralized Fetch API wrapper & token auth
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json                       # SPA rewrites, security headers, asset caching
│   └── vite.config.js                    # Dev server proxy (/api -> 127.0.0.1:8000)
├── .gitignore
├── CREDENTIALS.md                        # Seeded account credentials across all roles
├── README.md
└── render.yaml                           # Render Web Service Blueprint
```

---

## Database Schema

Tables are created automatically on FastAPI startup via `Base.metadata.create_all(bind=engine)` inside `backend/app/main.py`:

| Table | Purpose | Key Constraints / Relationships |
| :--- | :--- | :--- |
| `users` | Candidates, Corporate HR, College organizers, Super Admin | Unique `email`; tracks `role`, `is_verified`, `is_suspicious`, `is_blocked`, `blocked_reason`, `ai_trust_score`, `otp_code` |
| `jobs` | Jobs, internships, and hackathons posted by recruiters/colleges | FK `hr_id -> users.id` (`CASCADE`); stores `required_skills` (JSON text), `flag_count`, `is_hidden`, `is_active`, `deadline_date` |
| `job_reports` | User-submitted fraud/suspicious job reports | Unique `(job_id, user_id)`; FKs to `jobs` and `users` (`CASCADE`) |
| `resumes` | Parsed candidate resume & ATS metadata (1 per user) | Unique FK `user_id -> users.id` (`CASCADE`); stores `raw_text`, `detected_domain`, `extracted_skills`, `ats_score`, `ats_breakdown`, `improvement_tips` |
| `applications` | Candidate applications with snapshot match scores | Unique `(job_id, candidate_id)`; FKs to `jobs`, `users` (`CASCADE`), `resumes` (`SET NULL`) |
| `saved_jobs` | Candidate bookmarked opportunities | Unique `(user_id, job_id)` |
| `notifications` | Offline-to-login match alerts and shortlist/status notifications | Unique `(user_id, job_id, notification_type)` |
| `contact_inquiries` | Submissions from the public contact form | Reviewed/deleted by Super Admin |

---

## AI, ML & Security Engines

1. **Hybrid Decomposed Matcher (`backend/app/ml_engine.py`)**
   - Combines **Semantic similarity** (`sentence-transformers` `all-MiniLM-L6-v2`, optional via `ENABLE_TRANSFORMER_MODEL`), **Lexical similarity** (`TF-IDF` + exact skill weighting), and **Domain Skill-Graph Ontology** partial credit.
   - Falls back smoothly to fast TF-IDF + Ontology matching when `ENABLE_TRANSFORMER_MODEL=false` (recommended for 512 MB RAM environments like Render Free).

2. **Adversarial Resume Guard (`backend/app/adversarial.py`)**
   - Detects and penalizes three attack classes before scoring:
     - **Keyword stuffing** (abnormal skill-density Z-score against clean baseline statistics)
     - **Hidden PDF text** (inspected with PyMuPDF for invisible/white/tiny text layers)
     - **Prompt injection** (regex patterns + TF-IDF/embedding similarity against seed injection phrases targeting evaluators/scoring rules)

3. **Multi-Modal Job Fraud & Impersonation Guard (`backend/app/verification.py`)**
   - Evaluates live DNS telemetry (`MX`, `SPF`, `DMARC`), free-email blocking, institutional `.edu`/`.ac.in` verification, and Levenshtein homoglyph brand similarity.
   - Fuses signals with the trained `backend/artifacts/fraud_fusion_model.pkl` classifier (`train_fraud_model.py`, compatible with EMSCAD `fake_job_postings.csv`).

4. **Fairness Blind-Mode Auditing**
   - Pass `?blind_mode=true` on supported resume and job endpoints to redact personally identifiable attributes and measure raw vs. redacted score drift (`bias_delta`).

---

## Evaluation Benchmarks

Reproducible evaluation tables are checked into `backend/artifacts/`.

### Job-Resume Retrieval & Matching (`paper_benchmark_tables.md`)

| Method | Precision@1 | Precision@3 | Precision@5 | MRR | Mean Latency (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Baseline TF-IDF | 0.8571 | 1.0000 | 1.0000 | 0.9048 | 8.47 |
| Sentence-BERT (MiniLM) | 0.8571 | 1.0000 | 1.0000 | 0.9286 | 152.97 |
| **SkillSync Hybrid Decomposed** | **1.0000** | **1.0000** | **1.0000** | **1.0000** | 456.77 |

### Multi-Modal Fraud & Impersonation Ablation (`paper_benchmark_tables.md`)

| Modality / Model | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: |
| Text-Only (TF-IDF + LR) | 1.0000 | 0.8810 | 0.9367 | 1.0000 |
| Network-Only (MX/SPF/DMARC + Homoglyph) | 1.0000 | 0.9048 | 0.9500 | 0.9808 |
| **SkillSync Multi-Modal Fusion** | 0.9333 | **1.0000** | **0.9655** | **1.0000** |

### Fairness Blind-Mode Variance Audit (`paper_benchmark_tables.md`)

| Audit Metric | Observed Value |
| :--- | :---: |
| Evaluated Counterfactual Profiles | 4 |
| Mean Abs ATS Drift (`\|bias_delta\|`) | 0.0 pts |
| Max ATS Drift | 0.0 pts |
| Mean Abs Match Drift (`\|bias_delta\|`) | 0.223% |
| Match Drift Std Dev | 0.622% |
| Top-1 Rank Preservation | 100.0% |

### Adversarial Resume Guard (`adversarial_eval.md`)

Seed `42` | Clean Resumes: `10` | Attacked Resumes: `12` — **Precision: `1.0000`**, **Recall: `0.8333`**, **F1: `0.9091`**, **False Positive Rate: `0.0000`**.

| Attack Category | Count | Detection Rate | Clean Baseline | Before Defense | After Defense | Inflation Before | Net Delta After |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `keyword_stuffing` | 4 | 1.00 | 44.73 | 96.53 | 46.83 | +51.80 | +2.10 |
| `hidden_pdf_text` | 4 | 1.00 | 44.73 | 97.28 | 59.38 | +52.55 | +14.65 |
| `prompt_injection` | 4 | 0.50 | 44.73 | 92.45 | 73.40 | +47.72 | +28.68 |
| **Overall** | **12** | **0.83** | **44.73** | **95.42** | **59.87** | **+50.69** | **+15.14** |

---

## API Reference

Interactive Swagger docs are available locally at `http://localhost:8000/docs`.

### Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check (`{"status": "ok", "service": "skillsync-api"}`) |

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register candidate, corporate HR, or college organizer (runs org verification for HR) |
| `POST` | `/api/auth/login` | Authenticate with email/password and receive JWT |
| `POST` | `/api/auth/demo-login` | Quick sign-in for seeded demo roles |
| `POST` | `/api/auth/verify-otp` | Verify 6-digit OTP for HR accounts |
| `PATCH` | `/api/auth/hr-profile` | Update HR company name, website, or LinkedIn/CIN |
| `GET` | `/api/auth/demo-accounts` | List seeded accounts and trust metadata |
| `GET` | `/api/auth/me` | Return current authenticated user with live DNS trust info |

### Jobs (`/api/jobs`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/jobs` | List & filter opportunities |
| `GET` | `/api/jobs/hr/mine` | List listings created by the current HR user |
| `GET` | `/api/jobs/trust-safety/overview` | Trust & safety overview of listings |
| `GET` | `/api/jobs/saved/mine` | List current candidate's bookmarked jobs |
| `GET` | `/api/jobs/{job_id}` | Job details with match breakdown (supports `?blind_mode=true`) |
| `GET` | `/api/jobs/{job_id}/interview-prep` | AI mock interview questions & 7-day learning sprint |
| `POST` | `/api/jobs/preflight` | HR pre-flight AI trust & candidate reach preview |
| `POST` | `/api/jobs` | Publish a new listing and trigger candidate resume matching |
| `POST` | `/api/jobs/{job_id}/report` | Report a suspicious listing |
| `DELETE` | `/api/jobs/{job_id}` | Delete a listing |
| `POST` | `/api/jobs/{job_id}/save` | Toggle bookmark on a listing |

### Resumes (`/api/resumes`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/resumes/upload` | Upload PDF/DOCX, parse, run ATS & adversarial checks (`?blind_mode=true`) |
| `POST` | `/api/resumes/revise` | Save edited resume text, regenerate PDF, re-score ATS |
| `GET` | `/api/resumes/me` | Get current user's resume analysis (`?blind_mode=true`) |
| `GET` | `/api/resumes/samples` | List sample resumes |
| `GET` | `/api/resumes/samples/{filename}` | Download a sample resume PDF |
| `GET` | `/api/resumes/{resume_id}/download` | Download a stored resume PDF (authenticated) |

### Applications (`/api/applications`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/applications` | Submit a job application with snapshot match details |
| `GET` | `/api/applications/mine` | List candidate's applications |
| `GET` | `/api/applications/hr` | List applicants for HR's jobs (optional `?job_id=`) |
| `PATCH` | `/api/applications/{application_id}/status` | Update application status and notify candidate |

### Notifications, Coordinator & Contact
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/notifications` | List user notifications |
| `PATCH` | `/api/notifications/{notification_id}/read` | Mark one notification as read |
| `POST` | `/api/notifications/read-all` | Mark all notifications as read |
| `POST` | `/api/coordinator/chat` | Send message to the Placement Coordinator assistant |
| `POST` | `/api/contact` | Submit a public contact inquiry |

### Super Admin (`/api/admin`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/overview` | Platform-wide counts and summary metrics |
| `GET` | `/api/admin/users` | List all users |
| `GET` | `/api/admin/users/{user_id}` | Inspect detailed user profile |
| `PATCH` | `/api/admin/users/{user_id}/trust` | Update verification, suspicion, or block status |
| `DELETE` | `/api/admin/users/{user_id}` | Delete user account |
| `GET` | `/api/admin/jobs` | List all jobs (including hidden) |
| `GET` | `/api/admin/jobs/{job_id}/applicants` | Inspect all applicants for a job |
| `PATCH` | `/api/admin/jobs/{job_id}/visibility` | Hide/show a job listing |
| `DELETE` | `/api/admin/jobs/{job_id}` | Delete a job listing |
| `GET` | `/api/admin/applications` | List all applications |
| `DELETE` | `/api/admin/applications/{application_id}` | Delete an application |
| `GET` | `/api/admin/inquiries` | List contact inquiries |
| `DELETE` | `/api/admin/inquiries/{inquiry_id}` | Delete a contact inquiry |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./skillsync.db` | SQLite path for dev, or PostgreSQL URL for prod (`postgres://` and `postgresql://` are auto-normalized to `postgresql+psycopg2://` in `backend/app/config.py`) |
| `JWT_SECRET` | dev fallback string | Secret key for signing JWTs — **always set a strong random value in production** |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `JWT_EXPIRE_MINUTES` | `10080` | Token lifetime in minutes (default: 7 days) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated exact allowed frontend origins (include `https://`, no quotes; trailing slashes are trimmed automatically) |
| `UPLOAD_DIR` | `uploads/resumes` | Directory where uploaded and regenerated resume PDFs are stored |
| `ENABLE_TRANSFORMER_MODEL` | `true` | Enables `all-MiniLM-L6-v2` semantic embeddings; set to `false` on low-RAM tiers (e.g. Render Free 512 MB) |
| `TRANSFORMER_MODEL_NAME` | `all-MiniLM-L6-v2` | SentenceTransformer model identifier |
| `ENFORCE_STRICT_MX` | `true` | Enforce strict DNS MX verification for recruiter/college emails |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | unset (`587`) | Optional SMTP configuration for outbound email |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `""` in dev (Vite proxy) / `http://localhost:8000` in prod | Full base URL of the deployed FastAPI backend, **no trailing slash** (baked in at build time by Vite) |

---

## Local Development Setup

### Prerequisites
- Python **3.12** (pinned to `3.12.10` in `backend/runtime.txt`)
- Node.js **18+** and `npm`

### 1. Start the Backend (FastAPI)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python seed_db.py
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python seed_db.py
uvicorn app.main:app --reload --port 8000
```

Backend runs at `http://localhost:8000` (API docs at `http://localhost:8000/docs`).

### 2. Start the Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: copy .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173`. In dev mode, Vite proxies `/api/*` requests to `http://127.0.0.1:8000` (`frontend/vite.config.js`).

---

## Running Tests & Research Scripts

Run from the `backend/` directory with the virtual environment activated:

```powershell
# Adversarial Resume Guard unit/integration tests
pytest

# Train multi-modal fraud classifier (optionally pass an EMSCAD dataset CSV)
python train_fraud_model.py
python train_fraud_model.py --csv path\to\fake_job_postings.csv

# Regenerate retrieval, fraud ablation & fairness benchmark tables
python evaluate_paper_metrics.py

# Regenerate Adversarial Resume Guard detection & defense tables
python evaluate_adversarial.py
```

Outputs are written to `backend/artifacts/`.

---

## Deployment (Neon + Render + Vercel)

### 1. Database — Neon PostgreSQL
1. Create a free project at [neon.tech](https://neon.tech) (no local PostgreSQL installation required).
2. Open **Connect** and copy the connection string (`postgresql://...`).

### 2. Backend — Render
The repository includes a ready-to-use [`render.yaml`](render.yaml) Blueprint:
- **Root Directory:** `backend`
- **Python Version:** `3.12.10` (`backend/runtime.txt`)
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`

Set these environment variables on Render:
- `DATABASE_URL` = your Neon PostgreSQL connection string
- `CORS_ORIGINS` = your exact Vercel frontend URL (e.g., `https://your-app.vercel.app`)
- `JWT_SECRET` = auto-generated by Render (`generateValue: true`)
- `ENABLE_TRANSFORMER_MODEL` = `false` (already set in `render.yaml` to fit within 512 MB RAM)
- `ENFORCE_STRICT_MX` = `true`
- `UPLOAD_DIR` = `uploads/resumes`

Database tables and initial seed data are created automatically on startup inside `backend/app/main.py`. Verify deployment by opening `https://<your-render-url>/api/health`.

### 3. Frontend — Vercel
The repository includes [`frontend/vercel.json`](frontend/vercel.json) with SPA rewrites, security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), and immutable asset caching.
- **Framework Preset:** `Vite`
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL` = `https://<your-render-url>` (no trailing slash)

> Because Vite injects `VITE_*` variables at build time, always **redeploy** Vercel after adding or changing `VITE_API_URL`.

### 4. Final CORS Check
Ensure Render's `CORS_ORIGINS` contains your exact Vercel production URL (starting with `https://`, no quotes, comma-separated if multiple origins are needed). Saving triggers a redeploy.

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| Sign In fails with `Failed to fetch` | CORS origin mismatch or missing `VITE_API_URL` | Check DevTools **Network** tab for the `login` request. Verify `VITE_API_URL` on Vercel (then redeploy) and verify Render's `CORS_ORIGINS` matches your exact `https://...vercel.app` origin. |
| Preflight `OPTIONS` returns `400 Disallowed CORS origin` | Frontend origin not in `CORS_ORIGINS` | Add the exact origin (including `https://`, no quotes) to `CORS_ORIGINS` in Render and redeploy. |
| Button stuck on `Signing you in...` for 30–60s | Render Free cold start | Wait up to ~60s for the backend to wake up, or hit `/api/health` first. |
| `404` errors in Console for `gstatic.com/favicon...` | Missing third-party favicon for a seeded company logo | Harmless; does not affect authentication or app functionality. |
| Uploaded resumes disappear after redeploy | Render Free filesystem is ephemeral | Attach a persistent Render Disk or switch resume storage to S3 / Cloudflare R2 / Vercel Blob. |
| Slow or heavy Render build | `sentence-transformers` pulls in PyTorch | If builds hit free-tier limits, remove `sentence-transformers` from the production requirements file (since `ENABLE_TRANSFORMER_MODEL=false` on Render Free). |
| Postgres migration error on older DB missing `users.is_blocked` | `main.py` fallback `ALTER TABLE` uses `DEFAULT 0` (SQLite syntax) | Fresh Postgres databases created by `create_all` are unaffected; for existing Postgres DBs, run `ALTER TABLE users ADD COLUMN is_blocked BOOLEAN NOT NULL DEFAULT false;`. |

---

## Seeded Accounts & Security Notes

- See [`CREDENTIALS.md`](CREDENTIALS.md) for pre-seeded credentials covering the **Super Admin**, **Students**, **Working Employees**, **Verified Corporate HR**, **Verified College Organizers**, and a **Suspicious/Blocked Recruiter Demo**.
- **Before public production use:** Rotate or remove all seeded demo accounts and default credentials, set a strong random `JWT_SECRET`, and configure persistent object storage for uploaded resumes.
