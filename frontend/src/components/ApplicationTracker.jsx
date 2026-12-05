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
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Briefcase className="mx-auto h-9 w-9 text-slate-300" />
        <h3 className="mt-3 text-base font-bold text-[#0F172A]">No applications submitted yet</h3>
        <p className="mt-1 text-xs text-slate-500">
          Use 1-Click Apply on any role in Discover Jobs to track your progress from Applied to Shortlisted.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("All")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              statusFilter === "All"
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            All ({applications.length})
          </button>
          {APPLICATION_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                statusFilter === st
                  ? "border-[#0D9488] bg-teal-50 text-teal-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st} ({counts[st] || 0})
            </button>
          ))}
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
              viewMode === "kanban" ? "bg-white text-[#0F172A] shadow-xs" : "text-slate-500"
            }`}
          >
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
              viewMode === "list" ? "bg-white text-[#0F172A] shadow-xs" : "text-slate-500"
            }`}
          >
            List View
          </button>
        </div>
      </div>

      {viewMode === "kanban" && statusFilter === "All" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {APPLICATION_STATUSES.map((colStatus) => {
            const items = applications.filter((a) => a.status === colStatus);
            return (
              <div
                key={colStatus}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 flex flex-col gap-3 min-h-[240px]"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span className="text-xs font-bold text-[#0F172A]">{colStatus}</span>
                  <span className="tabular-nums rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="py-8 text-center text-[11px] text-slate-400">No applications</p>
                ) : (
                  items.map((app) => (
                    <div
                      key={app.id}
                      onClick={() => onSelectJobId(app.job_id)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300"
                    >
                      <div className="flex items-center gap-2.5">
                        <CompanyLogo name={app.company_name} logoUrl={app.logo_url} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-slate-500">
                            {app.company_name}
                          </p>
                          <p className="truncate text-xs font-bold text-[#0F172A]">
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
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700">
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
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <CompanyLogo name={app.company_name} logoUrl={app.logo_url} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">{app.company_name}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500">{app.opportunity_type}</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0F172A]">{app.job_title}</h4>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {app.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {app.hr_contact_email}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                      <Clock className="h-3 w-3" />
                      {formatDeadlineLabel(app.deadline_date, app.days_remaining)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {app.match_score > 0 && (
                  <span
                    className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-bold ${getMatchBadgeStyle(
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
