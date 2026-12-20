import { useState } from "react";
import { Briefcase, Clock, Mail, MapPin } from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import {
  APPLICATION_STATUSES,
  formatDeadlineLabel,
  getMatchBadgeStyle,
  getStatusBadgeStyle,
} from "../utils/formatters";

export default function ApplicationTracker({ applications, onSelectJobId }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("kanban");

  const counts = APPLICATION_STATUSES.reduce((acc, st) => {
    acc[st] = applications.filter((a) => a.status === st).length;
    return acc;
  }, {});

  const filtered =
    statusFilter === "All"
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  if (applications.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-12 text-center shadow-soft">
        <Briefcase className="mx-auto h-9 w-9 text-[#A8A29E]" />
        <h3 className="mt-3 font-display text-xl font-semibold text-[#1C1917]">
          No applications yet
        </h3>
        <p className="mt-1 font-hand text-xl font-semibold text-[#C2593B]">
          Your next chapter starts with one click.
        </p>
        <p className="mt-1 text-sm text-[#57534E]">
          Apply to any role from Explore Jobs and keep track of every update right here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:pb-0">
          <button
            type="button"
            onClick={() => setStatusFilter("All")}
            className={`btn-press shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === "All"
                ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/40"
            }`}
          >
            All ({applications.length})
          </button>
          {APPLICATION_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn-press shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "border-[#0F5C4D] bg-[#EAF4F1] text-[#0F5C4D]"
                  : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/40"
              }`}
            >
              {st} ({counts[st] || 0})
            </button>
          ))}
        </div>

        <div className="flex self-start rounded-xl border border-[#E6E2DA] bg-[#F3F0EA] p-1 sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "kanban"
                ? "bg-white text-[#1C1917] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "list"
                ? "bg-white text-[#1C1917] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            List
          </button>
        </div>
      </div>

      {viewMode === "kanban" && statusFilter === "All" ? (
        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar xl:grid xl:grid-cols-5 xl:overflow-visible">
          {APPLICATION_STATUSES.map((colStatus) => {
            const items = applications.filter((a) => a.status === colStatus);
            return (
              <div
                key={colStatus}
                className="w-[265px] shrink-0 xl:w-auto rounded-2xl border border-[#E6E2DA] bg-[#F3F0EA]/65 p-3.5 flex flex-col gap-3 min-h-[240px]"
              >
                <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-2.5 px-1">
                  <span className="text-xs font-bold text-[#1C1917]">{colStatus}</span>
                  <span className="tabular-nums rounded-full border border-[#E6E2DA] bg-white px-2 py-0.5 text-[11px] font-bold text-[#0F5C4D]">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#A8A29E]">No applications</p>
                ) : (
                  items.map((app) => (
                    <div
                      key={app.id}
                      onClick={() => onSelectJobId(app.job_id)}
                      className="card-warm cursor-pointer rounded-xl border border-[#E6E2DA] bg-white p-3.5 shadow-soft hover:border-[#0F5C4D]/50"
                    >
                      <div className="flex items-center gap-2.5">
                        <CompanyLogo name={app.company_name} logoUrl={app.logo_url} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-[#78716C]">
                            {app.company_name}
                          </p>
                          <p className="truncate text-xs font-bold text-[#1C1917]">
                            {app.job_title}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {app.match_score > 0 && (
                          <span
                            className={`tabular-nums rounded-full border px-2 py-0.5 text-[10px] font-bold ${getMatchBadgeStyle(
                              app.match_score
                            )}`}
                          >
                            {Math.round(app.match_score)}% Match
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B34E31]">
                          <Clock className="h-3 w-3" />
                          {app.days_remaining}d left
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => (
            <div
              key={app.id}
              onClick={() => onSelectJobId(app.job_id)}
              className="card-warm cursor-pointer rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft hover:border-[#0F5C4D]/50 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <CompanyLogo name={app.company_name} logoUrl={app.logo_url} size="md" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#57534E]">{app.company_name}</span>
                    <span className="text-[#D6D1C7]">•</span>
                    <span className="text-xs text-[#78716C]">{app.opportunity_type}</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#1C1917]">{app.job_title}</h4>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#78716C]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {app.location}
                    </span>
                    <span className="inline-flex items-center gap-1 break-all">
                      <Mail className="h-3 w-3" />
                      {app.hr_contact_email}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#B34E31]">
                      <Clock className="h-3 w-3" />
                      {formatDeadlineLabel(app.deadline_date, app.days_remaining)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {app.match_score > 0 && (
                  <span
                    className={`tabular-nums rounded-full border px-2.5 py-1 text-xs font-bold ${getMatchBadgeStyle(
                      app.match_score
                    )}`}
                  >
                    {Math.round(app.match_score)}% Match
                  </span>
                )}
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${getStatusBadgeStyle(
                    app.status
                  )}`}
                >
                  {app.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
