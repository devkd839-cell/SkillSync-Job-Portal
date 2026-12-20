import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Cpu,
  ExternalLink,
  EyeOff,
  FileCheck2,
  Flag,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wand2,
  X,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import TrustBreakdownPanel from "./TrustBreakdownPanel";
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
  onAskCoordinator,
  onApplySkillsToResume,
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

  const [detailedJob, setDetailedJob] = useState(job);
  const [blindMode, setBlindMode] = useState(false);
  const [loadingBlind, setLoadingBlind] = useState(false);
  const [showTrustPanel, setShowTrustPanel] = useState(false);

  const [simulatedSkills, setSimulatedSkills] = useState([]);
  const [interviewPrep, setInterviewPrep] = useState(null);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [prepError, setPrepError] = useState("");
  const formRef = useRef(null);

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
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    setShowForm(initialShowForm);
    setShowConfirmModal(false);
    setFormError("");
    setShowReportBox(false);
    setReportMessage("");
    setDetailedJob(job);
    setBlindMode(false);
    setShowTrustPanel(false);
    setSimulatedSkills([]);
    setInterviewPrep(null);
    setPrepError("");

    if (job?.id) {
      api
        .getJob(job.id, false)
        .then((fresh) => setDetailedJob(fresh))
        .catch(() => {});
    }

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

  const activeJob = detailedJob && detailedJob.id === job.id ? detailedJob : job;
  const matchBadgeClass = getMatchBadgeStyle(activeJob.match_score);

  const upliftMap = new Map(
    (activeJob.counterfactual_uplifts || []).map((cf) => [cf.skill, cf.score_delta])
  );
  const simulatedDelta = Number(
    simulatedSkills
      .reduce((acc, sk) => acc + (upliftMap.get(sk) || 2.5), 0)
      .toFixed(1)
  );
  const baseMatch = activeJob.match_score ?? 0;
  const projectedSimScore = Number(Math.min(98, baseMatch + simulatedDelta).toFixed(1));

  function toggleSimSkill(skill) {
    setSimulatedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  }

  async function handleToggleBlindMode() {
    const next = !blindMode;
    setBlindMode(next);
    setLoadingBlind(true);
    try {
      const refreshed = await api.getJob(job.id, next);
      setDetailedJob(refreshed);
    } catch {
      setBlindMode(!next);
    } finally {
      setLoadingBlind(false);
    }
  }

  async function handleLoadInterviewPrep() {
    setPrepError("");
    setLoadingPrep(true);
    try {
      const prep = await api.getInterviewPrep(activeJob.id);
      setInterviewPrep(prep);
    } catch (err) {
      setPrepError(err.message || "Could not generate interview prep");
    } finally {
      setLoadingPrep(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(activeJob.hr_contact_email);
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
        job_id: activeJob.id,
        ...form,
      });
      setShowConfirmModal(false);
      onSubmitted(activeJob.id, app);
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
      const res = await api.reportJob(activeJob.id, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportMessage(res.message);
      setShowReportBox(false);
      onJobReported(activeJob.id, res);
    } catch (err) {
      setReportMessage(err.message || "Could not submit report");
    } finally {
      setReporting(false);
    }
  }

  const fieldCls =
    "w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2.5 text-sm sm:text-xs font-medium text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/40 backdrop-blur-xs animate-fade-in">
      <div
        className="h-[100dvh] w-full max-w-2xl overflow-y-auto bg-[#FAF9F6] text-[#1C1917] shadow-float sm:border-l sm:border-[#E6E2DA] flex flex-col justify-between animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E6E2DA] bg-white/95 px-4 py-3.5 sm:px-6 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              <CompanyLogo
                name={activeJob.company_name}
                logoUrl={activeJob.logo_url}
                companyDomain={activeJob.company_domain}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-xs font-semibold text-[#78716C]">
                    {activeJob.company_name} • {activeJob.domain}
                  </p>
                  {activeJob.hr_is_verified ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                      <ShieldCheck className="h-3 w-3" />
                      {activeJob.hr_org_type === "college" ? "Verified College" : "Verified"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      <ShieldAlert className="h-3 w-3" />
                      Unverified
                    </span>
                  )}
                </div>
                <h2 className="truncate font-display text-base sm:text-lg font-semibold text-[#1C1917]">
                  {activeJob.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-2 text-[#57534E] transition hover:bg-[#F3F0EA] hover:text-[#1C1917]"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {activeJob.match_score !== null && activeJob.match_score !== undefined && (
                <span
                  className={`tabular-nums rounded-full border px-3 py-1 text-xs font-bold ${matchBadgeClass}`}
                >
                  {Math.round(activeJob.match_score)}% Match
                </span>
              )}
              {blindMode && activeJob.bias_delta !== null && activeJob.bias_delta !== undefined && (
                <span className="tabular-nums rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-1 text-[11px] font-bold text-[#0F5C4D]">
                  Blind Δ: {activeJob.bias_delta > 0 ? `+${activeJob.bias_delta}` : activeJob.bias_delta}%
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-[#F0CFC2] bg-[#FBF1EC] px-3 py-1 text-xs font-semibold text-[#B34E31]">
                <Clock className="h-3.5 w-3.5" />
                {formatDeadlineLabel(activeJob.deadline_date, activeJob.days_remaining)}
              </span>
              <span className="rounded-full border border-[#E6E2DA] bg-white px-3 py-1 text-xs font-medium text-[#57534E]">
                {activeJob.opportunity_type}
              </span>
              <span className="rounded-full border border-[#E6E2DA] bg-white px-3 py-1 text-xs font-medium text-[#57534E]">
                {activeJob.work_mode}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Compensation
                </p>
                <p className="mt-1 tabular-nums text-sm font-bold text-[#1C1917]">
                  {activeJob.compensation_display}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Location
                </p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#1C1917]">
                  <MapPin className="h-3.5 w-3.5 text-[#0F5C4D]" />
                  {activeJob.location}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Experience
                </p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#1C1917]">
                  <Briefcase className="h-3.5 w-3.5 text-[#0F5C4D]" />
                  {activeJob.experience_level}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Direct Recruiter Contact
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#1C1917] break-all">
                    <Mail className="h-4 w-4 shrink-0 text-[#0F5C4D]" />
                    <span>{activeJob.hr_contact_email}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#44403C] hover:border-[#0F5C4D]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#0F5C4D]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy Email"}
                </button>
                {activeJob.hr_linkedin_or_cin_url && (
                  <a
                    href={activeJob.hr_linkedin_or_cin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8]"
                  >
                    LinkedIn
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {onAskCoordinator && (
                  <button
                    type="button"
                    onClick={() => onAskCoordinator(activeJob)}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#0F5C4D]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#0F5C4D]" />
                    Ask Coordinator
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowTrustPanel((prev) => !prev)}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#57534E] hover:border-[#0F5C4D]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0F5C4D]" />
                  Trust Audit
                  {showTrustPanel ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {showTrustPanel && activeJob.trust_breakdown && (
                <div className="pt-1">
                  <TrustBreakdownPanel trustBreakdown={activeJob.trust_breakdown} />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  About the organization
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                  {activeJob.company_overview}
                </p>
              </div>
              <div className="border-t border-[#F0EDE6] pt-4">
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  Role description
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#44403C] whitespace-pre-line">
                  {activeJob.description}
                </p>
              </div>
            </div>

            {/* Match Breakdown & What-If Simulator */}
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  How well you match
                </h3>
                {resume ? (
                  <button
                    type="button"
                    onClick={handleToggleBlindMode}
                    disabled={loadingBlind}
                    className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      blindMode
                        ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                        : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/50"
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {loadingBlind ? "Checking..." : blindMode ? "Blind Mode: On" : "Blind Mode"}
                  </button>
                ) : (
                  <span className="text-xs font-medium text-[#78716C]">
                    Upload your resume to unlock match details
                  </span>
                )}
              </div>

              {resume && activeJob.match_breakdown && (
                <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                      <Cpu className="h-3.5 w-3.5 text-[#0F5C4D]" />
                      Score Breakdown
                    </span>
                    <span className="tabular-nums text-xs font-extrabold text-[#0F5C4D]">
                      Overall: {activeJob.match_breakdown.weighted_final_score}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: "Meaning & Context",
                        val: activeJob.match_breakdown.semantic_score,
                        wt: Math.round((activeJob.match_breakdown.weights_used?.semantic || 0.35) * 100),
                      },
                      {
                        label: "Exact Skills",
                        val: activeJob.match_breakdown.lexical_skill_score,
                        wt: Math.round((activeJob.match_breakdown.weights_used?.lexical || 0.45) * 100),
                      },
                      {
                        label: "Related Skills",
                        val: activeJob.match_breakdown.ontology_partial_score,
                        wt: Math.round((activeJob.match_breakdown.weights_used?.ontology || 0.2) * 100),
                      },
                    ].map((bar) => (
                      <div key={bar.label} className="rounded-xl border border-[#E6E2DA] bg-white p-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#57534E]">{bar.label}</span>
                          <span className="tabular-nums font-bold text-[#1C1917]">
                            {Math.round(bar.val)}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
                          <div
                            className="h-full rounded-full bg-[#0F5C4D] transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(4, bar.val))}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-[#A8A29E]">Weight: {bar.wt}%</p>
                      </div>
                    ))}
                  </div>

                  {blindMode && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-2 text-[11px] text-[#0F5C4D]">
                      <span>
                        Raw: <strong>{activeJob.raw_match_score}%</strong> • Blind:{" "}
                        <strong>{activeJob.blind_match_score}%</strong>
                      </span>
                      <span className="font-bold tabular-nums">
                        Drift Δ: {activeJob.bias_delta > 0 ? `+${activeJob.bias_delta}` : activeJob.bias_delta ?? 0}%
                      </span>
                    </div>
                  )}

                  {activeJob.missing_skills.length > 0 && (
                    <div className="space-y-2.5 border-t border-[#E6E2DA] pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F5C4D]">
                          <TrendingUp className="h-3.5 w-3.5" />
                          What-If Simulator (tap skills to test)
                        </p>
                        {simulatedSkills.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSimulatedSkills([])}
                            className="text-[11px] font-semibold text-[#78716C] hover:text-[#1C1917]"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {activeJob.missing_skills.map((skill) => {
                          const isSelected = simulatedSkills.includes(skill);
                          const delta = upliftMap.get(skill);
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => toggleSimSkill(skill)}
                              className={`btn-press rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                                isSelected
                                  ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                                  : "border-[#E6E2DA] bg-white text-[#44403C] hover:border-[#0F5C4D]"
                              }`}
                            >
                              {isSelected ? `✓ ${skill}` : `+ ${skill}`}
                              {delta ? ` (+${delta}%)` : ""}
                            </button>
                          );
                        })}
                      </div>

                      {simulatedSkills.length > 0 && (
                        <div className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#1C1917]">
                              Projected match: <strong>{Math.round(baseMatch)}%</strong> →{" "}
                              <strong className="text-[#0F5C4D]">{projectedSimScore}%</strong>{" "}
                              <span className="text-[#0F5C4D]">(+{simulatedDelta}%)</span>
                            </span>
                            {onApplySkillsToResume && (
                              <button
                                type="button"
                                onClick={() => onApplySkillsToResume(simulatedSkills)}
                                className="btn-press inline-flex items-center gap-1 rounded-lg bg-[#0F5C4D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B4A3E]"
                              >
                                <Wand2 className="h-3 w-3" />
                                Add to Resume
                              </button>
                            )}
                          </div>
                          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white">
                            <div
                              className="absolute inset-y-0 left-0 rounded-full bg-[#0F5C4D] transition-all duration-300"
                              style={{ width: `${Math.min(100, projectedSimScore)}%` }}
                            />
                            <div
                              className="absolute inset-y-0 left-0 rounded-full bg-[#68A899]"
                              style={{ width: `${Math.min(100, baseMatch)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {resume ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1]/50 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F5C4D]">
                      <CheckCircle2 className="h-4 w-4" />
                      Skills you have ({activeJob.matched_skills.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {activeJob.matched_skills.length > 0 ? (
                        activeJob.matched_skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-[#C1DDD4] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#0F5C4D]"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#78716C]">No overlapping keywords detected yet.</span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#F0CFC2] bg-[#FBF1EC]/60 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#B34E31]">
                      <AlertCircle className="h-4 w-4" />
                      Worth adding ({activeJob.missing_skills.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {activeJob.missing_skills.length > 0 ? (
                        activeJob.missing_skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-[#F0CFC2] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#B34E31]"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs font-medium text-[#0F5C4D]">
                          You cover all required skills!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {activeJob.required_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#44403C]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* AI Interview Prep */}
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[#1C1917]">
                    <GraduationCap className="h-5 w-5 text-[#0F5C4D]" />
                    Interview Prep & 7-Day Plan
                  </h3>
                  <p className="mt-0.5 text-xs text-[#78716C]">
                    Practice questions and a focused sprint tailored to this role.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadInterviewPrep}
                  disabled={loadingPrep}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {loadingPrep ? "Preparing..." : interviewPrep ? "Refresh Plan" : "Generate Prep"}
                </button>
              </div>

              {prepError && <p className="text-xs font-semibold text-rose-700">{prepError}</p>}

              {interviewPrep && (
                <div className="space-y-4 border-t border-[#F0EDE6] pt-4">
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                      Practice Questions
                    </p>
                    {interviewPrep.technical_questions.map((q, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#0F5C4D]">{q.topic}</span>
                          <span className="rounded-full bg-white border border-[#E6E2DA] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]">
                            {q.difficulty}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#1C1917] leading-relaxed">{q.question}</p>
                        <p className="text-[11px] text-[#78716C]">Focus: {q.evaluation_focus}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                      7-Day Sprint
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {interviewPrep.roadmap_7_day.map((step, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3 text-xs space-y-1"
                        >
                          <span className="text-[10px] font-bold uppercase text-[#C2593B]">
                            {step.days}
                          </span>
                          <p className="font-bold text-[#1C1917]">{step.focus}</p>
                          <p className="text-[11px] text-[#57534E] leading-relaxed">{step.action}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3.5 py-2.5 text-xs text-[#0F5C4D]">
                    <strong>Tip:</strong> {interviewPrep.behavioral_tip}
                  </p>
                </div>
              )}
            </div>

            {/* Application Form */}
            {showForm && !activeJob.is_applied && (
              <form
                ref={formRef}
                onSubmit={handleOpenConfirm}
                className="rounded-2xl border-2 border-[#0F5C4D]/35 bg-white p-5 shadow-soft space-y-4 scroll-mt-20"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                      Your Application
                    </h3>
                    <p className="mt-0.5 font-hand text-lg font-semibold text-[#C2593B]">
                      {resume ? "Auto-filled for you — take a quick look!" : "Just a minute to apply."}
                    </p>
                    <p className="mt-0.5 text-xs text-[#78716C]">
                      {resume
                        ? `Pre-filled from ${resume.filename}. Feel free to tweak anything.`
                        : "Fill in your details below to apply directly."}
                    </p>
                  </div>
                  {resume && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-1 text-[11px] font-bold text-[#0F5C4D]">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Auto-filled
                    </span>
                  )}
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.applicant_name}
                      onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">Email *</label>
                    <input
                      type="email"
                      required
                      value={form.applicant_email}
                      onChange={(e) => setForm({ ...form, applicant_email: e.target.value })}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">Phone *</label>
                    <input
                      type="text"
                      required
                      value={form.applicant_phone}
                      onChange={(e) => setForm({ ...form, applicant_phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">Status *</label>
                    <select
                      value={form.applicant_type}
                      onChange={(e) => setForm({ ...form, applicant_type: e.target.value })}
                      className={fieldCls}
                    >
                      <option value="student">Student / Fresher</option>
                      <option value="employee">Working Professional</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                      Degree & Branch *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.education_branch}
                      onChange={(e) => setForm({ ...form, education_branch: e.target.value })}
                      placeholder="e.g., B.Tech Computer Science"
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                      Experience *
                    </label>
                    <select
                      value={form.experience_level}
                      onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                      className={fieldCls}
                    >
                      <option value="Fresher / 0-1 yrs">Fresher / 0-1 yrs</option>
                      <option value="1-3 yrs">1-3 yrs</option>
                      <option value="3+ yrs">3+ yrs</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                    Key Skills (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.skills_summary}
                    onChange={(e) => setForm({ ...form, skills_summary: e.target.value })}
                    placeholder="e.g., Python, React, SQL"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                    Portfolio / GitHub / LinkedIn URL
                  </label>
                  <input
                    type="text"
                    value={form.portfolio_url}
                    onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                    placeholder="https://github.com/username"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                    Short note to the hiring team
                  </label>
                  <textarea
                    rows={3}
                    value={form.cover_note}
                    onChange={(e) => setForm({ ...form, cover_note: e.target.value })}
                    placeholder="Share a quick highlight or why you're excited about this role..."
                    className={fieldCls}
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn-press rounded-xl border border-[#E6E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#57534E]"
                  >
                    Hide Form
                  </button>
                  <button
                    type="submit"
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Application
                  </button>
                </div>
              </form>
            )}

            {/* Report Box */}
            <div className="border-t border-[#E6E2DA] pt-4">
              {reportMessage && (
                <div className="mb-3 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3.5 py-2.5 text-xs font-semibold text-[#0F5C4D]">
                  {reportMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#78716C]">
                  {activeJob.flag_count || 0} community {activeJob.flag_count === 1 ? "flag" : "flags"} (auto-paused at 3)
                </span>
                <button
                  type="button"
                  disabled={activeJob.is_flagged_by_me}
                  onClick={() => setShowReportBox((prev) => !prev)}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {activeJob.is_flagged_by_me ? "Reported" : "Report suspicious post"}
                </button>
              </div>

              {showReportBox && (
                <form
                  onSubmit={handleReportSubmit}
                  className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-3"
                >
                  <p className="text-xs font-bold text-rose-800">
                    Help keep SkillSync safe
                  </p>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] outline-none"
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
                    placeholder="Optional details (e.g., asked for ₹1500 fee)..."
                    className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-[#1C1917] outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportBox(false)}
                      className="rounded-xl border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#57534E]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reporting}
                      className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      {reporting ? "Sending..." : "Confirm Report"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="safe-pb sticky bottom-0 flex items-center justify-between gap-3 border-t border-[#E6E2DA] bg-white/95 px-4 pt-3 sm:px-6 sm:py-3.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onToggleSave(activeJob.id)}
            className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              activeJob.is_saved
                ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                : "border-[#E6E2DA] bg-[#FAF9F6] text-[#44403C] hover:border-[#0F5C4D]"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${activeJob.is_saved ? "fill-current" : ""}`} />
            {activeJob.is_saved ? "Saved" : "Save"}
          </button>

          {activeJob.is_applied ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-5 py-2.5 text-xs font-bold text-[#0F5C4D]">
              <CheckCircle2 className="h-4 w-4" />
              Applied ({activeJob.application_status})
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowForm(true);
                setTimeout(() => {
                  formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }, 60);
              }}
              className="btn-press inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E]"
            >
              <Send className="h-4 w-4" />
              {showForm ? "Complete Form Above" : "Apply Now"}
            </button>
          )}
        </div>
      </div>

      {showConfirmModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-xs animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-float space-y-4 text-[#1C1917] animate-toast-in">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EAF4F1] text-[#0F5C4D]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                  Ready to send your application?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  Applying for <strong className="text-[#1C1917]">{activeJob.title}</strong> at{" "}
                  <strong className="text-[#1C1917]">{activeJob.company_name}</strong> ({activeJob.compensation_display}).
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3.5 text-xs space-y-1 text-[#57534E]">
              <p>
                <span className="font-semibold text-[#78716C]">Applicant:</span>{" "}
                <span className="font-bold text-[#1C1917]">{form.applicant_name}</span> ({form.applicant_email})
              </p>
              <p>
                <span className="font-semibold text-[#78716C]">Phone:</span> {form.applicant_phone}
              </p>
              <p>
                <span className="font-semibold text-[#78716C]">Education:</span> {form.education_branch}
              </p>
              <p>
                <span className="font-semibold text-[#78716C]">Resume:</span>{" "}
                {resume ? resume.filename : "Manual form (no file attached)"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="btn-press rounded-xl border border-[#E6E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#57534E]"
              >
                Review Form
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Submitting..." : "Yes, Apply Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
