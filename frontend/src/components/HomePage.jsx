import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  EyeOff,
  FileText,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import CoordinatorMascot from "./CoordinatorMascot";
import SiteFooter from "./SiteFooter";
import { DOMAIN_OPTIONS, formatDeadlineLabel } from "../utils/formatters";

const PARTNER_LOGOS = [
  { name: "Google", domain: "google.com" },
  { name: "Microsoft", domain: "microsoft.com" },
  { name: "Razorpay", domain: "razorpay.com" },
  { name: "Larsen & Toubro", domain: "larsentoubro.com" },
  { name: "Tata Motors", domain: "tatamotors.com" },
  { name: "NVIDIA", domain: "nvidia.com" },
  { name: "Deloitte", domain: "deloitte.com" },
  { name: "Goldman Sachs", domain: "goldmansachs.com" },
  { name: "IIT Bombay", domain: "iitb.ac.in" },
  { name: "SRCC DU", domain: "srcc.du.ac.in" },
  { name: "Biocon", domain: "biocon.com" },
  { name: "Ogilvy", domain: "ogilvy.com" },
];

const QUICK_TAGS = [
  { label: "Remote", type: "mode", value: "Remote" },
  { label: "Internships", type: "tab", value: "Internships" },
  { label: "Hackathons", type: "tab", value: "Hackathons" },
  { label: "Tech & AI", type: "tab", value: "Tech & AI" },
  { label: "Core Engineering", type: "tab", value: "Core Engineering" },
  { label: "Finance & Arts", type: "tab", value: "Commerce, Science & Arts" },
];

const CATEGORY_TABS = [
  "All",
  "Tech & AI",
  "Core Engineering",
  "Commerce, Science & Arts",
  "Internships",
  "Hackathons",
];

function RevealSection({ id, children, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setShown(true);
        });
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`${shown ? "reveal-shown" : "reveal-hidden"} ${className}`}
    >
      {children}
    </section>
  );
}

