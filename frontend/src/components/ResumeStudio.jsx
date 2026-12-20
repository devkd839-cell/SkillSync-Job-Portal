import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  EyeOff,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";
import { api } from "../api";

const BREAKDOWN_MAX = {
  "Section Completeness": 25,
  "Measurable Impact": 25,
  "Skill & Keyword Density": 25,
  "Readability & Format": 15,
  "Links & Role Alignment": 10,
};

function ScoreRing({ score }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const strokeColor = score >= 75 ? "#0F5C4D" : score >= 55 ? "#D97706" : "#BE123C";

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#EAE6DE" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute text-center">
        <span className="tabular-nums font-display text-3xl font-semibold text-[#1C1917]">
          {score}
        </span>
        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
          / 100 ATS
        </span>
      </div>
    </div>
  );
}

export default function ResumeStudio({
  resume,
  samples,
  onResumeUploaded,
  pendingFixSkills = [],
  onClearPendingFixSkills,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [uploadBanner, setUploadBanner] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [savingRevision, setSavingRevision] = useState(false);
  const [editorError, setEditorError] = useState("");

  const [blindMode, setBlindMode] = useState(false);
  const [blindResumeData, setBlindResumeData] = useState(null);
  const [loadingBlind, setLoadingBlind] = useState(false);

  const displayResume = blindMode && blindResumeData ? blindResumeData : resume;

  useEffect(() => {
    if (resume?.raw_text) {
      setDraftText(resume.raw_text);
    }
    setBlindResumeData(null);
    setBlindMode(false);
  }, [resume?.id, resume?.raw_text]);

  useEffect(() => {
    if (resume && pendingFixSkills && pendingFixSkills.length > 0) {
      const additions = pendingFixSkills.join(", ");
      const base = resume.raw_text || "";
      setDraftText(`${base.trim()}\n\nADDITIONAL VERIFIED SKILLS\n${additions}`);
      setEditorOpen(true);
      onClearPendingFixSkills?.();
    }
  }, [resume, pendingFixSkills, onClearPendingFixSkills]);

  async function handleToggleBlindMode() {
    if (!resume) return;
    const next = !blindMode;
    setBlindMode(next);
    if (next) {
      setLoadingBlind(true);
      try {
        const res = await api.getMyResume(true);
        setBlindResumeData(res);
      } catch (err) {
        setError(err.message || "Could not load fairness blind-mode score");
      } finally {
        setLoadingBlind(false);
      }
    }
  }

  async function processFile(file) {
    if (!file) return;
    setError("");
    setUploadBanner("");
    setUploading(true);
    try {
      const res = await api.uploadResume(file, blindMode);
      onResumeUploaded(res);
      if (blindMode) setBlindResumeData(res.resume);
      setUploadBanner(
        `Analyzed ${res.resume.filename} • ${res.resume.detected_domain} • ATS ${res.resume.ats_score}/100 • ${res.matched_jobs_count} matching roles found`
      );
    } catch (err) {
      setError(err.message || "Failed to parse resume");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  }

  function insertSnippet(snippet) {
    setDraftText((prev) => `${prev.trim()}\n\n${snippet}`);
  }

  async function handleSaveRevision() {
    setEditorError("");
    setSavingRevision(true);
    try {
      const res = await api.reviseResume(draftText, blindMode);
      onResumeUploaded(res);
      if (blindMode) setBlindResumeData(res.resume);
      setUploadBanner(
        `Updated & re-scored: ATS ${res.resume.ats_score}/100 (${res.resume.detected_domain}) • ${res.matched_jobs_count} matches refreshed`
      );
      setEditorOpen(false);
    } catch (err) {
      setEditorError(err.message || "Could not re-analyze revised resume");
    } finally {
      setSavingRevision(false);
    }
  }

  const quickSnippets = resume
    ? [
        {
          label: "+ Add Professional Summary",
          text: `PROFESSIONAL SUMMARY\nMotivated ${resume.education_branch} graduate specializing in ${resume.detected_domain} with hands-on project execution and measurable outcomes.`,
        },
        {
          label: "+ Add Quantified Impact Bullet",
          text: "- Optimized core workflow reducing execution latency by 34% and cutting operational cost by 18% across 5,000+ records.",
        },
        {
          label: "+ Add LinkedIn / Portfolio Link",
          text: "LinkedIn: https://linkedin.com/in/your-profile | Portfolio: https://github.com/your-portfolio",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1C1917]">
                Resume Review & ATS Studio
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Upload a PDF or DOCX resume to get clear, honest feedback and match scores across every role.
              </p>
            </div>
            {resume && (
              <span className="shrink-0 truncate max-w-full rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1 text-xs font-semibold text-[#0F5C4D]">
                Active: {resume.filename}
              </span>
            )}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-5 cursor-pointer rounded-2xl border-2 border-dashed p-7 sm:p-10 text-center transition ${
              dragActive
                ? "border-[#0F5C4D] bg-[#EAF4F1]/60"
                : "border-[#D6D1C7] bg-[#FAF9F6] hover:border-[#0F5C4D]/60 hover:bg-[#EAF4F1]/25"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
                e.target.value = "";
              }}
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4F1] text-[#0F5C4D]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold text-[#1C1917]">
              {uploading
                ? "Reading your resume carefully..."
                : "Tap to upload or drag your PDF / DOCX here"}
            </p>
            <p className="mt-1 text-xs text-[#78716C]">Supports PDF and DOCX up to 10 MB</p>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {uploadBanner && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3.5 py-2.5 text-xs font-semibold text-[#0F5C4D]">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{uploadBanner}</span>
            </div>
          )}

          {samples && samples.length > 0 && (
            <div className="mt-5 border-t border-[#F0EDE6] pt-4">
              <p className="text-xs font-semibold text-[#78716C]">
                Don’t have a resume handy? Try a sample across different fields:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {samples.map((s) => (
                  <a
                    key={s.filename}
                    href={api.downloadSampleUrl(s.filename)}
                    download={s.filename}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#44403C] transition hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#0F5C4D]" />
                    {s.filename.replace("Sample_", "").replace("_Resume.pdf", "").replace(/_/g, " ")}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#1C1917]">ATS Readiness</h3>
            {displayResume && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleBlindMode}
                  disabled={loadingBlind}
                  className={`btn-press inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    blindMode
                      ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                      : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/50"
                  }`}
                  title="Strip name, email, phone, gender, address & institution before scoring"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  {loadingBlind ? "Auditing..." : blindMode ? "Blind On" : "Blind Mode"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(resume.raw_text || "");
                    setEditorError("");
                    setEditorOpen(true);
                  }}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B4A3E]"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Fix Resume
                </button>
              </div>
            )}
          </div>

          {displayResume ? (
            <div className="mt-5 space-y-5">
              <div className="flex items-center gap-4 sm:gap-5">
                <ScoreRing score={displayResume.ats_score} />
                <div className="space-y-1.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      displayResume.ats_score >= 75
                        ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                        : displayResume.ats_score >= 55
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {displayResume.ats_score >= 75
                      ? "Looking strong!"
                      : displayResume.ats_score >= 55
                      ? "Good start • room to polish"
                      : "Needs a few key fixes"}
                  </span>
                  <p className="text-xs leading-relaxed text-[#57534E]">
                    {displayResume.ats_score >= 75
                      ? "Clear structure, relevant skills, and measurable impact."
                      : "Tap 'Fix Resume' above to edit side-by-side with helpful suggestions."}
                  </p>
                </div>
              </div>

              {(blindMode || displayResume.bias_delta !== undefined) && (
                <div className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1]/50 p-3 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-[#0F5C4D]">
                      <EyeOff className="h-3.5 w-3.5" />
                      Fairness Blind-Mode Check
                    </span>
                    <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#0F5C4D] border border-[#C1DDD4]">
                      Bias Δ: {displayResume.bias_delta > 0 ? `+${displayResume.bias_delta}` : displayResume.bias_delta ?? 0} pts
                    </span>
                  </div>
                  <p className="text-[11px] text-[#44403C]">
                    Raw ATS: <strong>{displayResume.raw_ats_score ?? displayResume.ats_score}</strong> • Blind ATS (PII Redacted): <strong className="text-[#0F5C4D]">{displayResume.blind_ats_score ?? displayResume.ats_score}</strong>
                  </p>
                  {displayResume.redacted_fields && Object.keys(displayResume.redacted_fields).length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {Object.entries(displayResume.redacted_fields).map(([field, count]) => (
                        <span
                          key={field}
                          className="rounded border border-[#C1DDD4] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#57534E] capitalize"
                        >
                          {field}: {count}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                {Object.entries(displayResume.ats_breakdown || {}).map(([label, value]) => {
                  const max = BREAKDOWN_MAX[label] || 25;
                  const pct = Math.round((value / max) * 100);
                  return (
                    <div key={label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#44403C]">{label}</span>
                        <span className="tabular-nums font-bold text-[#1C1917]">
                          {value} / {max}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ease-out ${
                            pct >= 70 ? "bg-[#0F5C4D]" : pct >= 45 ? "bg-amber-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {displayResume.ats_counterfactuals && displayResume.ats_counterfactuals.length > 0 && (
                <div className="border-t border-[#F0EDE6] pt-3 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                    <TrendingUp className="h-3.5 w-3.5 text-[#0F5C4D]" />
                    Quick score boosts
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {displayResume.ats_counterfactuals.map((cf) => (
                      <span
                        key={cf.skill}
                        className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-1 text-[11px] font-semibold text-[#0F5C4D]"
                      >
                        {cf.label} (→ {Math.round(cf.projected_score)})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-10 flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F0EA] text-[#A8A29E]">
                <Award className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#1C1917]">Ready when you are</p>
              <p className="mt-1 font-hand text-xl font-semibold text-[#C2593B]">
                No judgement, just helpful tips!
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#78716C]">
                Upload a resume on the left to see your breakdown and unlock the interactive editor.
              </p>
            </div>
          )}
        </div>
      </div>

      {resume && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                Suggested Improvements
              </h3>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-[11px] font-bold text-[#57534E]">
                  {resume.improvement_tips.length} notes
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(resume.raw_text || "");
                    setEditorOpen(true);
                  }}
                  className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-1 text-xs font-semibold text-[#0F5C4D]"
                >
                  <Wand2 className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {resume.improvement_tips.map((tip, idx) => {
                const isCritical = tip.startsWith("CRITICAL:");
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed ${
                      isCritical
                        ? "border-rose-200 bg-rose-50 text-rose-800 font-semibold"
                        : resume.ats_score < 75
                        ? "border-amber-200 bg-amber-50/70 text-amber-900"
                        : "border-[#E6E2DA] bg-[#FAF9F6] text-[#44403C]"
                    }`}
                  >
                    {isCritical ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    ) : resume.ats_score < 75 ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5C4D]" />
                    )}
                    <span>{tip}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                Your Parsed Profile
              </h3>
              <button
                type="button"
                onClick={() => api.downloadResumeBlob(resume.id, resume.filename)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0F5C4D] hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1]/60 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#0F5C4D]">
                  <Layers className="h-3.5 w-3.5" />
                  Field
                </p>
                <p className="mt-1 text-xs font-bold text-[#1C1917]">{resume.detected_domain}</p>
              </div>
              <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#78716C]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#C2593B]" />
                  Education
                </p>
                <p className="mt-1 text-xs font-bold text-[#1C1917]">{resume.education_branch}</p>
              </div>
              <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#78716C]">
                  <FileText className="h-3.5 w-3.5 text-[#0F5C4D]" />
                  Level
                </p>
                <p className="mt-1 text-xs font-bold text-[#1C1917]">{resume.experience_level}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#44403C]">
                Extracted Skills ({resume.extracted_skills.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {resume.extracted_skills.length > 0 ? (
                  resume.extracted_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#44403C]"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#78716C]">No standard domain skills extracted yet.</span>
                )}
              </div>
            </div>

            {resume.projects && resume.projects.length > 0 && (
              <div>
                <p className="text-xs font-bold text-[#44403C]">Highlighted Projects</p>
                <ul className="mt-2 space-y-1.5">
                  {resume.projects.map((proj, idx) => (
                    <li key={idx} className="text-xs text-[#57534E] flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#C2593B] shrink-0" />
                      <span>{proj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {editorOpen && resume && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-2 sm:p-4 backdrop-blur-sm animate-fade-in">
          <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white shadow-float text-[#1C1917] animate-toast-in">
            <div className="flex items-center justify-between gap-3 border-b border-[#E6E2DA] bg-[#FAF9F6] px-4 py-3.5 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Wand2 className="h-4 w-4 text-[#0F5C4D]" />
                  <h3 className="font-display text-base sm:text-lg font-semibold text-[#1C1917]">
                    Fix Resume Editor
                  </h3>
                  <span className="tabular-nums rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-0.5 text-xs font-bold text-[#0F5C4D]">
                    ATS: {resume.ats_score}/100
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#78716C] hidden sm:block">
                  Apply tips directly below, then save to regenerate your PDF and refresh your score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="rounded-xl border border-[#E6E2DA] bg-white p-2 text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
              <div className="lg:col-span-7 flex flex-col border-b border-[#E6E2DA] p-4 sm:p-5 lg:border-b-0 lg:border-r">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#1C1917]">Editable Resume Text</span>
                  <span className="tabular-nums text-[#78716C]">
                    {draftText.trim().split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={14}
                  className="w-full flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3.5 font-mono text-xs leading-relaxed text-[#1C1917] outline-none focus:border-[#0F5C4D] focus:bg-white"
                />
                {editorError && (
                  <p className="mt-2 text-xs font-semibold text-rose-700">{editorError}</p>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FAF9F6] p-4 sm:p-5 space-y-5 overflow-y-auto">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Suggestions
                  </h4>
                  <div className="mt-2.5 space-y-2">
                    {resume.improvement_tips.map((tip, idx) => {
                      const isCritical = tip.startsWith("CRITICAL:");
                      return (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                            isCritical
                              ? "border-rose-200 bg-rose-50 text-rose-800 font-semibold"
                              : "border-[#E6E2DA] bg-white text-[#44403C]"
                          }`}
                        >
                          <AlertTriangle
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isCritical ? "text-rose-600" : "text-[#C2593B]"
                            }`}
                          />
                          <span>{tip}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                    Quick Templates
                  </h4>
                  <div className="mt-2 space-y-2">
                    {quickSnippets.map((snip) => (
                      <button
                        key={snip.label}
                        type="button"
                        onClick={() => insertSnippet(snip.text)}
                        className="btn-press flex w-full items-center justify-between rounded-xl border border-[#E6E2DA] bg-white px-3 py-2.5 text-left text-xs font-semibold text-[#1C1917] transition hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
                      >
                        <span>{snip.label}</span>
                        <Plus className="h-3.5 w-3.5 text-[#0F5C4D]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="safe-pb flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E6E2DA] bg-white px-4 pt-3 sm:px-6 sm:py-3.5">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="btn-press rounded-xl border border-[#E6E2DA] bg-white px-4 py-2.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingRevision}
                onClick={handleSaveRevision}
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-xs font-semibold text-white shadow-soft hover:bg-[#0B4A3E] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {savingRevision ? "Re-scoring & saving..." : "Save & Re-Score Resume"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
