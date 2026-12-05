import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Mail,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import { getMatchBadgeStyle, getStatusBadgeStyle } from "../utils/formatters";

export default function SuperAdminPortal({ user }) {
  const [tab, setTab] = useState("users");
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [ov, us, jb, ap, inq] = await Promise.all([
        api.adminOverview(),
        api.adminListUsers(),
        api.adminListJobs(),
        api.adminListApplications(),
        api.adminListInquiries(),
      ]);
      setOverview(ov);
      setUsers(us);
      setJobs(jb);
      setApplications(ap);
      setInquiries(inq);
    } catch (err) {
      setError(err.message || "Failed to load Super Admin dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function notify(msg) {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(""), 3500);
  }

  async function handleTrustToggle(u, makeSuspicious) {
    try {
      const res = await api.adminUpdateUserTrust(u.id, {
        is_suspicious: makeSuspicious,
        is_verified: !makeSuspicious,
      });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...res } : item)));
      notify(
        makeSuspicious
          ? `Flagged ${u.full_name} as suspicious and blocked posting.`
          : `Verified and approved ${u.full_name}.`
      );
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not update user trust state");
    }
  }

  async function handleDeleteUser(u) {
    try {
      await api.adminDeleteUser(u.id);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      setJobs((prev) => prev.filter((j) => j.hr_id !== u.id));
      setApplications((prev) => prev.filter((a) => a.candidate_id !== u.id));
      setConfirmAction(null);
      notify(`Removed ${u.full_name} (${u.email}) and their associated records.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setConfirmAction(null);
      setError(err.message || "Could not remove user");
    }
  }

  async function handleJobVisibility(job, payload, msg) {
    try {
      const updated = await api.adminUpdateJobVisibility(job.id, payload);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, ...updated } : j)));
      notify(msg);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not update listing visibility");
    }
  }

  async function handleDeleteJob(job) {
    try {
      await api.adminDeleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      setApplications((prev) => prev.filter((a) => a.job_id !== job.id));
      setConfirmAction(null);
      notify(`Deleted listing "${job.title}" at ${job.company_name}.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setConfirmAction(null);
      setError(err.message || "Could not delete listing");
    }
  }

  async function handleDeleteApplication(app) {
    try {
      await api.adminDeleteApplication(app.id);
      setApplications((prev) => prev.filter((a) => a.id !== app.id));
      notify(`Removed application by ${app.candidate_name} for ${app.job_title}.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not delete application");
    }
  }

  async function handleDeleteInquiry(inq) {
    try {
      await api.adminDeleteInquiry(inq.id);
      setInquiries((prev) => prev.filter((i) => i.id !== inq.id));
      notify(`Removed inquiry from ${inq.name}.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not remove inquiry");
    }
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === "students" && !(u.role === "candidate" && u.candidate_type !== "employee")) return false;
      if (userFilter === "employees" && !(u.role === "candidate" && u.candidate_type === "employee")) return false;
      if (userFilter === "hr" && !(u.role === "hr" && u.org_type !== "college")) return false;
      if (userFilter === "college" && !(u.role === "hr" && u.org_type === "college")) return false;
      if (userFilter === "suspicious" && !u.is_suspicious) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.company_name || "").toLowerCase().includes(q)
      );
    });
  }, [users, userFilter, search]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company_name.toLowerCase().includes(q) ||
        j.domain.toLowerCase().includes(q) ||
        j.hr_contact_email.toLowerCase().includes(q)
    );
  }, [jobs, search]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-bold text-amber-900">
                <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                Platform Owner & Sole Super Admin
              </span>
              <span className="text-xs font-semibold text-slate-500">{user.email}</span>
            </div>
            <h1 className="mt-1.5 text-xl font-extrabold text-[#0F172A]">
              Welcome, {user.full_name} — Full Platform Governance
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              Manage every student, employee, corporate HR, college organizer, job/hackathon listing, application, and inquiry.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "users", label: `Users (${users.length})`, icon: Users },
              { id: "jobs", label: `Listings (${jobs.length})`, icon: Briefcase },
              { id: "applications", label: `Applications (${applications.length})`, icon: FileText },
              { id: "inquiries", label: `Inquiries (${inquiries.length})`, icon: MessageSquare },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    tab === item.id
                      ? "bg-[#0F172A] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {overview && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {[
              { label: "Total Users", val: overview.total_users },
              { label: "Candidates", val: overview.total_candidates },
              { label: "HR & Colleges", val: overview.total_hrs },
              { label: "Suspicious HRs", val: overview.suspicious_hrs, warn: overview.suspicious_hrs > 0 },
              { label: "Total Listings", val: overview.total_jobs },
              { label: "Hidden Flagged", val: overview.hidden_jobs, warn: overview.hidden_jobs > 0 },
              { label: "Applications", val: overview.total_applications },
              { label: "Inquiries", val: overview.total_inquiries },
            ].map((s) => (
              <div
                key={s.label}
                className={`rounded-xl border p-3 ${
                  s.warn ? "border-rose-200 bg-rose-50/50" : "border-slate-200 bg-[#F8FAFC]"
                }`}
              >
                <p className="tabular-nums text-lg font-extrabold text-[#0F172A]">{s.val}</p>
                <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {(tab === "users" || tab === "jobs") && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === "users"
                  ? "Search by name, email, or organization..."
                  : "Search listings by title, company, domain, or HR email..."
              }
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#0D9488] focus:bg-white"
            />
          </div>

          {tab === "users" && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "All" },
                { id: "students", label: "Students" },
                { id: "employees", label: "Employees" },
                { id: "hr", label: "Corporate HR" },
                { id: "college", label: "Colleges" },
                { id: "suspicious", label: "Suspicious" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    userFilter === f.id
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          Loading platform records...
        </div>
      ) : (
        <>
          {tab === "users" && (
            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const isOwner = u.role === "super_admin";
                return (
                  <div
                    key={u.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0F172A]">{u.full_name}</span>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                          {isOwner
                            ? "Owner / Super Admin"
                            : u.role === "hr"
                            ? u.org_type === "college"
                              ? "College Organizer"
                              : "Corporate HR"
                            : u.candidate_type || "Candidate"}
                        </span>
                        {u.role === "hr" && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              u.is_suspicious || !u.is_verified
                                ? "border-rose-200 bg-rose-50 text-rose-800"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {u.is_suspicious || !u.is_verified ? (
                              <>
                                <ShieldAlert className="h-3 w-3" />
                                Suspicious ({u.ai_trust_score}/100)
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3 w-3 text-[#0D9488]" />
                                AI Verified ({u.ai_trust_score}/100)
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        <span className="font-mono">{u.email}</span>
                        {u.company_name ? ` • ${u.company_name}` : ""}
                        {u.role === "hr"
                          ? ` • ${u.jobs_count} listings`
                          : u.role === "candidate"
                          ? ` • ${u.applications_count} applications`
                          : ""}
                      </p>
                      {u.ai_verification_notes && u.role === "hr" && (
                        <p className="text-[11px] text-slate-500">{u.ai_verification_notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {u.has_resume && u.resume_id && (
                        <button
                          type="button"
                          onClick={() => api.downloadResumeBlob(u.resume_id, u.resume_filename || "resume.pdf")}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0D9488]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Resume
                        </button>
                      )}
                      {!isOwner && u.role === "hr" && (
                        <button
                          type="button"
                          onClick={() => handleTrustToggle(u, !u.is_suspicious)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            u.is_suspicious
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          {u.is_suspicious ? "Approve & Unblock" : "Flag Suspicious"}
                        </button>
                      )}
                      {!isOwner && (
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: "user", item: u })}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "jobs" && (
            <div className="space-y-3">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CompanyLogo
                      name={job.company_name}
                      logoUrl={job.logo_url}
                      companyDomain={job.company_domain}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0F172A]">{job.title}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {job.opportunity_type}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {job.domain}
                        </span>
                        {job.is_hidden && (
                          <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Hidden ({job.flag_count} flags)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {job.company_name} • {job.compensation_display} • Posted by {job.hr_name} ({job.hr_contact_email}) •{" "}
                        {job.applications_count} applicants
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {job.flag_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800">
                        <Flag className="h-3 w-3" />
                        {job.flag_count}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleJobVisibility(
                          job,
                          { is_hidden: !job.is_hidden, reset_flags: job.is_hidden },
                          job.is_hidden ? `Restored "${job.title}".` : `Hidden "${job.title}".`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {job.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {job.is_hidden ? "Restore & Clear Flags" : "Hide"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: "job", item: job })}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "applications" && (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">{app.candidate_name}</span>
                      <span
                        className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-bold ${getMatchBadgeStyle(
                          app.match_score
                        )}`}
                      >
                        {Math.round(app.match_score)}% Match
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeStyle(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {app.candidate_email} → <span className="font-semibold">{app.job_title}</span> at{" "}
                      {app.company_name}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {app.resume_id && (
                      <button
                        type="button"
                        onClick={() =>
                          api.downloadResumeBlob(app.resume_id, app.resume_filename || "resume.pdf")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0D9488]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Resume
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteApplication(app)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "inquiries" && (
            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
                  No Contact Us messages yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#0D9488]" />
                        <span className="text-sm font-bold text-[#0F172A]">{inq.subject}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-600">
                        From: {inq.name} ({inq.email})
                      </p>
                      <p className="text-xs leading-relaxed text-slate-700">{inq.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInquiry(inq)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[#0F172A]">
              {confirmAction.type === "user"
                ? `Remove ${confirmAction.item.full_name}?`
                : `Delete "${confirmAction.item.title}"?`}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              {confirmAction.type === "user"
                ? `This will permanently remove ${confirmAction.item.email} along with all their posted roles, applications, and resumes.`
                : `This will permanently delete this listing and all associated applications.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  confirmAction.type === "user"
                    ? handleDeleteUser(confirmAction.item)
                    : handleDeleteJob(confirmAction.item)
                }
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Confirm Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
