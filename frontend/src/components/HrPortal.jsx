import { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Flag,
  KeyRound,
  Mail,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import {
  APPLICATION_STATUSES,
  DOMAIN_OPTIONS,
  EXPERIENCE_LEVELS,
  OPPORTUNITY_TYPES,
  WORK_MODES,
  formatDeadlineLabel,
  getMatchBadgeStyle,
  getStatusBadgeStyle,
} from "../utils/formatters";

const DEFAULT_DEADLINE = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().split("T")[0];
})();

export default function HrPortal({ user, onUserUpdated, initialDemoOtp }) {
  const [tab, setTab] = useState("applicants");
  const [jobs, setJobs] = useState([]);
  const [safetyJobs, setSafetyJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJobFilter, setSelectedJobFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  const [otpCode, setOtpCode] = useState("");
  const [demoOtpBanner, setDemoOtpBanner] = useState(initialDemoOtp || "");
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedin_or_cin_url || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [form, setForm] = useState({
    company_name: user.company_name || "",
    company_domain: user.company_website || "",
    logo_url: user.company_website ? `https://logo.clearbit.com/${user.company_website}` : "",
    company_overview: "",
    org_type: user.org_type || "corporate",
    title: "",
    domain: "Software/IT",
    opportunity_type: "Full-Time",
    work_mode: "Hybrid",
    location: "",
    experience_level: "Fresher / 0-1 yrs",
    compensation_display: "",
    min_package_lpa: "",
    description: "",
    deadline_date: DEFAULT_DEADLINE,
    hr_contact_email: user.email || "",
  });
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  async function loadHrData(jobId = selectedJobFilter) {
    setLoading(true);
    try {
      const [myJobs, hrApps, trustJobs] = await Promise.all([
        api.listHrJobs(),
        api.listHrApplications(jobId || null),
        api.listTrustSafetyJobs().catch(() => []),
      ]);
      setJobs(myJobs);
      setApplications(hrApps);
      setSafetyJobs(trustJobs);
    } catch (err) {
      setError(err.message || "Failed to load HR workspace");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHrData("");
  }, []);

  useEffect(() => {
    if (form.company_domain.trim()) {
      const clean = form.company_domain
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .split("/")[0];
      setForm((prev) => ({
        ...prev,
        logo_url: `https://logo.clearbit.com/${clean}`,
      }));
    }
  }, [form.company_domain]);

  function addSkill(raw) {
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setSkills((prev) => Array.from(new Set([...prev, ...items])));
    setSkillInput("");
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");
    setVerifyingOtp(true);
    try {
      const updatedUser = await api.verifyOtp(otpCode.trim());
      onUserUpdated(updatedUser);
      setStatusMessage("Official email verified! Your account now carries the Verified Recruiter badge.");
    } catch (err) {
      setError(err.message || "Invalid OTP code");
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    try {
      const res = await api.resendOtp();
      if (res.demo_otp) setDemoOtpBanner(res.demo_otp);
      setStatusMessage(
        res.demo_otp ? `New 6-digit OTP issued (Demo code: ${res.demo_otp})` : res.message
      );
    } catch (err) {
      setError(err.message || "Could not resend OTP");
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    try {
      const updated = await api.updateHrProfile({ linkedin_or_cin_url: linkedinUrl });
      onUserUpdated(updated);
      setStatusMessage("Updated Corporate CIN / LinkedIn verification URL.");
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Could not update HR profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStatusChange(appId, nextStatus) {
    try {
      const updated = await api.updateApplicationStatus(appId, nextStatus);
      setApplications((prev) => prev.map((a) => (a.id === appId ? updated : a)));
      setStatusMessage(`Updated ${updated.candidate_name}'s status to ${nextStatus}`);
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update status");
    }
  }

  async function handleCreateJob(e) {
    e.preventDefault();
    setError("");
    setStatusMessage("");
    const finalSkills =
      skills.length > 0 ? skills : skillInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (finalSkills.length === 0) {
      setError("Please add at least one required skill tag.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        min_package_lpa: parseFloat(form.min_package_lpa) || 0,
        required_skills: finalSkills,
        deadline_date: new Date(`${form.deadline_date}T23:59:00`).toISOString(),
      };
      const created = await api.createJob(payload);
      setJobs((prev) => [created, ...prev]);
      setStatusMessage(
        `Published "${created.title}" at ${created.company_name}. AI scanned all student & employee resumes and queued notifications for ${created.notified_candidates_count || 0} matching candidate(s) (delivered immediately & upon next login).`
      );
      setTab("listings");
      setForm({
        company_name: user.company_name || "",
        company_domain: user.company_website || "",
        logo_url: user.company_website ? `https://logo.clearbit.com/${user.company_website}` : "",
        company_overview: "",
        org_type: user.org_type || "corporate",
        title: "",
        domain: "Software/IT",
        opportunity_type: "Full-Time",
        work_mode: "Hybrid",
        location: "",
        experience_level: "Fresher / 0-1 yrs",
        compensation_display: "",
        min_package_lpa: "",
        description: "",
        deadline_date: DEFAULT_DEADLINE,
        hr_contact_email: user.email || "",
      });
      setSkills([]);
      setSkillInput("");
    } catch (err) {
      setError(err.message || "Could not publish listing");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteJob(jobId) {
    try {
      await api.deleteJob(jobId);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setApplications((prev) => prev.filter((a) => a.job_id !== jobId));
    } catch (err) {
      setError(err.message || "Could not delete listing");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#0F172A]">
              {user.org_type === "college" ? "College Placement & Hackathon Hub" : "Recruiter Talent Hub"}
            </h1>
            {user.is_verified && !user.is_suspicious ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                {user.org_type === "college" ? "AI-Verified College" : "AI-Verified Corporate Recruiter"} • {user.ai_trust_score ?? 94}/100
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                AI Flagged Suspicious • Posting Blocked
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {user.company_name} ({user.email}) • {user.ai_verification_notes || "Inbuilt AI Trust Guard active"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("applicants")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "applicants"
                ? "bg-[#0F172A] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Applicants ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("post")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "post"
                ? "bg-[#0D9488] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Post Role / Hackathon
          </button>
          <button
            type="button"
            onClick={() => setTab("listings")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "listings"
                ? "bg-[#0F172A] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            My Listings ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("safety")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === "safety"
                ? "bg-amber-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Trust & Safety ({safetyJobs.length})
          </button>
        </div>
      </div>

      {(user.is_suspicious || !user.is_verified) && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-5 space-y-1.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-rose-950">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            Inbuilt AI Trust Guard: Account Flagged as Suspicious
          </h2>
          <p className="text-xs text-rose-900">
            {user.ai_verification_notes || "Our inbuilt AI verification engine flagged suspicious signals on this account. Publishing jobs, hackathons, or internships is blocked to protect candidates."}
          </p>
        </div>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
      >
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[260px]">
          <span className="text-xs font-bold text-slate-700">
            Corporate CIN / LinkedIn URL:
          </span>
          <input
            type="text"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://www.linkedin.com/company/... or CIN"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#0D9488]"
          />
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488]"
        >
          {savingProfile ? "Saving..." : "Update Verification Link"}
        </button>
      </form>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {tab === "applicants" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs font-semibold text-slate-600">
              Applicants are automatically ranked highest-to-lowest by AI Match Score.
            </p>
            <select
              value={selectedJobFilter}
              onChange={(e) => {
                setSelectedJobFilter(e.target.value);
                loadHrData(e.target.value);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0D9488]"
            >
              <option value="">All My Postings</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.company_name} — {j.title}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              Loading applicants...
            </div>
          ) : applications.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-[#0F172A]">No applicants yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Candidates who apply to your postings will appear here ranked by AI match score.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#0F172A]">{app.candidate_name}</h3>
                        <span
                          className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-bold ${getMatchBadgeStyle(
                            app.match_score
                          )}`}
                        >
                          {Math.round(app.match_score)}% AI Match
                        </span>
                        {app.ats_score !== null && app.ats_score !== undefined && (
                          <span className="tabular-nums rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            ATS {app.ats_score}/100
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {app.candidate_email} {app.applicant_phone ? `• ${app.applicant_phone}` : ""} • Applied for{" "}
                        <span className="font-semibold text-[#0F172A]">
                          {app.job_title} ({app.company_name})
                        </span>
                      </p>
                      {app.education_branch && (
                        <p className="text-xs text-slate-600">
                          Education: <span className="font-medium">{app.education_branch}</span>
                          {app.experience_level ? ` • ${app.experience_level}` : ""}
                          {app.portfolio_url && (
                            <>
                              {" "}
                              •{" "}
                              <a
                                href={app.portfolio_url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#0D9488] hover:underline"
                              >
                                Portfolio / Link
                              </a>
                            </>
                          )}
                        </p>
                      )}
                      {app.cover_note && (
                        <p className="mt-1 text-xs italic text-slate-600">“{app.cover_note}”</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {app.resume_id && (
                        <button
                          type="button"
                          onClick={() =>
                            api.downloadResumeBlob(app.resume_id, app.resume_filename || "resume.pdf")
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download Resume
                        </button>
                      )}

                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold outline-none ${getStatusBadgeStyle(
                          app.status
                        )}`}
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "post" && (
        <form
          onSubmit={handleCreateJob}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-6"
        >
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Post Job, Internship, or Hackathon
            </h2>
            <p className="text-xs text-slate-500">
              Every listing automatically attaches your verified company/college logo and notifies domain-matched candidates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company / College Name *
              </label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="e.g., Razorpay or IIT Bombay"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Official Website Domain (Auto-fetches Logo) *
              </label>
              <input
                type="text"
                required
                value={form.company_domain}
                onChange={(e) => setForm({ ...form, company_domain: e.target.value })}
                placeholder="e.g., razorpay.com or iitb.ac.in"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company Logo Preview & Custom URL
              </label>
              <div className="flex items-center gap-2.5">
                <CompanyLogo
                  name={form.company_name || "Co"}
                  logoUrl={form.logo_url}
                  companyDomain={form.company_domain}
                  size="sm"
                />
                <input
                  type="url"
                  value={form.logo_url}
                  onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                  placeholder="https://logo.clearbit.com/..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0D9488]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Company / College Overview *
            </label>
            <textarea
              required
              rows={2}
              minLength={10}
              value={form.company_overview}
              onChange={(e) => setForm({ ...form, company_overview: e.target.value })}
              placeholder="Brief overview of the organization, mission, and culture..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Role / Hackathon Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Backend Engineer or National AI Hackathon"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Domain Category *</label>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                {DOMAIN_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Opportunity Type *</label>
              <select
                value={form.opportunity_type}
                onChange={(e) => setForm({ ...form, opportunity_type: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                {OPPORTUNITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Work Mode *</label>
              <select
                value={form.work_mode}
                onChange={(e) => setForm({ ...form, work_mode: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Location *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Bengaluru, India"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Experience Required *</label>
              <select
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                {EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                CTC / Stipend / Prize Pool *
              </label>
              <input
                type="text"
                required
                value={form.compensation_display}
                onChange={(e) => setForm({ ...form, compensation_display: e.target.value })}
                placeholder="e.g., ₹12–16 LPA or ₹3,00,000 Prize"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Min Annual Package (LPA Equivalent)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.min_package_lpa}
                onChange={(e) => setForm({ ...form, min_package_lpa: e.target.value })}
                placeholder="e.g., 12"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Application Deadline Date *
              </label>
              <input
                type="date"
                required
                value={form.deadline_date}
                onChange={(e) => setForm({ ...form, deadline_date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {user.org_type === "college"
                  ? "Official College Contact Email (.edu / .ac.in) *"
                  : "Public Corporate HR Contact Email *"}
              </label>
              <input
                type="email"
                required
                value={form.hr_contact_email}
                onChange={(e) => setForm({ ...form, hr_contact_email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Required Skills Tags * (Press Enter or comma to add)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill(skillInput);
                    }
                  }}
                  placeholder="e.g., Python, FastAPI, Docker, SQL"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                />
                <button
                  type="button"
                  onClick={() => addSkill(skillInput)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Add
                </button>
              </div>
              {skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-900"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                        className="text-teal-700 hover:text-teal-950"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Detailed Job / Hackathon Description *
            </label>
            <textarea
              required
              minLength={20}
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe responsibilities, eligibility, evaluation criteria, and deliverables..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || user.is_suspicious || !user.is_verified}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting
                ? "Running AI Safety Scan & Publishing..."
                : user.is_suspicious || !user.is_verified
                ? "Blocked by AI Trust Guard"
                : "Publish Verified Listing"}
            </button>
          </div>
        </form>
      )}

      {tab === "listings" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CompanyLogo
                      name={job.company_name}
                      logoUrl={job.logo_url}
                      companyDomain={job.company_domain}
                      size="md"
                    />
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {job.company_name} • {job.domain}
                      </p>
                      <h3 className="text-sm font-bold text-[#0F172A]">{job.title}</h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete listing"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">{job.opportunity_type}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">{job.work_mode}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {job.location}
                  </span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {job.compensation_display}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Mail className="h-3.5 w-3.5" />
                  {job.hr_contact_email}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "safety" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Trust & Safety Monitor (Unverified & Flagged Listings)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Listings from unverified recruiters or those receiving community flags are surfaced here. Any listing reaching 3+ flags is automatically hidden from candidate feeds.
            </p>
          </div>
          {safetyJobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl border border-amber-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <CompanyLogo
                  name={job.company_name}
                  logoUrl={job.logo_url}
                  companyDomain={job.company_domain}
                  size="sm"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0F172A]">{job.title}</span>
                    {!job.hr_is_verified && (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Unverified HR
                      </span>
                    )}
                    {job.is_hidden && (
                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        Auto-Hidden (3+ Flags)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {job.company_name} • {job.hr_contact_email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-bold text-rose-700">
                  <Flag className="h-3.5 w-3.5" />
                  {job.flag_count} Flags
                </span>
                {job.hr_linkedin_or_cin_url && (
                  <a
                    href={job.hr_linkedin_or_cin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline"
                  >
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
