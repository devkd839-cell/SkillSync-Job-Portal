import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  Flag,
  Mail,
  MapPin,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import { REPORT_REASONS, formatDeadlineLabel, getMatchBadgeStyle } from "../utils/formatters";

export default function JobDetailDrawer({
  job,
  user,
  resume,
  initialShowForm = false,
  onClose,
  onSubmitted,
  onToggleSave,
  onJobReported,
}) {
  const [copied, setCopied] = useState(false);
  const [showForm, setShowForm] = useState(initialShowForm);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reportMessage, setReportMessage] = useState("");

  const [form, setForm] = useState({
    applicant_name: "",
    applicant_email: "",
    applicant_phone: "",
    applicant_type: "student",
    education_branch: "",
    experience_level: "Fresher / 0-1 yrs",
    skills_summary: "",
    portfolio_url: "",
    cover_note: "",
  });

  useEffect(() => {
    setShowForm(initialShowForm);
    setShowConfirmModal(false);
    setFormError("");
    setShowReportBox(false);
    setReportMessage("");

    if (resume) {
      setForm({
        applicant_name: user?.full_name || "",
        applicant_email: user?.email || "",
        applicant_phone: resume.phone || "",
        applicant_type: user?.candidate_type || "student",
        education_branch: resume.education_branch || "",
        experience_level: resume.experience_level || "Fresher / 0-1 yrs",
        skills_summary: (resume.extracted_skills || []).join(", "),
        portfolio_url: (resume.links && resume.links[0]) || "",
        cover_note: "",
      });
    } else {
      setForm({
        applicant_name: user?.full_name || "",
        applicant_email: user?.email || "",
        applicant_phone: "",
        applicant_type: user?.candidate_type || "student",
        education_branch: "",
        experience_level: "Fresher / 0-1 yrs",
        skills_summary: "",
        portfolio_url: "",
        cover_note: "",
      });
    }
  }, [job?.id, resume, user, initialShowForm]);

  if (!job) return null;

  const matchBadgeClass = getMatchBadgeStyle(job.match_score);

  function handleCopy() {
    navigator.clipboard.writeText(job.hr_contact_email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleOpenConfirm(e) {
    e.preventDefault();
    setFormError("");
    if (!form.applicant_name.trim() || !form.applicant_email.trim() || !form.applicant_phone.trim()) {
      setFormError("Please fill in your Full Name, Email, and Phone Number.");
      return;
    }
    if (!form.education_branch.trim() || !form.skills_summary.trim()) {
      setFormError("Please fill in your Education/Branch and Key Skills.");
      return;
    }
    setShowConfirmModal(true);
  }

  async function handleConfirmSubmit() {
    setSubmitting(true);
    setFormError("");
    try {
      const app = await api.applyToJob({
        job_id: job.id,
        ...form,
      });
      setShowConfirmModal(false);
      onSubmitted(job.id, app);
    } catch (err) {
      setShowConfirmModal(false);
      setFormError(err.message || "Could not submit application");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    setReporting(true);
    setReportMessage("");
    try {
      const res = await api.reportJob(job.id, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportMessage(res.message);
      setShowReportBox(false);
      onJobReported(job.id, res);
    } catch (err) {
      setReportMessage(err.message || "Could not submit report");
    } finally {
      setReporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div
        className="h-full w-full max-w-2xl overflow-y-auto bg-white shadow-2xl border-l border-slate-200 flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-xs">
            <div className="flex items-center gap-3 min-w-0">
              <CompanyLogo
                name={job.company_name}
                logoUrl={job.logo_url}
                companyDomain={job.company_domain}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-xs font-semibold text-slate-500">
                    {job.company_name} • {job.domain}
                  </p>
                  {job.hr_is_verified ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      <ShieldCheck className="h-3 w-3 text-[#0D9488]" />
                      {job.hr_org_type === "college" ? "Verified College" : "Verified Corporate Recruiter"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <ShieldAlert className="h-3 w-3 text-[#D97706]" />
                      Unverified Recruiter
                    </span>
                  )}
                </div>
                <h2 className="truncate text-base font-bold text-[#0F172A]">{job.title}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              {job.match_score !== null && job.match_score !== undefined && (
                <span
                  className={`tabular-nums rounded-full border px-3 py-1 text-xs font-bold ${matchBadgeClass}`}
                >
                  {Math.round(job.match_score)}% AI Match
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#D97706]">
                <Clock className="h-3.5 w-3.5" />
                {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                {job.opportunity_type}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                {job.work_mode}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  CTC / Compensation
                </p>
                <p className="mt-1 text-sm font-bold text-[#0F172A] tabular-nums">
                  {job.compensation_display}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Location
                </p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#0F172A]">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {job.location}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Experience
                </p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#0F172A]">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {job.experience_level}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Direct HR / Coordinator Contact
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <Mail className="h-4 w-4 text-[#0D9488]" />
                    <span>{job.hr_contact_email}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#0D9488]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy Email"}
                  </button>
                  {job.hr_linkedin_or_cin_url && (
                    <a
                      href={job.hr_linkedin_or_cin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                    >
                      Verify on LinkedIn
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#0F172A]">Company / Institution Overview</h3>
              <p className="text-sm leading-relaxed text-slate-600">{job.company_overview}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#0F172A]">Complete Job Description (JD)</h3>
              <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                {job.description}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">Skill-Gap Analyzer</h3>
                {!resume && (
                  <span className="text-xs font-medium text-amber-700">
                    Upload a resume to auto-compare skills
                  </span>
                )}
              </div>

              {resume ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-teal-200/80 bg-teal-50/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                      <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                      Skills You Have ({job.matched_skills.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {job.matched_skills.length > 0 ? (
                        job.matched_skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-teal-200 bg-teal-100/70 px-2.5 py-0.5 text-xs font-semibold text-teal-900"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">No overlapping keywords detected yet.</span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <AlertCircle className="h-4 w-4 text-[#D97706]" />
                      Missing Skills to Learn ({job.missing_skills.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {job.missing_skills.length > 0 ? (
                        job.missing_skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-amber-200 bg-amber-100/70 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs font-medium text-teal-800">
                          All required skills covered!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {job.required_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {showForm && !job.is_applied && (
              <form
                onSubmit={handleOpenConfirm}
                className="rounded-xl border-2 border-[#0D9488]/30 bg-[#F8FAFC] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Candidate Application Form
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {resume
                        ? `Auto-filled from your uploaded resume (${resume.filename}). Review and edit if needed.`
                        : "No resume uploaded previously — please fill in your candidate details manually."}
                    </p>
                  </div>
                  {resume && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#0D9488]" />
                      Auto-Filled
                    </span>
                  )}
                </div>

                {formError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.applicant_name}
                      onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={form.applicant_email}
                      onChange={(e) => setForm({ ...form, applicant_email: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number *</label>
                    <input
                      type="text"
                      required
                      value={form.applicant_phone}
                      onChange={(e) => setForm({ ...form, applicant_phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Applicant Status *</label>
                    <select
                      value={form.applicant_type}
                      onChange={(e) => setForm({ ...form, applicant_type: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#0D9488]"
                    >
                      <option value="student">Student / Fresher</option>
                      <option value="employee">Working Employee</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Education / Degree & Branch *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.education_branch}
                      onChange={(e) => setForm({ ...form, education_branch: e.target.value })}
                      placeholder="e.g., B.Tech Computer Science / B.Com / B.Sc"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Experience Level *
                    </label>
                    <select
                      value={form.experience_level}
                      onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#0D9488]"
                    >
                      <option value="Fresher / 0-1 yrs">Fresher / 0-1 yrs</option>
                      <option value="1-3 yrs">1-3 yrs</option>
                      <option value="3+ yrs">3+ yrs</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Key Skills (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.skills_summary}
                    onChange={(e) => setForm({ ...form, skills_summary: e.target.value })}
                    placeholder="e.g., Python, React, SQL, FastAPI"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    GitHub / LinkedIn / Portfolio URL
                  </label>
                  <input
                    type="text"
                    value={form.portfolio_url}
                    onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                    placeholder="https://github.com/username or https://linkedin.com/in/username"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Why are you a strong fit? (Cover Note)
                  </label>
                  <textarea
                    rows={2}
                    value={form.cover_note}
                    onChange={(e) => setForm({ ...form, cover_note: e.target.value })}
                    placeholder="Briefly highlight relevant projects, internships, or availability..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#0D9488]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Hide Form
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Application
                  </button>
                </div>
              </form>
            )}

            <div className="border-t border-slate-100 pt-4">
              {reportMessage && (
                <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  {reportMessage}
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Trust & Safety • {job.flag_count || 0} community {job.flag_count === 1 ? "flag" : "flags"} (auto-hidden at 3)
                </span>
                <button
                  type="button"
                  disabled={job.is_flagged_by_me}
                  onClick={() => setShowReportBox((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {job.is_flagged_by_me ? "Reported by you" : "Report Suspicious Listing"}
                </button>
              </div>

              {showReportBox && (
                <form
                  onSubmit={handleReportSubmit}
                  className="mt-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-3"
                >
                  <p className="text-xs font-bold text-rose-900">
                    Flag suspicious or fraudulent listing
                  </p>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Optional details (e.g., asked for ₹1500 registration fee)..."
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportBox(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reporting}
                      className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      {reporting ? "Reporting..." : "Confirm Report"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              job.is_saved
                ? "border-teal-200 bg-teal-50 text-[#0D9488]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${job.is_saved ? "fill-current" : ""}`} />
            {job.is_saved ? "Saved" : "Save Role"}
          </button>

          {job.is_applied ? (
            <span className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-5 py-2 text-xs font-bold text-teal-800">
              <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
              Applied ({job.application_status})
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              <Send className="h-4 w-4" />
              {showForm ? "Fill Form Above to Submit" : "Apply — Open Application Form"}
            </button>
          )}
        </div>
      </div>

      {showConfirmModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[#0D9488]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Are you sure you want to submit this form?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Your application for <span className="font-bold text-[#0F172A]">{job.title}</span> at{" "}
                  <span className="font-bold text-[#0F172A]">{job.company_name}</span> ({job.compensation_display}) will be sent to the verified recruiter.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs space-y-1">
              <p>
                <span className="font-semibold text-slate-500">Applicant:</span>{" "}
                <span className="font-bold text-[#0F172A]">{form.applicant_name}</span> ({form.applicant_email})
              </p>
              <p>
                <span className="font-semibold text-slate-500">Phone:</span> {form.applicant_phone}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Education:</span> {form.education_branch}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Resume:</span>{" "}
                {resume ? resume.filename : "Manual Application Form (No file attached)"}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel / Review Form
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Submitting..." : "Yes, Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
