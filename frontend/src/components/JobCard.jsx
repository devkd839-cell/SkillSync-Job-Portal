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
  MessageCircle,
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
  onAskCoordinator,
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
      className="card-warm group h-full cursor-pointer rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft hover:border-[#0F5C4D]/45 hover:shadow-lift flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-2.5">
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
                {job.hr_is_verified ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]"
                    title={
                      job.hr_org_type === "college"
                        ? "Verified College / Institution"
                        : "Verified Corporate Recruiter"
                    }
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {job.hr_org_type === "college" ? "College" : "Verified"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    <ShieldAlert className="h-3 w-3" />
                    Unverified
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-base font-bold text-[#1C1917] leading-snug transition group-hover:text-[#0F5C4D]">
                {job.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(job.id);
            }}
            aria-label={job.is_saved ? "Remove saved job" : "Save job"}
            className={`btn-press shrink-0 rounded-xl border p-2 transition ${
              job.is_saved
                ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                : "border-[#E6E2DA] bg-[#FAF9F6] text-[#78716C] hover:border-[#0F5C4D]/40 hover:text-[#1C1917]"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${job.is_saved ? "fill-current" : ""}`} />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          {job.match_score !== null && job.match_score !== undefined && (
            <span className={`tabular-nums rounded-full border px-2.5 py-0.5 font-bold ${matchBadgeClass}`}>
              {Math.round(job.match_score)}% Match
            </span>
          )}
          <span className="rounded-lg bg-[#F3F0EA] px-2 py-0.5 font-semibold text-[#44403C]">
            {job.domain}
          </span>
          <span
            className={`rounded-lg px-2 py-0.5 font-semibold ${
              job.opportunity_type === "Hackathon"
                ? "bg-indigo-50 text-indigo-700"
                : job.opportunity_type === "Internship"
                ? "bg-[#FBF1EC] text-[#B34E31]"
                : "bg-[#FAF9F6] text-[#57534E] border border-[#E6E2DA]"
            }`}
          >
            {job.opportunity_type}
          </span>
          {job.org_type === "college" && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
              <GraduationCap className="h-3 w-3" />
              Campus
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#78716C]" />
            {job.location}
          </span>
          <span className="text-[#D6D1C7]">•</span>
          <span>{job.work_mode}</span>
          <span className="text-[#D6D1C7]">•</span>
          <span className="tabular-nums font-bold text-[#1C1917]">{job.compensation_display}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 4).map((skill) => {
            const isMatched = matchedSet.has(skill.toLowerCase());
            return (
              <span
                key={skill}
                className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium ${
                  isMatched
                    ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                    : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E]"
                }`}
              >
                {skill}
              </span>
            );
          })}
          {job.required_skills.length > 4 && (
            <span className="rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-[#78716C]">
              +{job.required_skills.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-[#F0EDE6] pt-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
              urgentDeadline
                ? "bg-[#FBF1EC] text-[#B34E31]"
                : "bg-[#F3F0EA] text-[#57534E]"
            }`}
          >
            <Clock className="h-3 w-3" />
            {formatDeadlineLabel(job.deadline_date, job.days_remaining)}
          </span>

          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1 rounded-md border border-[#E6E2DA] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#57534E] transition hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
            title={`Copy ${job.hr_contact_email}`}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#0F5C4D]" />
                <span className="text-[#0F5C4D]">Copied</span>
              </>
            ) : (
              <>
                <Mail className="h-3 w-3" />
                <span className="hidden sm:inline truncate max-w-[110px]">HR Email</span>
                <Copy className="h-2.5 w-2.5" />
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px]">
            {job.hr_linkedin_or_cin_url && (
              <a
                href={job.hr_linkedin_or_cin_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline"
              >
                LinkedIn
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {job.flag_count > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                <Flag className="h-3 w-3" />
                {job.flag_count}/3
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onAskCoordinator && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAskCoordinator(job);
                }}
                className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-white px-2.5 py-2 text-xs font-semibold text-[#44403C] transition hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
                title="Ask Placement Coordinator about this recruiter"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#0F5C4D]" />
                <span>Ask</span>
              </button>
            )}
            <button
              type="button"
              disabled={job.is_applied}
              onClick={(e) => {
                e.stopPropagation();
                onStartApply(job);
              }}
              className={`btn-press inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                job.is_applied
                  ? "border border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D] cursor-default"
                  : "bg-[#0F5C4D] text-white shadow-xs hover:bg-[#0B4A3E]"
              }`}
            >
              {job.is_applied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  {job.application_status}
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  Apply
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
