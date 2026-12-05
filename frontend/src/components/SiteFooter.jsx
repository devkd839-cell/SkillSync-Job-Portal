import { useState } from "react";
import { CheckCircle2, Mail, MapPin, ShieldCheck, Sparkles, X } from "lucide-react";

const LEGAL_DOCS = {
  about: {
    title: "About SkillSync",
    body: [
      "SkillSync is an AI-assisted career, internship, and campus hackathon portal engineered to connect students and working professionals with verified companies and academic institutions.",
      "Unlike generic job boards, SkillSync combines PyMuPDF/DOCX parsing, 100-point ATS scoring, an interactive Fix Resume editor, and strict domain-locked matching (TF-IDF + MiniLM semantic embeddings) so candidates only receive relevant opportunities in their discipline.",
      "Every recruiter account undergoes corporate or institutional domain matching, dnspython MX mail-server verification, and 6-digit OTP validation before publishing.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      "Effective Date: December 2026. SkillSync collects only the account details, resume documents, and application form fields you explicitly submit to match you with relevant jobs, internships, and hackathons.",
      "Resume files (PDF/DOCX) and parsed skill profiles are used strictly for ATS scoring, Fix Resume recommendations, and domain-locked job notifications. Your resume is shared only with verified recruiters when you submit an application.",
      "We do not sell candidate emails, phone numbers, or resumes to third-party data brokers. You may update, replace, or delete your resume and account data at any time by contacting privacy@skillsync.dev.",
    ],
  },
  terms: {
    title: "Terms of Service",
    body: [
      "By creating a Candidate, Corporate HR, or College Organizer account on SkillSync, you agree to provide accurate identity, academic, and organizational information.",
      "Recruiters are strictly prohibited from requesting upfront registration fees, security deposits, or sensitive personal financial/government ID documents before formal hiring stages. Listings flagged by 3 or more users are automatically hidden pending review.",
      "College internships and hackathons must be published exclusively through verified academic institutional domains (.edu, .ac.in, .edu.in, .res.in).",
    ],
  },
  cookies: {
    title: "Cookie & Session Policy",
    body: [
      "SkillSync uses essential browser storage (localStorage JWT tokens) solely to keep your authenticated session active across page reloads and to maintain your notification read states.",
      "We do not run third-party advertising trackers or cross-site behavioral profiling cookies.",
    ],
  },
  guidelines: {
    title: "Recruiter & Trust Verification Guidelines",
    body: [
      "1. Official Domain Mandatory: Free email providers (Gmail, Yahoo, Outlook, Hotmail, Proton, iCloud) are rejected at HR registration.",
      "2. MX Mail-Server & Website Match: SkillSync verifies active DNS MX records and confirms the recruiter's email domain matches their official organization website.",
      "3. 6-Digit Email OTP: Publishing is locked until the 6-digit verification code sent to the corporate or college email is confirmed.",
      "4. Community Safety: Any candidate can report suspicious listings, and 3 flags automatically remove a listing from public discovery.",
    ],
  },
};

export default function SiteFooter({ onNavigateAuth, onScrollToSection }) {
  const [activeDoc, setActiveDoc] = useState(null);

  const doc = activeDoc ? LEGAL_DOCS[activeDoc] : null;

  return (
    <>
      <footer className="border-t border-slate-200 bg-white text-slate-600">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                  <Sparkles className="h-4 w-4 text-teal-400" />
                </div>
                <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
                  SkillSync
                </span>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-slate-600">
                Domain-locked AI matching, ATS resume optimization, and MX + OTP verified hiring across Software, AI, Core Engineering, Finance, Science, Arts, Internships & College Hackathons.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                All Systems Operational • Verified Hiring Network
              </div>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Platform
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onScrollToSection
                        ? onScrollToSection("opportunities")
                        : onNavigateAuth?.("login")
                    }
                    className="hover:text-[#0D9488] transition"
                  >
                    Explore Opportunities
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onScrollToSection
                        ? onScrollToSection("how-it-works")
                        : onNavigateAuth?.("login")
                    }
                    className="hover:text-[#0D9488] transition"
                  >
                    ATS & Fix Resume
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth?.("register")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Recruiter & College Portal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth?.("login")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Sign In
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Company & Trust
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("about")}
                    className="hover:text-[#0D9488] transition"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onScrollToSection ? onScrollToSection("contact") : setActiveDoc("about")
                    }
                    className="hover:text-[#0D9488] transition"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("guidelines")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Verification Guidelines
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onScrollToSection
                        ? onScrollToSection("trust-safety")
                        : setActiveDoc("guidelines")
                    }
                    className="hover:text-[#0D9488] transition"
                  >
                    Trust & Safety
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Legal
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("privacy")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("terms")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("cookies")}
                    className="hover:text-[#0D9488] transition"
                  >
                    Cookie Policy
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Reach Us
              </h4>
              <div className="space-y-2 text-xs">
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>support@skillsync.dev</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                  <span>Indiranagar, Bengaluru 560038, India</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500">
            <p>© 2026 SkillSync Technologies Pvt. Ltd. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" onClick={() => setActiveDoc("privacy")} className="hover:text-[#0F172A]">
                Privacy
              </button>
              <button type="button" onClick={() => setActiveDoc("terms")} className="hover:text-[#0F172A]">
                Terms
              </button>
              <button type="button" onClick={() => setActiveDoc("cookies")} className="hover:text-[#0F172A]">
                Cookies
              </button>
            </div>
          </div>
        </div>
      </footer>

      {doc && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/45 p-4 animate-fade-in"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-toast-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                <h3 className="text-base font-bold text-[#0F172A]">{doc.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-600">
              {doc.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
