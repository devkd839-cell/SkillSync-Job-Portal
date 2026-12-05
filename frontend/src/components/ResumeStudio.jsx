import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  Sparkles,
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
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const isStrong = score >= 75;
  const strokeColor = isStrong ? "#0D9488" : score >= 55 ? "#D97706" : "#DC2626";

  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="10" />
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
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute text-center">
        <span className="tabular-nums text-3xl font-extrabold text-[#0F172A]">{score}</span>
        <span className="block text-[11px] font-semibold text-slate-500">/ 100 ATS</span>
      </div>
    </div>
  );
}

export default function ResumeStudio({ resume, samples, onResumeUploaded }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [uploadBanner, setUploadBanner] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [savingRevision, setSavingRevision] = useState(false);
  const [editorError, setEditorError] = useState("");

  useEffect(() => {
    if (resume?.raw_text) {
      setDraftText(resume.raw_text);
    }
  }, [resume?.raw_text]);

  async function processFile(file) {
    if (!file) return;
    setError("");
    setUploadBanner("");
    setUploading(true);
    try {
      const res = await api.uploadResume(file);
      onResumeUploaded(res);
      setUploadBanner(
        `Parsed ${res.resume.filename} • Detected ${res.resume.detected_domain} • ATS ${res.resume.ats_score}/100 • ${res.matched_jobs_count} domain-matched roles found`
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
      const res = await api.reviseResume(draftText);
      onResumeUploaded(res);
      setUploadBanner(
        `Resume updated & re-scored: ATS ${res.resume.ats_score}/100 (${res.resume.detected_domain}) • ${res.matched_jobs_count} matched roles refreshed`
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Smart Resume Parser & ATS Scorer</h2>
              <p className="mt-1 text-xs text-slate-600">
                Upload a PDF or DOCX resume. Our NLP engine detects your domain, scores ATS readiness, and unlocks the interactive Fix Resume editor.
              </p>
            </div>
            {resume && (
              <span className="shrink-0 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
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
            className={`mt-5 cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
              dragActive
                ? "border-[#0D9488] bg-teal-50/40"
                : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300"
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
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0D9488] shadow-xs">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              {uploading
                ? "Analyzing resume with NLP & semantic embeddings..."
                : "Drop your PDF or DOCX resume here, or click to browse"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Supports PDF and DOCX up to 10 MB</p>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {uploadBanner && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
              <Sparkles className="h-4 w-4 text-[#0D9488] shrink-0" />
              <span>{uploadBanner}</span>
            </div>
          )}

          {samples && samples.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-600">
                Download sample resumes across Tech, Core Engineering, Commerce, Science & Arts to test:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {samples.map((s) => (
                  <a
                    key={s.filename}
                    href={api.downloadSampleUrl(s.filename)}
                    download={s.filename}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0D9488] hover:text-[#0D9488]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {s.filename.replace("Sample_", "").replace("_Resume.pdf", "").replace(/_/g, " ")}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F172A]">ATS Readiness Score</h3>
            {resume && (
              <button
                type="button"
                onClick={() => {
                  setDraftText(resume.raw_text || "");
                  setEditorError("");
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Fix Resume
              </button>
            )}
          </div>

          {resume ? (
            <div className="mt-4 space-y-5">
              <div className="flex items-center gap-5">
                <ScoreRing score={resume.ats_score} />
                <div className="space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      resume.ats_score >= 75
                        ? "border-teal-200 bg-teal-50 text-teal-800"
                        : resume.ats_score >= 55
                        ? "border-amber-200 bg-amber-50 text-[#D97706]"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {resume.ats_score >= 75
                      ? "Strong ATS Profile"
                      : resume.ats_score >= 55
                      ? "Needs Optimization (<75)"
                      : "Critical Fixes Required (<55)"}
                  </span>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {resume.ats_score >= 75
                      ? "Your resume has solid structure, domain keywords, and measurable outcomes."
                      : "Click 'Fix Resume' above to edit your resume side-by-side with our AI improvement suggestions."}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {Object.entries(resume.ats_breakdown || {}).map(([label, value]) => {
                  const max = BREAKDOWN_MAX[label] || 25;
                  const pct = Math.round((value / max) * 100);
                  return (
                    <div key={label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{label}</span>
                        <span className="tabular-nums font-semibold text-[#0F172A]">
                          {value} / {max}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            pct >= 70 ? "bg-[#0D9488]" : "bg-[#D97706]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-col items-center justify-center py-8 text-center">
              <Award className="h-9 w-9 text-slate-300" />
              <p className="mt-2.5 text-xs font-medium text-slate-500">
                Upload a resume to generate your 100-point ATS breakdown and unlock the Fix Resume editor.
              </p>
            </div>
          )}
        </div>
      </div>

      {resume && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">Resume Improvement Checklist</h3>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    resume.ats_score < 75
                      ? "bg-amber-50 text-[#D97706] border border-amber-200"
                      : "bg-teal-50 text-teal-800 border border-teal-200"
                  }`}
                >
                  {resume.improvement_tips.length} Suggestions
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(resume.raw_text || "");
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0D9488] hover:border-[#0D9488]"
                >
                  <Wand2 className="h-3 w-3" />
                  Open Fix Editor
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {resume.improvement_tips.map((tip, idx) => {
                const isCritical = tip.startsWith("CRITICAL:");
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 rounded-lg border p-3.5 text-xs leading-relaxed ${
                      isCritical
                        ? "border-rose-200 bg-rose-50/70 text-rose-900 font-semibold"
                        : resume.ats_score < 75
                        ? "border-amber-200/80 bg-amber-50/40 text-slate-800"
                        : "border-slate-200 bg-[#F8FAFC] text-slate-700"
                    }`}
                  >
                    {isCritical ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    ) : resume.ats_score < 75 ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                    )}
                    <span>{tip}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">Parsed Profile & Domain Lock</h3>
              <button
                type="button"
                onClick={() => api.downloadResumeBlob(resume.id, resume.filename)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                Download Active PDF
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-teal-900">
                  <Layers className="h-3.5 w-3.5 text-[#0D9488]" />
                  Detected Domain
                </p>
                <p className="mt-1 text-xs font-bold text-[#0F172A]">{resume.detected_domain}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Education Branch
                </p>
                <p className="mt-1 text-xs font-bold text-[#0F172A]">{resume.education_branch}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <FileText className="h-3.5 w-3.5" />
                  Experience Level
                </p>
                <p className="mt-1 text-xs font-bold text-[#0F172A]">{resume.experience_level}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700">
                Extracted Skills ({resume.extracted_skills.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {resume.extracted_skills.length > 0 ? (
                  resume.extracted_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-[#0F172A]"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No standard domain skills extracted.</span>
                )}
              </div>
            </div>

            {resume.projects && resume.projects.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Highlighted Projects</p>
                <ul className="mt-2 space-y-1.5">
                  {resume.projects.map((proj, idx) => (
                    <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0D9488] shrink-0" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#F8FAFC] px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-[#0D9488]" />
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Fix Resume — Interactive ATS Editor
                  </h3>
                  <span className="tabular-nums rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
                    Current ATS: {resume.ats_score}/100
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Apply the improvement suggestions on the right directly into your resume, then click Save & Re-Score ATS to regenerate your PDF and update your score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
              <div className="lg:col-span-7 flex flex-col border-b border-slate-200 p-5 lg:border-b-0 lg:border-r">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">Editable Resume Content</span>
                  <span className="tabular-nums text-slate-500">
                    {draftText.trim().split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={18}
                  className="w-full flex-1 rounded-xl border border-slate-200 bg-[#FAFAFA] p-4 font-mono text-xs leading-relaxed text-[#0F172A] outline-none focus:border-[#0D9488] focus:bg-white"
                />
                {editorError && (
                  <p className="mt-2 text-xs font-semibold text-rose-600">{editorError}</p>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#F8FAFC] p-5 space-y-5 overflow-y-auto">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Required Fixes & Suggestions
                  </h4>
                  <div className="mt-2.5 space-y-2">
                    {resume.improvement_tips.map((tip, idx) => {
                      const isCritical = tip.startsWith("CRITICAL:");
                      return (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed ${
                            isCritical
                              ? "border-rose-200 bg-rose-50 text-rose-900 font-semibold"
                              : "border-amber-200 bg-white text-slate-700"
                          }`}
                        >
                          <AlertTriangle
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isCritical ? "text-rose-600" : "text-[#D97706]"
                            }`}
                          />
                          <span>{tip}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1-Click Template Helpers
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Insert structured sections into your editor and customize with your real details:
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {quickSnippets.map((snip) => (
                      <button
                        key={snip.label}
                        type="button"
                        onClick={() => insertSnippet(snip.text)}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A] transition hover:border-[#0D9488] hover:text-[#0D9488]"
                      >
                        <span>{snip.label}</span>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingRevision}
                onClick={handleSaveRevision}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {savingRevision ? "Re-Scoring & Generating PDF..." : "Save Changes & Re-Score ATS"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
