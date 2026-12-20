import { useState } from "react";
import { Briefcase, CheckCircle2, Mail, MapPin, ShieldCheck, X } from "lucide-react";

const LEGAL_DOCS = {
  about: {
    title: "About SkillSync",
    body: [
      "SkillSync is a warm, straightforward job, internship, and campus hackathon portal built to connect students and working professionals with verified companies and academic institutions.",
      "We combine thoughtful resume feedback, 100-point ATS scoring, an interactive Fix Resume editor, and domain-relevant matching so you spend less time scrolling past noise and more time applying to roles that actually fit.",
      "Every employer account goes through official domain checks, live mail-server (MX) verification, and automated safety screening before a single listing goes live.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      "Effective Date: December 2026. SkillSync collects only the account details, resume documents, and application fields you choose to submit so we can match you with relevant roles.",
      "Your resume (PDF/DOCX) and extracted skills are used strictly for ATS feedback, improvement suggestions, and personalized job alerts. We share your resume with an employer only when you explicitly apply.",
      "We never sell candidate emails, phone numbers, or resumes to third-party brokers. Reach out to privacy@skillsync.dev anytime to update or delete your data.",
    ],
  },
  terms: {
    title: "Terms of Service",
    body: [
      "By creating a Candidate, Corporate HR, or College Organizer account on SkillSync, you agree to share accurate identity, academic, and organization details.",
      "Employers are strictly prohibited from asking candidates for registration fees, security deposits, or sensitive bank/ID documents upfront. Any listing flagged by 3 or more candidates is automatically hidden for review.",
      "Campus internships and hackathons must be posted using verified academic domains (.edu, .ac.in, .edu.in, .res.in).",
    ],
  },
  cookies: {
    title: "Cookie & Session Policy",
    body: [
      "SkillSync uses essential browser storage (localStorage JWT tokens) solely to keep you signed in across reloads and remember your read notifications.",
      "We do not run third-party advertising trackers or cross-site behavioral profiling cookies.",
    ],
  },
  guidelines: {
    title: "Employer Verification Guidelines",
    body: [
      "1. Official Domain Required: Free email providers (Gmail, Yahoo, Outlook, Hotmail, Proton, iCloud) are not accepted for recruiter accounts.",
      "2. Live Domain & Mail Checks: SkillSync verifies active DNS MX records and matches the recruiter's email domain to their organization website.",
      "3. Zero-Fee Guarantee: Listings requesting fees, deposits, or suspicious payments are automatically blocked before going live.",
      "4. Community Protection: Candidates can report any suspicious listing; 3 community flags automatically pause it from public discovery.",
    ],
  },
};

export default function SiteFooter({ onNavigateAuth, onScrollToSection }) {
  const [activeDoc, setActiveDoc] = useState(null);
  const doc = activeDoc ? LEGAL_DOCS[activeDoc] : null;

  return (
    <>
      <footer className="border-t border-[#E6E2DA] bg-white text-[#57534E]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F5C4D] text-[#FAF9F6] shadow-soft">
                  <Briefcase className="h-4 w-4" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C2593B]" />
                </div>
                <span className="brand-wordmark font-display text-xl font-bold tracking-tight text-[#1C1917]">
                  SkillSync
                </span>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#57534E]">
                A simpler, kinder job portal connecting students and professionals with verified employers, meaningful internships, and campus hackathons.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1 text-xs font-semibold text-[#0F5C4D]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero-fee promise • Verified employers only
              </div>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Explore
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onScrollToSection
                        ? onScrollToSection("opportunities")
                        : onNavigateAuth?.("login")
                    }
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Browse Jobs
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
                    className="transition hover:text-[#0F5C4D]"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth?.("register")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Post a Job
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth?.("login")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Sign In
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Company
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("about")}
                    className="transition hover:text-[#0F5C4D]"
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
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Contact & Support
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("guidelines")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Verification Rules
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
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Candidate Safety
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Legal
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("privacy")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("terms")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc("cookies")}
                    className="transition hover:text-[#0F5C4D]"
                  >
                    Cookie Policy
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                Say Hello
              </h4>
              <div className="space-y-2.5 text-sm">
                <a
                  href="mailto:support@skillsync.dev"
                  className="flex items-center gap-2 transition hover:text-[#0F5C4D]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#0F5C4D]" />
                  <span>support@skillsync.dev</span>
                </a>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C2593B]" />
                  <span>Indiranagar, Bengaluru 560038, India</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EDE6] pt-6 text-xs text-[#78716C]">
            <p>© 2026 SkillSync Technologies Pvt. Ltd. Built with care for candidates & teams.</p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveDoc("privacy")}
                className="transition hover:text-[#1C1917]"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc("terms")}
                className="transition hover:text-[#1C1917]"
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc("cookies")}
                className="transition hover:text-[#1C1917]"
              >
                Cookies
              </button>
            </div>
          </div>
        </div>
      </footer>

      {doc && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1C1917]/40 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-float space-y-4 text-[#44403C] animate-toast-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EDE6] pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#0F5C4D]" />
                <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                  {doc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Close document"
                className="rounded-lg border border-[#E6E2DA] p-1.5 text-[#78716C] transition hover:bg-[#F3F0EA] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-[#57534E]">
              {doc.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="btn-press rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B4A3E]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
