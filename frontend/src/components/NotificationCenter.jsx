import { useEffect, useRef, useState } from "react";
import { Award, Bell, Check, Clock, Copy, Mail, Sparkles, X, Zap } from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import { formatDeadlineLabel } from "../utils/formatters";

export function NotificationBell({
  notifications,
  onStartApplyById,
  onMarkRead,
  onMarkAllRead,
  onSelectJobId,
}) {
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const panelRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    function handleOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleCopyEmail(notif, e) {
    e.stopPropagation();
    navigator.clipboard.writeText(notif.hr_contact_email);
    setCopiedId(notif.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="tabular-nums absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0D9488] px-1 text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[380px] max-w-[92vw] rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-[#F8FAFC]">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Career & Shortlist Alerts</h3>
              <p className="text-[11px] text-slate-500">
                {notifications.length} {notifications.length === 1 ? "notification" : "notifications"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs font-semibold text-[#0D9488] hover:text-teal-700"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Sparkles className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-600">
                  Upload your resume to receive domain-locked job matches and shortlist updates.
                </p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isShortlist =
                  notif.notification_type === "shortlisted" ||
                  notif.notification_type === "interview";
                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.is_read) onMarkRead(notif.id);
                      onSelectJobId(notif.job_id);
                      setOpen(false);
                    }}
                    className={`cursor-pointer p-3.5 transition hover:bg-slate-50 ${
                      isShortlist
                        ? !notif.is_read
                          ? "bg-emerald-50/60"
                          : "bg-emerald-50/20"
                        : !notif.is_read
                        ? "bg-teal-50/30"
                        : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <CompanyLogo name={notif.company_name} logoUrl={notif.logo_url} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-slate-500">
                            {notif.company_name} • {notif.opportunity_type}
                          </span>
                          {isShortlist ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                              <Award className="h-3 w-3 text-[#0D9488]" />
                              {notif.notification_type === "interview" ? "Interview" : "Shortlisted!"}
                            </span>
                          ) : (
                            <span className="tabular-nums shrink-0 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                              {Math.round(notif.match_score)}% Match
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-sm font-semibold text-[#0F172A]">
                          {isShortlist ? notif.title : notif.job_title}
                        </p>
                        {isShortlist && (
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">
                            {notif.message}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                            <Clock className="h-3 w-3" />
                            {formatDeadlineLabel(notif.deadline_date, notif.days_remaining)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          {isShortlist ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!notif.is_read) onMarkRead(notif.id);
                                onSelectJobId(notif.job_id);
                                setOpen(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                            >
                              View Role Details
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={notif.is_applied}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!notif.is_read) onMarkRead(notif.id);
                                onStartApplyById(notif.job_id);
                                setOpen(false);
                              }}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                                notif.is_applied
                                  ? "bg-slate-100 text-slate-500 cursor-default"
                                  : "bg-[#0D9488] text-white hover:bg-teal-700"
                              }`}
                            >
                              <Zap className="h-3 w-3" />
                              {notif.is_applied ? "Applied" : "Review & Apply"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleCopyEmail(notif, e)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {copiedId === notif.id ? (
                              <>
                                <Check className="h-3 w-3 text-[#0D9488]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy HR Email
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function LiveMatchToastStack({ toasts, onDismiss, onStartApplyById, onSelectJobId }) {
  const [copiedId, setCopiedId] = useState(null);

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex w-[390px] max-w-[calc(100vw-2rem)] flex-col gap-3">
      {toasts.map((toast) => {
        const isShortlist =
          toast.notification_type === "shortlisted" || toast.notification_type === "interview";
        return (
          <div
            key={toast.id}
            className={`animate-toast-in rounded-xl border bg-white p-4 shadow-lg ${
              isShortlist ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CompanyLogo name={toast.company_name} logoUrl={toast.logo_url} size="sm" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-500">{toast.company_name}</span>
                    {isShortlist ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                        <Award className="h-3 w-3 text-[#0D9488]" />
                        {toast.notification_type === "interview" ? "Interview Stage" : "Shortlisted!"}
                      </span>
                    ) : (
                      <span className="tabular-nums rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                        {Math.round(toast.match_score)}% Match
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectJobId(toast.job_id)}
                    className="mt-0.5 text-left text-sm font-bold text-[#0F172A] hover:text-[#0D9488]"
                  >
                    {isShortlist ? toast.title : toast.job_title}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isShortlist && (
              <p className="mt-2 text-xs leading-relaxed text-slate-700">{toast.message}</p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                <Clock className="h-3 w-3" />
                {formatDeadlineLabel(toast.deadline_date, toast.days_remaining)}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Mail className="h-3 w-3" />
                {toast.hr_contact_email}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {isShortlist ? (
                <button
                  type="button"
                  onClick={() => onSelectJobId(toast.job_id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  View Role Details
                </button>
              ) : (
                <button
                  type="button"
                  disabled={toast.is_applied}
                  onClick={() => onStartApplyById(toast.job_id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    toast.is_applied
                      ? "bg-slate-100 text-slate-500"
                      : "bg-[#0D9488] text-white hover:bg-teal-700"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {toast.is_applied ? "Applied" : "Review & Apply"}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(toast.hr_contact_email);
                  setCopiedId(toast.id);
                  setTimeout(() => setCopiedId(null), 1800);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedId === toast.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0D9488]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy HR Email
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
