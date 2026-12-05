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
│   ├── requirements.txt
│   └── seed_db.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ApplicationTracker.jsx
│   │   │   ├── AuthView.jsx
│   │   │   ├── CompanyLogo.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── HrPortal.jsx
│   │   │   ├── JobCard.jsx
│   │   │   ├── JobDetailDrawer.jsx
│   │   │   ├── NotificationCenter.jsx
│   │   │   ├── ResumeStudio.jsx
│   │   │   ├── SiteFooter.jsx
│   │   │   └── SuperAdminPortal.jsx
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

- **Production Website & Editorial Design:** Animated home page with trusted organizations marquee, live featured roles preview, Contact Us inquiry form (`POST /api/contact`), and multi-column footer with About, Privacy Policy, Terms, Cookies, and Verification Guidelines modals.
- **31 Pre-Seeded Listings Across All Fields:** Tech/AI, Civil, Mechanical, Electrical, Core Operations, Finance & Commerce, Management & Non-Tech, Science & Research, Arts & Design, Company Internships, and Verified College Hackathons (`Google`, `Microsoft`, `Razorpay`, `L&T`, `Tata Motors`, `NVIDIA`, `Deloitte`, `Goldman Sachs`, `IIT Bombay`, `IIT Madras`, `TIFR`, `SRCC DU`, etc.).
- **Inbuilt AI Organization & Content Trust Guard:** Automatically verifies companies and colleges using free-email blocking, `.edu` / `.ac.in` academic checks, DNS MX mail-server verification (`dnspython`), homoglyph/typosquatting brand impersonation checks, and scam-content scanning on job/hackathon posts. Suspicious accounts and scam posts are automatically blocked.
- **Strict Forensic ATS Resume Checker & Interactive Fix Editor:** Parses PDF/DOCX resumes, enforces header identity/contact/length/action-verb/metric rules, and provides a side-by-side **Fix Resume** editor that regenerates the PDF and recalculates the ATS score in real time.
- **Offline-to-Login AI Resume Scanning & Shortlist Alerts:** When HR or a College posts a role, AI scans all stored student/employee resumes and queues notifications for matching candidates—delivered on their next login even if offline. Candidates are also notified with a celebratory message when HR shortlists them.
- **Guided Application Flow:** Clicking Apply opens the full Company Overview, JD, CTC, Skill-Gap Analyzer, an auto-filled (from resume) or manual Application Form, and a confirmation pop-up before submission.
- **Sole Super Admin Governance Console:** Dedicated owner console to oversee and remove any user, recruiter, listing, application, or inquiry.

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

- **Backend (Render):** Root directory `backend`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, set `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`.
- **Frontend (Vercel):** Root directory `frontend`, Vite build `npm run build` (`dist`), set `VITE_API_URL` to your Render backend URL.
