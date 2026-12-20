import { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  Flag,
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
import TrustBreakdownPanel from "./TrustBreakdownPanel";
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

export default function HrPortal({ user, onUserUpdated }) {
  const [tab, setTab] = useState("applicants");
  const [jobs, setJobs] = useState([]);
  const [safetyJobs, setSafetyJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJobFilter, setSelectedJobFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedin_or_cin_url || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [showOrgTrustBreakdown, setShowOrgTrustBreakdown] = useState(false);
  const [expandedJobTrustId, setExpandedJobTrustId] = useState(null);

  const [preflightResult, setPreflightResult] = useState(null);
  const [runningPreflight, setRunningPreflight] = useState(false);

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
      setError(err.message || "Failed to load recruiter workspace");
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

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    try {
      const updated = await api.updateHrProfile({ linkedin_or_cin_url: linkedinUrl });
      onUserUpdated(updated);
      setStatusMessage("Updated verification link successfully.");
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStatusChange(appId, nextStatus) {
    try {
      const updated = await api.updateApplicationStatus(appId, nextStatus);
      setApplications((prev) => prev.map((a) => (a.id === appId ? updated : a)));
      setStatusMessage(`Updated ${updated.candidate_name} to ${nextStatus}`);
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update status");
    }
  }

  async function handleRunPreflight() {
    setError("");
    setRunningPreflight(true);
    const finalSkills =
      skills.length > 0 ? skills : skillInput.split(",").map((s) => s.trim()).filter(Boolean);
    try {
      const res = await api.preflightJob({
        company_name: form.company_name,
        company_domain: form.company_domain,
        company_overview: form.company_overview,
        title: form.title,
        domain: form.domain,
        compensation_display: form.compensation_display,
        description: form.description,
        required_skills: finalSkills,
        hr_contact_email: form.hr_contact_email,
      });
      setPreflightResult(res);
    } catch (err) {
      setError(err.message || "Could not run pre-flight trust scan");
    } finally {
      setRunningPreflight(false);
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
        `Published "${created.title}" at ${created.company_name}. Notified ${created.notified_candidates_count || 0} matching candidate(s).`
      );
      setTab("listings");
      setPreflightResult(null);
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

  const inputCls =
    "w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white";

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917]">
              {user.org_type === "college" ? "College Placement Hub" : "Recruiter Hub"}
            </h1>
            {user.is_verified && !user.is_suspicious ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-0.5 text-xs font-bold text-[#0F5C4D]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified • {user.ai_trust_score ?? 94}/100
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" />
                Flagged • Posting Paused
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#57534E] break-words">
            {user.company_name} ({user.email}) • {user.ai_verification_notes || "Verified organization"}
          </p>
          <p className="mt-1 font-hand text-lg font-semibold text-[#C2593B]">
            Connecting you with great talent, thoughtfully.
          </p>
          {user.trust_breakdown && (
            <button
              type="button"
              onClick={() => setShowOrgTrustBreakdown((prev) => !prev)}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] hover:border-[#0F5C4D]/50"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {showOrgTrustBreakdown ? "Hide Trust Audit" : "Inspect Trust Breakdown"}
              {showOrgTrustBreakdown ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:flex-wrap lg:pb-0">
          {[
            { id: "applicants", label: `Applicants (${applications.length})`, icon: Users },
            { id: "post", label: "Post Role", icon: Plus },
            { id: "listings", label: `My Listings (${jobs.length})`, icon: Briefcase },
            { id: "safety", label: `Safety (${safetyJobs.length})`, icon: ShieldAlert },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`btn-press shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#0F5C4D] text-white shadow-xs"
                    : "border border-[#E6E2DA] bg-[#FAF9F6] text-[#44403C] hover:border-[#0F5C4D]/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {(user.is_suspicious || !user.is_verified) && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 space-y-1.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-rose-800">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            Account paused for verification
          </h2>
          <p className="text-xs text-rose-700">
            {user.ai_verification_notes || "Publishing roles is paused to protect candidates until verification completes."}
          </p>
        </div>
      )}

      {showOrgTrustBreakdown && user.trust_breakdown && (
        <TrustBreakdownPanel
          trustBreakdown={user.trust_breakdown}
          title="Organization Verification Breakdown"
        />
      )}

      <form
        onSubmit={handleSaveProfile}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E6E2DA] bg-white px-4 py-3 shadow-soft"
      >
        <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-bold text-[#44403C] shrink-0">
            CIN / LinkedIn URL:
          </span>
          <input
            type="text"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://www.linkedin.com/company/... or CIN"
            className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917] outline-none focus:border-[#0F5C4D] focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="btn-press rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-4 py-2 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8] shrink-0"
        >
          {savingProfile ? "Saving..." : "Update Link"}
        </button>
      </form>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#C1DDD4] bg-[#EAF4F1] px-4 py-3 text-xs font-semibold text-[#0F5C4D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {tab === "applicants" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E2DA] bg-white px-4 py-3 shadow-soft">
            <p className="text-xs font-medium text-[#57534E]">
              Ranked automatically by candidate match score.
            </p>
            <select
              value={selectedJobFilter}
              onChange={(e) => {
                setSelectedJobFilter(e.target.value);
                loadHrData(e.target.value);
              }}
              className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#1C1917] outline-none focus:border-[#0F5C4D]"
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
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
              Loading applicants...
            </div>
          ) : applications.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-12 text-center shadow-soft">
              <Users className="mx-auto h-8 w-8 text-[#A8A29E]" />
              <p className="mt-2 font-display text-lg font-semibold text-[#1C1917]">No applicants yet</p>
              <p className="mt-1 text-xs text-[#78716C]">
                Candidates who apply will appear here ranked by fit.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="card-warm rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#1C1917]">{app.candidate_name}</h3>
                        <span
                          className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-bold ${getMatchBadgeStyle(
                            app.match_score
                          )}`}
                        >
                          {Math.round(app.match_score)}% Match
                        </span>
                        {app.ats_score !== null && app.ats_score !== undefined && (
                          <span className="tabular-nums rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-semibold text-[#57534E]">
                            ATS {app.ats_score}/100
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#57534E] break-words">
                        {app.candidate_email} {app.applicant_phone ? `• ${app.applicant_phone}` : ""} •{" "}
                        <span className="font-semibold text-[#1C1917]">
                          {app.job_title}
                        </span>
                      </p>
                      {app.education_branch && (
                        <p className="text-xs text-[#57534E]">
                          {app.education_branch}
                          {app.experience_level ? ` • ${app.experience_level}` : ""}
                          {app.portfolio_url && (
                            <>
                              {" "}•{" "}
                              <a
                                href={app.portfolio_url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#0F5C4D] hover:underline"
                              >
                                Portfolio
                              </a>
                            </>
                          )}
                        </p>
                      )}
                      {app.cover_note && (
                        <p className="mt-1 text-xs italic text-[#78716C]">“{app.cover_note}”</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {app.resume_id && (
                        <button
                          type="button"
                          onClick={() =>
                            api.downloadResumeBlob(app.resume_id, app.resume_filename || "resume.pdf")
                          }
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#44403C] hover:border-[#0F5C4D]"
                        >
                          <Download className="h-3.5 w-3.5 text-[#0F5C4D]" />
                          Resume
                        </button>
                      )}

                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${getStatusBadgeStyle(
                          app.status
                        )}`}
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-[#1C1917]">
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
          className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-7 shadow-soft space-y-6"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">
              Post a Job, Internship, or Hackathon
            </h2>
            <p className="mt-0.5 text-sm text-[#57534E]">
              Run a quick pre-flight check to estimate candidate reach before publishing.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Company / College Name *
              </label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="e.g., Razorpay or IIT Bombay"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Official Domain (auto-fetches logo) *
              </label>
              <input
                type="text"
                required
                value={form.company_domain}
                onChange={(e) => setForm({ ...form, company_domain: e.target.value })}
                placeholder="e.g., razorpay.com"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Logo Preview & URL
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
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
              Organization Overview *
            </label>
            <textarea
              required
              rows={2}
              minLength={10}
              value={form.company_overview}
              onChange={(e) => setForm({ ...form, company_overview: e.target.value })}
              placeholder="Brief overview of the team, mission, and culture..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Role Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Backend Engineer"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Field *</label>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className={inputCls}
              >
                {DOMAIN_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Type *</label>
              <select
                value={form.opportunity_type}
                onChange={(e) => setForm({ ...form, opportunity_type: e.target.value })}
                className={inputCls}
              >
                {OPPORTUNITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Work Mode *</label>
              <select
                value={form.work_mode}
                onChange={(e) => setForm({ ...form, work_mode: e.target.value })}
                className={inputCls}
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Location *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Bengaluru, India"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">Experience *</label>
              <select
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className={inputCls}
              >
                {EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                CTC / Stipend / Prize *
              </label>
              <input
                type="text"
                required
                value={form.compensation_display}
                onChange={(e) => setForm({ ...form, compensation_display: e.target.value })}
                placeholder="e.g., ₹12–16 LPA"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Min Annual Package (LPA)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.min_package_lpa}
                onChange={(e) => setForm({ ...form, min_package_lpa: e.target.value })}
                placeholder="e.g., 12"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Deadline Date *
              </label>
              <input
                type="date"
                required
                value={form.deadline_date}
                onChange={(e) => setForm({ ...form, deadline_date: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Official Contact Email *
              </label>
              <input
                type="email"
                required
                value={form.hr_contact_email}
                onChange={(e) => setForm({ ...form, hr_contact_email: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                Required Skills * (Enter or comma)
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
                  placeholder="e.g., Python, React, SQL"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => addSkill(skillInput)}
                  className="btn-press rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-4 py-2 text-xs font-semibold text-[#0F5C4D]"
                >
                  Add
                </button>
              </div>
              {skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-0.5 text-xs font-semibold text-[#0F5C4D]"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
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
            <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
              Detailed Description *
            </label>
            <textarea
              required
              minLength={20}
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe responsibilities, eligibility, and deliverables..."
              className={inputCls}
            />
          </div>

          {preflightResult && (
            <div className="space-y-3 rounded-2xl border border-[#C1DDD4] bg-[#EAF4F1]/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-bold ${
                    preflightResult.is_publishable ? "text-[#0F5C4D]" : "text-rose-700"
                  }`}
                >
                  Pre-Flight: {preflightResult.is_publishable ? "Ready to Publish" : "Blocked by Safety Guard"}
                </span>
                <span className="rounded-full bg-white border border-[#C1DDD4] px-2.5 py-0.5 font-bold text-[#0F5C4D]">
                  Est. Reach: {preflightResult.estimated_matched_candidates} matched candidates
                </span>
              </div>
              <TrustBreakdownPanel
                trustBreakdown={preflightResult.trust_breakdown}
                title="Pre-Flight Verification Simulation"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleRunPreflight}
              disabled={runningPreflight}
              className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#0F5C4D]"
            >
              <Cpu className="h-4 w-4 text-[#0F5C4D]" />
              {runningPreflight ? "Scanning..." : "Pre-Flight Check"}
            </button>
            <button
              type="submit"
              disabled={submitting || user.is_suspicious || !user.is_verified}
              className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting
                ? "Publishing..."
                : user.is_suspicious || !user.is_verified
                ? "Account Paused"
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
              className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft flex flex-col justify-between gap-4"
            >
              <div>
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
                        {job.company_name} • {job.domain}
                      </p>
                      <h3 className="truncate text-sm font-bold text-[#1C1917]">{job.title}</h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job.id)}
                    className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-2 text-[#78716C] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete listing"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                  <span className="rounded-lg bg-[#EAF4F1] px-2 py-0.5 font-semibold text-[#0F5C4D]">
                    {job.opportunity_type}
                  </span>
                  <span className="rounded-lg bg-[#F3F0EA] px-2 py-0.5 font-medium">{job.work_mode}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {job.location}
                  </span>
                  <span className="tabular-nums font-bold text-[#1C1917]">
                    {job.compensation_display}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE6] pt-3 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-[#B34E31]">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
                </span>
                <div className="flex items-center gap-3">
                  {job.trust_breakdown && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedJobTrustId((prev) => (prev === job.id ? null : job.id))
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {expandedJobTrustId === job.id ? "Hide Audit" : "Trust Audit"}
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#78716C] truncate max-w-[170px]">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {job.hr_contact_email}
                  </span>
                </div>
              </div>
              {expandedJobTrustId === job.id && job.trust_breakdown && (
                <TrustBreakdownPanel trustBreakdown={job.trust_breakdown} />
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "safety" && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft">
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              Trust & Safety Monitor
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Unverified or community-flagged postings are listed here. Posts reaching 3+ flags are automatically hidden.
            </p>
          </div>
          {safetyJobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <CompanyLogo
                    name={job.company_name}
                    logoUrl={job.logo_url}
                    companyDomain={job.company_domain}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#1C1917]">{job.title}</span>
                      {!job.hr_is_verified && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Unverified HR
                        </span>
                      )}
                      {job.is_hidden && (
                        <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Auto-Hidden
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#78716C]">
                      {job.company_name} • {job.hr_contact_email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {job.trust_breakdown && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedJobTrustId((prev) =>
                          prev === `safety-${job.id}` ? null : `safety-${job.id}`
                        )
                      }
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1.5 font-semibold text-[#0F5C4D]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {expandedJobTrustId === `safety-${job.id}` ? "Hide" : "Audit"}
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700">
                    <Flag className="h-3.5 w-3.5" />
                    {job.flag_count}
                  </span>
                  {job.hr_linkedin_or_cin_url && (
                    <a
                      href={job.hr_linkedin_or_cin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline"
                    >
                      LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              {expandedJobTrustId === `safety-${job.id}` && job.trust_breakdown && (
                <TrustBreakdownPanel trustBreakdown={job.trust_breakdown} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