export default function HomePage({ onNavigateAuth }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [categoryTab, setCategoryTab] = useState("All");
  const [heroQuery, setHeroQuery] = useState("");
  const [heroDomain, setHeroDomain] = useState("All");
  const [heroWorkMode, setHeroWorkMode] = useState("All");

  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sendingContact, setSendingContact] = useState(false);
  const [contactSuccess, setContactSuccess] = useState("");
  const [contactError, setContactError] = useState("");

  useEffect(() => {
    setLoadingJobs(true);
    api
      .listJobs({ strict_domain: false })
      .then((list) => setFeaturedJobs(Array.isArray(list) ? list : []))
      .catch(() => setFeaturedJobs([]))
      .finally(() => setLoadingJobs(false));
  }, []);

  function scrollToSection(id) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleHeroSearchSubmit(e) {
    e.preventDefault();
    setCategoryTab("All");
    scrollToSection("opportunities");
  }

  function handleQuickTag(tag) {
    if (tag.type === "mode") {
      setHeroWorkMode((prev) => (prev === tag.value ? "All" : tag.value));
    } else {
      setCategoryTab(tag.value);
      setHeroWorkMode("All");
    }
    scrollToSection("opportunities");
  }

  const filteredJobs = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    return featuredJobs.filter((j) => {
      if (heroDomain !== "All" && j.domain !== heroDomain) return false;
      if (heroWorkMode !== "All" && j.work_mode !== heroWorkMode) return false;
      if (categoryTab === "Hackathons" && j.opportunity_type !== "Hackathon") return false;
      if (categoryTab === "Internships" && j.opportunity_type !== "Internship") return false;
      if (categoryTab === "Tech & AI" && !["Software/IT", "Data/AI"].includes(j.domain)) return false;
      if (
        categoryTab === "Core Engineering" &&
        !["Civil Engineering", "Mechanical Engineering", "Electrical", "Core Operations"].includes(j.domain)
      ) {
        return false;
      }
      if (
        categoryTab === "Commerce, Science & Arts" &&
        !["Finance & Commerce", "Management & Non-Tech", "Science & Research", "Arts & Design"].includes(
          j.domain
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (j.title || "").toLowerCase().includes(q) ||
        (j.company_name || "").toLowerCase().includes(q) ||
        (j.location || "").toLowerCase().includes(q) ||
        (j.domain || "").toLowerCase().includes(q) ||
        (j.required_skills || []).some((sk) => sk.toLowerCase().includes(q))
      );
    });
  }, [featuredJobs, heroQuery, heroDomain, heroWorkMode, categoryTab]);

  const visibleJobs = filteredJobs.slice(0, 6);
  const previewStack = featuredJobs.slice(0, 2);

  async function handleContactSubmit(e) {
    e.preventDefault();
    setContactError("");
    setContactSuccess("");
    setSendingContact(true);
    try {
      const res = await api.submitContact(contactForm);
      setContactSuccess(res.message);
      setContactForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setContactError(err.message || "Could not send message. Please check all fields.");
    } finally {
      setSendingContact(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col">
      {/* Clean Job Portal Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E6E2DA]/90 bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group flex items-center gap-2.5"
            >
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F5C4D] text-[#FAF9F6] shadow-soft transition-transform duration-300 group-hover:-rotate-3">
                <Briefcase className="h-4 w-4" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#FAF9F6] bg-[#C2593B]" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-[#1C1917]">
                SkillSync
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
              <button
                type="button"
                onClick={() => scrollToSection("opportunities")}
                className="transition hover:text-[#0F5C4D]"
              >
                Browse Jobs
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="transition hover:text-[#0F5C4D]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("trust-safety")}
                className="transition hover:text-[#0F5C4D]"
              >
                Trust & Safety
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("plans")}
                className="transition hover:text-[#0F5C4D]"
              >
                For Employers
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("contact")}
                className="transition hover:text-[#0F5C4D]"
              >
                Help
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateAuth("login")}
              className="hidden sm:inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold text-[#1C1917] transition hover:bg-[#F3F0EA]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth("register")}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E]"
            >
              <span>Join Free</span>
              <ArrowRight className="h-4 w-4 hidden sm:inline" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E2DA] bg-white text-[#1C1917] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E6E2DA] bg-white px-4 py-4 md:hidden animate-fade-in">
            <div className="flex flex-col gap-1 text-sm font-medium text-[#1C1917]">
              {[
                { label: "Browse Jobs", id: "opportunities" },
                { label: "How It Works", id: "how-it-works" },
                { label: "Trust & Safety", id: "trust-safety" },
                { label: "For Employers", id: "plans" },
                { label: "Help & Contact", id: "contact" },
              ].map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F3F0EA]"
                >
                  {link.label}
                </button>
              ))}
              <div className="mt-3 flex gap-2 border-t border-[#F0EDE6] pt-3">
                <button
                  type="button"
                  onClick={() => onNavigateAuth("login")}
                  className="flex-1 rounded-xl border border-[#E6E2DA] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917]"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth("register")}
                  className="flex-1 rounded-xl bg-[#0F5C4D] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Create Account
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section — Unmistakably a Job Portal */}
        <section className="paper-bg relative overflow-hidden border-b border-[#E6E2DA]">
          <div
            className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[#EAF4F1] opacity-80 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#FBF1EC] opacity-90 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C1DDD4] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#0F5C4D] shadow-xs">
                <span className="h-2 w-2 rounded-full bg-[#0F5C4D] animate-breathe" />
                Verified Jobs, Internships & Campus Hackathons • ₹0 for Candidates
              </div>

              <h1 className="font-display text-4xl font-semibold tracking-tight text-[#1C1917] sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
                Find work that actually fits{" "}
                <span className="relative inline-block whitespace-nowrap text-[#0F5C4D]">
                  your story.
                  <svg
                    viewBox="0 0 280 18"
                    fill="none"
                    className="absolute -bottom-1.5 left-0 h-3.5 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 13 C 62 3, 185 2, 277 11"
                      stroke="#C2593B"
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="animate-underline-draw"
                    />
                  </svg>
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#57534E] sm:text-lg">
                Browse verified openings from real companies and top colleges. Upload your resume for honest feedback, see how well you match before applying, and chat with your personal placement coordinator anytime.
              </p>

              {/* Real Job Search Bar */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="rounded-2xl border border-[#E6E2DA] bg-white p-2 shadow-lift sm:p-2.5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                    <input
                      type="text"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Job title, skill, or company..."
                      className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm font-medium text-[#1C1917] placeholder:text-[#A8A29E] outline-none focus:bg-[#FAF9F6]"
                    />
                  </div>
                  <div className="hidden h-7 w-px bg-[#E6E2DA] sm:block" />
                  <select
                    value={heroDomain}
                    onChange={(e) => setHeroDomain(e.target.value)}
                    aria-label="Select field"
                    className="rounded-xl bg-[#FAF9F6] px-3.5 py-3 text-sm font-medium text-[#44403C] outline-none transition hover:bg-[#F3F0EA] sm:bg-transparent sm:max-w-[190px]"
                  >
                    <option value="All">All Fields</option>
                    {DOMAIN_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-6 py-3 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E] shrink-0"
                  >
                    <Search className="h-4 w-4" />
                    Search Jobs
                  </button>
                </div>
              </form>

              {/* Quick filter chips */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#78716C]">Popular:</span>
                {QUICK_TAGS.map((tag) => {
                  const active =
                    (tag.type === "mode" && heroWorkMode === tag.value) ||
                    (tag.type === "tab" && categoryTab === tag.value);
                  return (
                    <button
                      key={tag.label}
                      type="button"
                      onClick={() => handleQuickTag(tag)}
                      className={`btn-press rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                          : "border-[#E6E2DA] bg-white text-[#57534E] hover:border-[#0F5C4D]/50 hover:text-[#0F5C4D]"
                      }`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>

              {/* Clean human stats */}
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-2 text-sm text-[#57534E]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#0F5C4D]" />
                  <span>
                    <strong className="tabular-nums font-bold text-[#1C1917]">
                      {featuredJobs.length || 30}+
                    </strong>{" "}
                    verified listings
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0F5C4D]" />
                  <span>
                    <strong className="font-bold text-[#1C1917]">Zero fees</strong> ever
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[#C2593B]" />
                  <span>Companies & top colleges</span>
                </div>
              </div>
            </div>

            {/* Right-side warm editorial preview cards */}
            <div className="relative lg:col-span-5 hidden lg:block">
              <div className="relative mx-auto max-w-md space-y-4">
                <p className="font-hand text-2xl font-semibold text-[#C2593B] -rotate-2 ml-3 mb-1">
                  Real roles, real HR contacts ↓
                </p>

                {previewStack.length > 0 ? (
                  previewStack.map((job, idx) => (
                    <div
                      key={job.id}
                      onClick={() => onNavigateAuth("login")}
                      className={`card-warm cursor-pointer rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-lift ${
                        idx === 0 ? "animate-soft-float" : "ml-7 animate-soft-float-alt"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CompanyLogo
                            name={job.company_name}
                            logoUrl={job.logo_url}
                            companyDomain={job.company_domain}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#78716C]">
                              {job.company_name}
                            </p>
                            <h3 className="truncate text-sm font-bold text-[#1C1917]">
                              {job.title}
                            </h3>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F5C4D]">
                          Verified
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#78716C]" />
                          {job.location}
                        </span>
                        <span className="text-[#D6D1C7]">•</span>
                        <span className="tabular-nums font-bold text-[#1C1917]">
                          {job.compensation_display}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-lift animate-soft-float">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF4F1] font-bold text-[#0F5C4D]">
                        RP
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#78716C]">Razorpay • Verified</p>
                        <h3 className="text-sm font-bold text-[#1C1917]">Software Engineer — Backend</h3>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-[#57534E]">Bengaluru • Hybrid • ₹18–24 LPA</p>
                  </div>
                )}

                {/* Friendly Coordinator snapshot */}
                <div className="ml-2 flex items-center gap-3.5 rounded-2xl border border-[#F0CFC2] bg-[#FBF1EC] p-4 shadow-soft">
                  <CoordinatorMascot size="md" waving />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1C1917]">
                      Your Placement Coordinator
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#57534E]">
                      “Hey! I’ll alert you the moment a matching role opens & help verify any recruiter.”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Partner Hiring Teams Strip */}
        <section className="border-b border-[#E6E2DA] bg-white py-8 overflow-hidden">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#78716C]">
            Opportunities across leading employers & campus placement cells
          </p>
          <div className="relative mt-5 overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent" />
            <div className="animate-marquee flex items-center gap-10 pr-10">
              {[...PARTNER_LOGOS, ...PARTNER_LOGOS].map((partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex shrink-0 items-center gap-2.5 opacity-80 transition hover:opacity-100"
                >
                  <CompanyLogo name={partner.name} companyDomain={partner.domain} size="sm" />
                  <span className="whitespace-nowrap text-sm font-semibold text-[#44403C]">
                    {partner.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Job Board Preview */}
        <RevealSection id="opportunities" className="border-b border-[#E6E2DA] bg-[#FAF9F6] py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F5C4D]">
                  Open Right Now
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                  Latest verified openings
                </h2>
                <p className="mt-1.5 text-sm text-[#57534E] sm:text-base">
                  Across software, AI, core engineering, finance, research, design & college hackathons.
                </p>
              </div>

              {(heroQuery || heroDomain !== "All" || heroWorkMode !== "All" || categoryTab !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setHeroQuery("");
                    setHeroDomain("All");
                    setHeroWorkMode("All");
                    setCategoryTab("All");
                  }}
                  className="self-start text-xs font-semibold text-[#C2593B] hover:underline lg:self-auto"
                >
                  Clear active filters ({filteredJobs.length} shown)
                </button>
              )}
            </div>

            {/* Horizontally scrollable category pills on mobile */}
            <div className="mt-6 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              {CATEGORY_TABS.map((tab) => {
                const active = categoryTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCategoryTab(tab)}
                    className={`btn-press shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? "border-[#0F5C4D] bg-[#0F5C4D] text-white shadow-xs"
                        : "border-[#E6E2DA] bg-white text-[#57534E] hover:border-[#0F5C4D]/40 hover:text-[#1C1917]"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {loadingJobs ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-56 animate-pulse rounded-2xl border border-[#E6E2DA] bg-white p-5"
                  />
                ))}
              </div>
            ) : visibleJobs.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#E6E2DA] bg-white px-6 py-14 text-center shadow-soft">
                <Briefcase className="mx-auto h-9 w-9 text-[#A8A29E]" />
                <h3 className="mt-3 font-display text-lg font-semibold text-[#1C1917]">
                  No openings matched that search
                </h3>
                <p className="mt-1 text-sm text-[#57534E]">
                  Try a broader keyword or switch back to all fields to explore every live role.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setHeroQuery("");
                    setHeroDomain("All");
                    setHeroWorkMode("All");
                    setCategoryTab("All");
                  }}
                  className="btn-press mt-4 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Show all openings
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleJobs.map((job, idx) => (
                  <article
                    key={job.id}
                    onClick={() => onNavigateAuth("login")}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className="card-warm animate-fade-up group cursor-pointer rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft hover:border-[#0F5C4D]/45 hover:shadow-lift flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <CompanyLogo
                            name={job.company_name}
                            logoUrl={job.logo_url}
                            companyDomain={job.company_domain}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-[#57534E]">
                                {job.company_name}
                              </span>
                              {job.hr_is_verified && (
                                <span className="inline-flex items-center gap-0.5 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                                  <ShieldCheck className="h-3 w-3" />
                                  {job.hr_org_type === "college" ? "College" : "Verified"}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 text-base font-bold text-[#1C1917] leading-snug transition group-hover:text-[#0F5C4D]">
                              {job.title}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded-lg bg-[#F3F0EA] px-2.5 py-1 font-semibold text-[#44403C]">
                          {job.domain}
                        </span>
                        <span
                          className={`rounded-lg px-2.5 py-1 font-semibold ${
                            job.opportunity_type === "Hackathon"
                              ? "bg-indigo-50 text-indigo-700"
                              : job.opportunity_type === "Internship"
                              ? "bg-[#FBF1EC] text-[#B34E31]"
                              : "bg-[#EAF4F1] text-[#0F5C4D]"
                          }`}
                        >
                          {job.opportunity_type}
                        </span>
                        <span className="rounded-lg border border-[#E6E2DA] px-2.5 py-1 font-medium text-[#78716C]">
                          {job.work_mode}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2 text-xs text-[#57534E]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                        <span className="truncate">{job.location}</span>
                      </div>

                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#78716C]">
                        {job.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F0EDE6] pt-3.5">
                      <div>
                        <p className="tabular-nums text-sm font-bold text-[#1C1917]">
                          {job.compensation_display}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C]">
                          <Clock className="h-3 w-3 text-[#C2593B]" />
                          {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] border border-[#E6E2DA] transition group-hover:bg-[#0F5C4D] group-hover:border-[#0F5C4D] group-hover:text-white">
                        Apply
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => onNavigateAuth("register")}
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-7 py-3.5 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E]"
              >
                Create free account to see all {featuredJobs.length || 30}+ roles
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-2.5 text-xs text-[#78716C]">
                Takes under 30 seconds • Upload a resume or browse right away
              </p>
            </div>
          </div>
        </RevealSection>

        {/* How It Works — Simple & Human */}
        <RevealSection id="how-it-works" className="border-b border-[#E6E2DA] bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C2593B]">
                How It Works
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Job hunting shouldn’t feel overwhelming.
              </h2>
              <p className="mt-2 text-sm text-[#57534E] sm:text-base">
                Three calm steps from uploading your CV to sitting in your next interview.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: FileText,
                  tint: "bg-[#EAF4F1] text-[#0F5C4D]",
                  title: "Share your resume once",
                  desc: "Drop in your PDF or DOCX. We instantly give you an honest 100-point ATS review and practical tips you can edit right inside SkillSync.",
                },
                {
                  step: "02",
                  icon: Sparkles,
                  tint: "bg-[#FBF1EC] text-[#C2593B]",
                  title: "See roles that truly fit",
                  desc: "We match you with verified jobs, internships, and hackathons in your discipline—and show exactly which skills help raise your match.",
                },
                {
                  step: "03",
                  icon: MessageCircle,
                  tint: "bg-indigo-50 text-indigo-700",
                  title: "Apply & stay guided",
                  desc: "Review direct HR contacts, check mock interview prep, track every stage, and open your Personal Placement Coordinator in full screen anytime.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="card-warm rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] p-7 hover:bg-white hover:shadow-lift"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.tint}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-2xl font-semibold text-[#D6D1C7]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-semibold text-[#1C1917]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* Built for Fairness & Safety */}
        <RevealSection id="trust-safety" className="border-b border-[#E6E2DA] bg-[#FAF9F6] py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F5C4D]">
                Trust & Fairness
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Every employer is checked before you ever apply.
              </h2>
              <p className="text-sm leading-relaxed text-[#57534E] sm:text-base">
                Students and job seekers deserve peace of mind. We keep scammy fee-demanding posts out and give you full transparency on who is hiring.
              </p>
              <p className="font-hand text-2xl font-semibold text-[#C2593B]">
                No registration fees. No fake Gmail recruiters. Ever.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  icon: ShieldCheck,
                  title: "Zero-fee protection",
                  desc: "Any post asking for registration fees, security deposits, or upfront ID scans is automatically blocked.",
                },
                {
                  icon: Building2,
                  title: "Official domain checks",
                  desc: "We reject free email domains for recruiters and verify live company & college mail servers (MX/SPF/DMARC).",
                },
                {
                  icon: EyeOff,
                  title: "Fairness Blind Mode",
                  desc: "Toggle Blind Mode to score your resume with name, contact info, and college stripped out for unbiased feedback.",
                },
                {
                  icon: HeartHandshake,
                  title: "Direct HR & Coordinator",
                  desc: "Every listing includes verified recruiter contact info plus an on-demand Placement Coordinator chat.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF4F1] text-[#0F5C4D]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 text-base font-bold text-[#1C1917]">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* Simple Pricing / Plans */}
        <RevealSection id="plans" className="border-b border-[#E6E2DA] bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F5C4D]">
                Simple Pricing
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Always free for candidates & campuses.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  badge: "For Students & Seekers",
                  price: "₹0",
                  unit: "forever",
                  highlight: true,
                  features: [
                    "Unlimited resume ATS checks & editor",
                    "Personalized job & hackathon matching",
                    "Mock interview & 7-day prep roadmaps",
                    "Full-screen Placement Coordinator chat",
                  ],
                  cta: "Start as Candidate",
                },
                {
                  badge: "For Colleges & Clubs",
                  price: "₹0",
                  unit: "with .edu / .ac.in",
                  highlight: false,
                  features: [
                    "Publish verified campus hackathons",
                    "Reach matched students instantly",
                    "Automated offline-to-login alerts",
                    "Zero listing or registration fees",
                  ],
                  cta: "Register College Cell",
                },
                {
                  badge: "For Hiring Teams",
                  price: "Custom",
                  unit: "for scale hiring",
                  highlight: false,
                  features: [
                    "AI-ranked applicant pipelines",
                    "Pre-flight trust & reach preview",
                    "Direct status updates & shortlist alerts",
                    "Verified corporate trust badge",
                  ],
                  cta: "Join as Recruiter",
                },
              ].map((plan) => (
                <div
                  key={plan.badge}
                  className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${
                    plan.highlight
                      ? "border-[#0F5C4D] bg-[#EAF4F1]/45 shadow-lift"
                      : "border-[#E6E2DA] bg-[#FAF9F6]"
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        plan.highlight
                          ? "bg-[#0F5C4D] text-white"
                          : "bg-white text-[#57534E] border border-[#E6E2DA]"
                      }`}
                    >
                      {plan.badge}
                    </span>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="font-display text-4xl font-semibold text-[#1C1917] tabular-nums">
                        {plan.price}
                      </span>
                      <span className="text-sm text-[#78716C]">{plan.unit}</span>
                    </div>
                    <ul className="mt-5 space-y-2.5 text-sm text-[#44403C]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5C4D]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth("register")}
                    className={`btn-press mt-7 w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      plan.highlight
                        ? "bg-[#0F5C4D] text-white hover:bg-[#0B4A3E] shadow-soft"
                        : "border border-[#E6E2DA] bg-white text-[#1C1917] hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>

        {/* Contact Section */}
        <RevealSection id="contact" className="bg-[#FAF9F6] py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C2593B]">
                We’re Here to Help
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917]">
                Questions, campus tie-ups, or a suspicious post?
              </h2>
              <p className="text-sm leading-relaxed text-[#57534E]">
                Drop us a note and our team will reply promptly. We care deeply about keeping this space helpful and safe.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3.5 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F1] text-[#0F5C4D]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C1917]">Support & Partnerships</p>
                    <p className="truncate text-xs text-[#57534E]">
                      support@skillsync.dev • campus@skillsync.dev
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3.5 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBF1EC] text-[#C2593B]">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C1917]">Office</p>
                    <p className="text-xs text-[#57534E]">
                      100 Feet Road, Indiranagar, Bengaluru 560038
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 rounded-2xl border border-[#E6E2DA] bg-white p-6 sm:p-8 shadow-soft space-y-4"
            >
              <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                Send us a message
              </h3>
              {contactSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-4 py-3 text-sm font-medium text-[#0F5C4D]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {contactSuccess}
                </div>
              )}
              {contactError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {contactError}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  placeholder="e.g., Campus Hackathon Onboarding or Candidate Help"
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                  Message *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder="Tell us how we can help..."
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingContact}
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-6 py-3 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {sendingContact ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </div>
        </RevealSection>
      </main>

      <SiteFooter onNavigateAuth={onNavigateAuth} onScrollToSection={scrollToSection} />
    </div>
  );
}
