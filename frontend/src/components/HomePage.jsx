import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BellRing,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileSearch,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import SiteFooter from "./SiteFooter";
import { formatDeadlineLabel } from "../utils/formatters";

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

export default function HomePage({ onNavigateAuth }) {
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [categoryTab, setCategoryTab] = useState("All");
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
    api
      .listJobs({ strict_domain: false })
      .then((list) => setFeaturedJobs(list))
      .catch(() => {});
  }, []);

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  const visibleJobs = featuredJobs
    .filter((j) => {
      if (categoryTab === "All") return true;
      if (categoryTab === "Hackathons") return j.opportunity_type === "Hackathon";
      if (categoryTab === "Internships") return j.opportunity_type === "Internship";
      if (categoryTab === "Tech & AI") return j.domain === "Software/IT" || j.domain === "Data/AI";
      if (categoryTab === "Core Engineering") {
        return ["Civil Engineering", "Mechanical Engineering", "Electrical"].includes(j.domain);
      }
      return ["Finance & Commerce", "Management & Non-Tech", "Science & Research", "Arts & Design"].includes(
        j.domain
      );
    })
    .slice(0, 6);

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
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-2.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                <Sparkles className="h-4 w-4 text-teal-400" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">SkillSync</span>
            </button>

            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => scrollToSection("opportunities")}
                className="hover:text-[#0F172A] transition"
              >
                Opportunities
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="hover:text-[#0F172A] transition"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("trust-safety")}
                className="hover:text-[#0F172A] transition"
              >
                Trust & Verification
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("contact")}
                className="hover:text-[#0F172A] transition"
              >
                Contact Us
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateAuth("login")}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-slate-300 hover:bg-slate-50"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth("register")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold text-teal-900">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                MX + OTP Verified Employers & Academic Institutions
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:leading-[1.1]">
                One intelligent portal for verified jobs, internships, and college hackathons.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600">
                SkillSync parses your resume, calculates your 100-point ATS score with an interactive Fix Resume editor, and scans every new corporate or college posting against your profile—delivering field-locked alerts even when you log back in later.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth("register")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-teal-700"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("opportunities")}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50"
                >
                  Browse {featuredJobs.length || 30}+ Live Listings
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
                {[
                  { value: "30+", label: "Verified Roles & Hackathons" },
                  { value: "10", label: "Tech, Core & Non-Tech Fields" },
                  { value: "100-pt", label: "ATS + Fix Resume Editor" },
                  { value: "100%", label: "MX & OTP Checked HRs" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                  >
                    <p className="tabular-nums text-xl font-extrabold text-[#0F172A]">{stat.value}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 animate-fade-up" style={{ animationDelay: "120ms" }}>
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 shadow-sm space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs animate-soft-float">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CompanyLogo name="Razorpay" companyDomain="razorpay.com" size="md" />
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                          Verified Corporate Recruiter
                        </span>
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          Backend Engineer (Payments)
                        </h3>
                      </div>
                    </div>
                    <span className="tabular-nums rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
                      93% Match
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-[#0F172A]">₹18–25 LPA • Bengaluru</span>
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 font-semibold text-[#D97706]">
                      <Clock className="h-3 w-3" />
                      Closes in 3 days
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <BellRing className="h-4 w-4 text-[#0D9488]" />
                      Offline-to-Login AI Alert
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#0D9488]">
                      Delivered on Login
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    When HR or a College Organizer posts a new role, AI scans every student & employee resume and delivers matched notifications the moment they log in.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">ATS Score & Fix Editor</p>
                    <p className="text-[11px] text-slate-500">
                      Interactive side-by-side bullet & tool fixes
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white">
                    <Wand2 className="h-3.5 w-3.5 text-teal-400" />
                    54 → 88 ATS
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-slate-200 bg-[#FAFAFA] py-6 overflow-hidden">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 mb-3">
            <p className="text-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Verified Companies & Academic Institutions Hiring on SkillSync
            </p>
          </div>
          <div className="overflow-hidden">
            <div className="animate-marquee flex items-center gap-6 px-4">
              {[...PARTNER_LOGOS, ...PARTNER_LOGOS].map((org, idx) => (
                <div
                  key={`${org.domain}-${idx}`}
                  className="flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-2xs"
                >
                  <CompanyLogo name={org.name} companyDomain={org.domain} size="sm" />
                  <span className="text-xs font-bold text-slate-700">{org.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="opportunities" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                Live Verified Marketplace
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                Explore Roles Across Every Discipline
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Tech, Core Engineering, Commerce, Science, Arts, Internships & College Hackathons.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                "All",
                "Tech & AI",
                "Core Engineering",
                "Commerce, Science & Arts",
                "Internships",
                "Hackathons",
              ].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCategoryTab(tab)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    categoryTab === tab
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleJobs.map((job, idx) => (
              <div
                key={job.id}
                onClick={() => onNavigateAuth("login")}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="animate-fade-up cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <CompanyLogo
                      name={job.company_name}
                      logoUrl={job.logo_url}
                      companyDomain={job.company_domain}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-600">
                          {job.company_name}
                        </span>
                        {job.hr_is_verified && (
                          <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            <ShieldCheck className="h-3 w-3 text-[#0D9488]" />
                            {job.hr_org_type === "college" ? "Verified College" : "Verified"}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-[#0F172A]">{job.title}</h3>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {job.domain}
                    </span>
                    <span className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-semibold text-slate-700">
                      {job.opportunity_type}
                    </span>
                    <span className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-medium text-slate-600">
                      {job.work_mode}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {job.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-bold text-[#0F172A] tabular-nums">
                    {job.compensation_display}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97706]">
                    <Clock className="h-3 w-3" />
                    {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => onNavigateAuth("login")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-6 py-3 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Sign In to View All {featuredJobs.length || 30}+ Listings & Apply
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                How SkillSync Works
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                Smart matching that works even while you are away
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: Award,
                  title: "Upload & Fix Your Resume",
                  desc: "Upload PDF or DOCX resumes to get an instant 100-point ATS breakdown, then use the interactive Fix Resume editor to boost weak bullets and missing domain tools.",
                },
                {
                  step: "02",
                  icon: FileSearch,
                  title: "AI Scans Offline & Online Profiles",
                  desc: "Every time an HR or College posts a job, internship, or hackathon, our TF-IDF + MiniLM semantic engine scans all student and employee resumes in the database.",
                },
                {
                  step: "03",
                  icon: BellRing,
                  title: "Instant Login Alerts & Guided Apply",
                  desc: "Matched candidates receive notifications immediately on their next login, review full Company Overview, JD & CTC, auto-fill forms, and confirm submission.",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.step}
                    className="rounded-2xl border border-slate-200 bg-[#FAFAFA] p-6 transition hover:-translate-y-1 hover:border-teal-200 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="tabular-nums text-xs font-extrabold text-slate-400">
                        STEP {card.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#0F172A]">{card.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="trust-safety" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                  Anti-Scam Recruiter Verification
                </span>
                <h2 className="text-2xl font-extrabold text-[#0F172A]">
                  Zero fake job postings. Verified companies & colleges only.
                </h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  Every recruiter and campus coordinator must pass automated domain, DNS MX, and 6-digit OTP verification before a single role goes live.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {[
                  {
                    icon: Lock,
                    title: "Free Email Blocker",
                    desc: "Rejects Gmail, Yahoo, Outlook, Hotmail, Proton & iCloud at HR signup.",
                  },
                  {
                    icon: Building2,
                    title: "MX & Website Domain Check",
                    desc: "Verifies active MX mail servers via dnspython and matches official site domains.",
                  },
                  {
                    icon: GraduationCap,
                    title: "College .edu / .ac.in Lock",
                    desc: "Campus internships and hackathons require verified academic email domains.",
                  },
                  {
                    icon: Briefcase,
                    title: "3-Flag Auto-Hide Protection",
                    desc: "Listings asking for fees or upfront IDs are auto-hidden at 3 community flags.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                        <Icon className="h-4 w-4 text-[#0D9488]" />
                        {item.title}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="border-t border-slate-200 bg-[#F8FAFC] py-14">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                Contact Us
              </span>
              <h2 className="text-2xl font-extrabold text-[#0F172A]">
                Questions, Campus Partnerships, or Trust Reports?
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Reach out to our engineering, placement partnership, or trust-and-safety desk directly.
              </p>

              <div className="space-y-3 pt-2 text-xs text-slate-700">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <Mail className="h-4 w-4 text-[#0D9488]" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Support & Partnerships</p>
                    <p className="text-slate-500">support@skillsync.dev • campus@skillsync.dev</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <MapPin className="h-4 w-4 text-[#0D9488]" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Headquarters</p>
                    <p className="text-slate-500">100 Feet Road, Indiranagar, Bengaluru 560038</p>
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
            >
              <h3 className="text-sm font-bold text-[#0F172A]">Send a Message</h3>
              {contactSuccess && (
                <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
                  <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                  {contactSuccess}
                </div>
              )}
              {contactError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {contactError}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Subject *</label>
                <input
                  type="text"
                  required
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  placeholder="e.g., Campus Hackathon Onboarding / Candidate Support"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Message *</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder="How can our team help you?"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingContact}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendingContact ? "Sending..." : "Send Inquiry"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <SiteFooter onNavigateAuth={onNavigateAuth} onScrollToSection={scrollToSection} />
    </div>
  );
}
