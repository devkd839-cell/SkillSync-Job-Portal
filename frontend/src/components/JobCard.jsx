import { useState } from "react";
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  GraduationCap,
  Mail,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import { formatDeadlineLabel, getMatchBadgeStyle } from "../utils/formatters";

export default function JobCard({
  job,
  onSelect,
  onStartApply,
  onToggleSave,
}) {
  const [copied, setCopied] = useState(false);

  const matchBadgeClass = getMatchBadgeStyle(job.match_score);
  const urgentDeadline = job.days_remaining <= 5;
  const matchedSet = new Set((job.matched_skills || []).map((s) => s.toLowerCase()));

  function handleCopyEmail(e) {
    e.stopPropagation();
    navigator.clipboard.writeText(job.hr_contact_email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article
      onClick={() => onSelect(job, false)}
      className="group cursor-pointer rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-150 hover:border-slate-300 hover:shadow-md flex flex-col justify-between"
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
                <span className="text-xs font-semibold text-slate-700">{job.company_name}</span>
                {job.hr_is_verified ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800"
                    title={
                      job.hr_org_type === "college"
                        ? "Verified College / Institution"
                        : "Verified Corporate Recruiter"
                    }
                  >
                    <ShieldCheck className="h-3 w-3 text-[#0D9488]" />
                    {job.hr_org_type === "college" ? "Verified College" : "Verified Corporate Recruiter"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    <ShieldAlert className="h-3 w-3 text-[#D97706]" />
                    Unverified
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-base font-bold text-[#0F172A] group-hover:text-[#0D9488] transition">
                {job.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {job.match_score !== null && job.match_score !== undefined && (
              <span
                className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-bold ${matchBadgeClass}`}
              >
                {Math.round(job.match_score)}% Match
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(job.id);
              }}
              aria-label={job.is_saved ? "Remove saved job" : "Save job"}
              className={`rounded-lg border p-1.5 transition ${
                job.is_saved
                  ? "border-teal-200 bg-teal-50 text-[#0D9488]"
                  : "border-slate-200 bg-white text-slate-400 hover:text-slate-700"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${job.is_saved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {job.domain}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
              job.opportunity_type === "Hackathon"
                ? "border-sky-200 bg-sky-50 text-sky-800"
                : "border-slate-200 bg-[#F8FAFC] text-slate-700"
            }`}
          >
            {job.opportunity_type}
          </span>
          {job.org_type === "college" && (
            <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 text-[11px] font-semibold text-teal-900">
              <GraduationCap className="h-3 w-3" />
              College
            </span>
          )}
          <span className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
            {job.work_mode}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            {job.location}
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-semibold text-[#0F172A] tabular-nums">{job.compensation_display}</span>
          <span className="text-slate-300">•</span>
          <span>{job.experience_level}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 5).map((skill) => {
            const isMatched = matchedSet.has(skill.toLowerCase());
            return (
              <span
                key={skill}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  isMatched
                    ? "border-teal-200 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {skill}
              </span>
            );
          })}
          {job.required_skills.length > 5 && (
            <span className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
              +{job.required_skills.length - 5} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${
              urgentDeadline
                ? "border-amber-200 bg-amber-50 text-[#D97706]"
                : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            <Clock className="h-3 w-3" />
            {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
          </span>

          <div className="flex items-center gap-1.5 text-slate-600">
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            <span className="truncate max-w-[165px] font-medium">{job.hr_contact_email}</span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
              title="Copy HR email"
            >
              {copied ? (
                <span className="inline-flex items-center gap-0.5 text-[#0D9488]">
                  <Check className="h-2.5 w-2.5" />
                  Copied
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5">
                  <Copy className="h-2.5 w-2.5" />
                  Copy
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-3">
            {job.hr_linkedin_or_cin_url && (
              <a
                href={job.hr_linkedin_or_cin_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline"
              >
                Verify on LinkedIn
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {job.flag_count > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                <Flag className="h-3 w-3" />
                {job.flag_count}/3 flags
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={job.is_applied}
            onClick={(e) => {
              e.stopPropagation();
              onStartApply(job);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              job.is_applied
                ? "border border-teal-200 bg-teal-50 text-teal-800 cursor-default"
                : "bg-[#0F172A] text-white hover:bg-[#0D9488]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {job.is_applied ? `Applied • ${job.application_status}` : "View & Apply"}
          </button>
        </div>
      </div>
    </article>
  );
}
