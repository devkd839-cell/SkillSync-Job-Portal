import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Ban,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Globe,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import TrustBreakdownPanel from "./TrustBreakdownPanel";
import { getMatchBadgeStyle, getStatusBadgeStyle, APPLICATION_STATUSES } from "../utils/formatters";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function getUserRoleLabel(u) {
  if (u.role === "super_admin") return "Owner / Super Admin";
  if (u.role === "hr") return u.org_type === "college" ? "College Organizer" : "Corporate HR";
  return u.candidate_type === "employee" ? "Professional" : "Student";
}

function UserStatusBadge({ u }) {
  if (u.role === "super_admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F0CFC2] bg-[#FBF1EC] px-2 py-0.5 text-[10px] font-bold text-[#B34E31]">
        <Crown className="h-3 w-3" />
        Owner
      </span>
    );
  }
  if (u.is_blocked) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
        <Ban className="h-3 w-3" />
        Blocked
      </span>
    );
  }
  if (u.is_suspicious || !u.is_verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
        <ShieldAlert className="h-3 w-3" />
        Suspicious ({u.ai_trust_score}/100)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
      <ShieldCheck className="h-3 w-3" />
      Verified ({u.ai_trust_score}/100)
    </span>
  );
}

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

  // Full Profile Inspection Drawer State
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileTab, setProfileTab] = useState("overview");
  const [showProfileTrustAudit, setShowProfileTrustAudit] = useState(false);
  const [blockReasonInput, setBlockReasonInput] = useState("");
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Job Applicants Inspection Drawer State
  const [selectedJobApplicants, setSelectedJobApplicants] = useState(null);
  const [jobAppsLoading, setJobAppsLoading] = useState(false);
  const [jobAppSearch, setJobAppSearch] = useState("");
  const [jobAppStatusFilter, setJobAppStatusFilter] = useState("All");
  const [expandedAppId, setExpandedAppId] = useState(null);
  const [copiedAppEmailId, setCopiedAppEmailId] = useState(null);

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
      setError(err.message || "Failed to load admin console");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!selectedProfile && !profileLoading && !selectedJobApplicants) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e) {
      if (e.key === "Escape") {
        if (selectedJobApplicants) {
          closeJobApplicants();
        } else {
          closeProfile();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedProfile, profileLoading, selectedJobApplicants]);

  async function openJobApplicants(job) {
    setError("");
    setJobAppsLoading(true);
    setJobAppSearch("");
    setJobAppStatusFilter("All");
    setSelectedJobApplicants({ job, applicants_count: job.applications_count || 0, applicants: [], reports: [] });
    try {
      const res = await api.adminGetJobApplicants(job.id);
      setSelectedJobApplicants(res);
    } catch (err) {
      setError(err.message || "Could not load applicants for this listing");
      setSelectedJobApplicants(null);
    } finally {
      setJobAppsLoading(false);
    }
  }

  function closeJobApplicants() {
    setSelectedJobApplicants(null);
    setJobAppSearch("");
    setJobAppStatusFilter("All");
  }

  function notify(msg) {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(""), 4000);
  }

  async function openUserProfile(u) {
    setError("");
    setProfileLoading(true);
    setShowBlockForm(false);
    setShowProfileTrustAudit(false);
    setBlockReasonInput(u.blocked_reason || "");
    setSelectedProfile({ user: u, jobs_posted: [], applications: [], reports_filed: [], inquiries: [], profile_links: [], phones: [], resume: null });
    try {
      const detail = await api.adminGetUserProfile(u.id);
      setSelectedProfile(detail);
      if (detail.user.role === "hr") {
        setProfileTab("posts");
      } else if (detail.resume) {
        setProfileTab("resume");
      } else if (detail.applications.length > 0) {
        setProfileTab("applications");
      } else {
        setProfileTab("reports");
      }
    } catch (err) {
      setError(err.message || "Could not load user profile");
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }

  function closeProfile() {
    setSelectedProfile(null);
    setShowBlockForm(false);
    setShowProfileTrustAudit(false);
    setCopiedEmail(false);
  }

  async function handleUserAction(targetUser, action, reason = "") {
    setActionBusy(true);
    setError("");
    try {
      const updated = await api.adminUpdateUserTrust(targetUser.id, {
        action,
        blocked_reason: reason.trim() || undefined,
      });
      setUsers((prev) => prev.map((item) => (item.id === targetUser.id ? { ...item, ...updated } : item)));
      if (selectedProfile && selectedProfile.user.id === targetUser.id) {
        const refreshed = await api.adminGetUserProfile(targetUser.id);
        setSelectedProfile(refreshed);
      }
      if (action === "block") {
        setJobs((prev) =>
          prev.map((j) =>
            j.hr_id === targetUser.id ? { ...j, is_hidden: true, is_active: false } : j
          )
        );
        const hiddenNote = updated.jobs_hidden_count
          ? ` and paused ${updated.jobs_hidden_count} posted listing(s)`
          : "";
        notify(`Blocked ${targetUser.full_name}${hiddenNote}.`);
        setShowBlockForm(false);
      } else if (action === "unblock") {
        notify(`Unblocked & restored ${targetUser.full_name}.`);
      } else if (action === "flag") {
        notify(`Flagged ${targetUser.full_name} as suspicious.`);
      } else {
        notify(`Kept & verified ${targetUser.full_name}.`);
      }
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not update account status");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeleteUser(u) {
    try {
      await api.adminDeleteUser(u.id);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      setJobs((prev) => prev.filter((j) => j.hr_id !== u.id));
      setApplications((prev) => prev.filter((a) => a.candidate_id !== u.id));
      setConfirmAction(null);
      if (selectedProfile && selectedProfile.user.id === u.id) {
        closeProfile();
      }
      notify(`Removed ${u.full_name} (${u.email}).`);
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
      if (selectedProfile) {
        setSelectedProfile((prev) => ({
          ...prev,
          jobs_posted: prev.jobs_posted.map((j) =>
            j.id === job.id ? { ...j, ...updated } : j
          ),
        }));
      }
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
      if (selectedProfile) {
        setSelectedProfile((prev) => ({
          ...prev,
          jobs_posted: prev.jobs_posted.filter((j) => j.id !== job.id),
          user: { ...prev.user, jobs_count: Math.max(0, (prev.user.jobs_count || 1) - 1) },
        }));
      }
      setConfirmAction(null);
      notify(`Deleted "${job.title}".`);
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
      if (selectedProfile) {
        setSelectedProfile((prev) => ({
          ...prev,
          applications: prev.applications.filter((a) => a.id !== app.id),
          user: {
            ...prev.user,
            applications_count: Math.max(0, (prev.user.applications_count || 1) - 1),
          },
        }));
      }
      if (selectedJobApplicants) {
        setSelectedJobApplicants((prev) => ({
          ...prev,
          applicants: prev.applicants.filter((a) => a.id !== app.id),
          applicants_count: Math.max(0, (prev.applicants_count || 1) - 1),
        }));
      }
      setJobs((prev) =>
        prev.map((j) =>
          j.id === app.job_id
            ? { ...j, applications_count: Math.max(0, (j.applications_count || 1) - 1) }
            : j
        )
      );
      notify(`Removed application by ${app.candidate_name}.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not delete application");
    }
  }

  async function handleDeleteInquiry(inq) {
    try {
      await api.adminDeleteInquiry(inq.id);
      setInquiries((prev) => prev.filter((i) => i.id !== inq.id));
      if (selectedProfile) {
        setSelectedProfile((prev) => ({
          ...prev,
          inquiries: prev.inquiries.filter((i) => i.id !== inq.id),
        }));
      }
      notify(`Removed inquiry from ${inq.name}.`);
      api.adminOverview().then(setOverview).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not remove inquiry");
    }
  }

  function handleCopyEmail(email) {
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === "students" && !(u.role === "candidate" && u.candidate_type !== "employee")) return false;
      if (userFilter === "employees" && !(u.role === "candidate" && u.candidate_type === "employee")) return false;
      if (userFilter === "hr" && !(u.role === "hr" && u.org_type !== "college")) return false;
      if (userFilter === "college" && !(u.role === "hr" && u.org_type === "college")) return false;
      if (userFilter === "suspicious" && !u.is_suspicious) return false;
      if (userFilter === "blocked" && !u.is_blocked) return false;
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

  const profileUser = selectedProfile?.user;
  const isProfileOwner = profileUser?.role === "super_admin";

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0CFC2] bg-[#FBF1EC] px-3 py-0.5 text-xs font-bold text-[#B34E31]">
                <Crown className="h-3.5 w-3.5" />
                Platform Admin
              </span>
              <span className="text-xs font-medium text-[#78716C] break-all">{user.email}</span>
            </div>
            <h1 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-[#1C1917]">
              Welcome, {user.full_name}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#57534E]">
              Tap any person to open their full profile, linked accounts, posts, and moderation actions.
            </p>
            <p className="mt-1 font-hand text-lg font-semibold text-[#C2593B]">
              Keeping SkillSync safe & trustworthy.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:flex-wrap lg:pb-0">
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
                  className={`btn-press shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    tab === item.id
                      ? "bg-[#0F5C4D] text-white shadow-xs"
                      : "border border-[#E6E2DA] bg-[#FAF9F6] text-[#44403C] hover:border-[#0F5C4D]/50"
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
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: "Total Users", val: overview.total_users },
              { label: "Candidates", val: overview.total_candidates },
              { label: "HR & Colleges", val: overview.total_hrs },
              { label: "Flagged HRs", val: overview.suspicious_hrs, warn: overview.suspicious_hrs > 0 },
              { label: "Blocked", val: overview.blocked_users || 0, warn: (overview.blocked_users || 0) > 0 },
              { label: "Listings", val: overview.total_jobs },
              { label: "Hidden Posts", val: overview.hidden_jobs, warn: overview.hidden_jobs > 0 },
              { label: "Applications", val: overview.total_applications },
              { label: "Inquiries", val: overview.total_inquiries },
            ].map((s) => (
              <div
                key={s.label}
                className={`rounded-xl border p-3 ${
                  s.warn ? "border-rose-200 bg-rose-50" : "border-[#E6E2DA] bg-[#FAF9F6]"
                }`}
              >
                <p className="tabular-nums font-display text-lg font-semibold text-[#1C1917]">{s.val}</p>
                <p className="text-[11px] font-medium text-[#78716C]">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#C1DDD4] bg-[#EAF4F1] px-4 py-3 text-xs font-semibold text-[#0F5C4D] animate-fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 animate-fade-in">
          {error}
        </div>
      )}

      {(tab === "users" || tab === "jobs") && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === "users"
                  ? "Search by name, email, or organization..."
                  : "Search listings by title, company, or email..."
              }
              className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] py-2.5 pl-10 pr-3 text-sm sm:text-xs text-[#1C1917] placeholder:text-[#A8A29E] outline-none focus:border-[#0F5C4D] focus:bg-white"
            />
          </div>

          {tab === "users" && (
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar md:flex-wrap md:pb-0">
              {[
                { id: "all", label: "All" },
                { id: "students", label: "Students" },
                { id: "employees", label: "Professionals" },
                { id: "hr", label: "Corporate HR" },
                { id: "college", label: "Colleges" },
                { id: "suspicious", label: "Flagged" },
                { id: "blocked", label: "Blocked" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`btn-press shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    userFilter === f.id
                      ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                      : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/40"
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
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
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
                    onClick={() => openUserProfile(u)}
                    className={`card-warm cursor-pointer rounded-2xl border bg-white p-4 shadow-soft hover:border-[#0F5C4D]/55 flex flex-wrap items-center justify-between gap-4 ${
                      u.is_blocked ? "border-rose-200 bg-rose-50/30" : "border-[#E6E2DA]"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-bold ${
                          u.is_blocked
                            ? "bg-rose-100 text-rose-700"
                            : u.role === "hr"
                            ? "bg-[#EAF4F1] text-[#0F5C4D]"
                            : "bg-[#F3F0EA] text-[#44403C]"
                        }`}
                      >
                        {(u.full_name || "U").slice(0, 1).toUpperCase()}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#1C1917]">{u.full_name}</span>
                          <span className="rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-bold uppercase text-[#57534E]">
                            {getUserRoleLabel(u)}
                          </span>
                          <UserStatusBadge u={u} />
                        </div>
                        <p className="text-xs text-[#57534E] break-all">
                          {u.email}
                          {u.company_name ? ` • ${u.company_name}` : ""}
                          {u.role === "hr"
                            ? ` • ${u.jobs_count} ${u.jobs_count === 1 ? "post" : "posts"}`
                            : u.role === "candidate"
                            ? ` • ${u.applications_count} applications`
                            : ""}
                        </p>
                        {u.linkedin_or_cin_url && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5C4D] truncate max-w-md">
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{u.linkedin_or_cin_url}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openUserProfile(u)}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Profile
                      </button>
                      {!isOwner && u.is_blocked ? (
                        <button
                          type="button"
                          onClick={() => handleUserAction(u, "unblock")}
                          className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#C1DDD4] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F5C4D]"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Unblock
                        </button>
                      ) : !isOwner ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleUserAction(u, u.is_suspicious ? "keep" : "flag")
                          }
                          className={`btn-press rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            u.is_suspicious
                              ? "border-[#C1DDD4] bg-white text-[#0F5C4D]"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {u.is_suspicious ? "Keep" : "Flag"}
                        </button>
                      ) : null}
                      {!isOwner && (
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: "user", item: u })}
                          className="btn-press inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredUsers.length === 0 && (
                <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
                  No profiles match this filter.
                </div>
              )}
            </div>
          )}

          {tab === "jobs" && (
            <div className="space-y-3">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CompanyLogo
                      name={job.company_name}
                      logoUrl={job.logo_url}
                      companyDomain={job.company_domain}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-[#1C1917]">{job.title}</span>
                        <span className="rounded-lg bg-[#EAF4F1] px-2 py-0.5 text-[11px] font-semibold text-[#0F5C4D]">
                          {job.opportunity_type}
                        </span>
                        <span className="rounded-lg bg-[#F3F0EA] px-2 py-0.5 text-[11px] font-semibold text-[#57534E]">
                          {job.domain}
                        </span>
                        {job.is_hidden && (
                          <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Hidden ({job.flag_count})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#78716C] break-words">
                        {job.company_name} • {job.compensation_display} • Posted by{" "}
                        <button
                          type="button"
                          onClick={() => {
                            const owner = users.find((u) => u.id === job.hr_id);
                            if (owner) openUserProfile(owner);
                          }}
                          className="font-semibold text-[#0F5C4D] hover:underline"
                        >
                          {job.hr_name}
                        </button>{" "}
                        ({job.hr_contact_email}) • {job.applications_count} applicants
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openJobApplicants(job)}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8]"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Applicants ({job.applications_count})
                    </button>
                    {job.flag_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700">
                        <Flag className="h-3 w-3" />
                        {job.flag_count}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleJobVisibility(
                          job,
                          { is_hidden: !job.is_hidden, is_active: job.is_hidden, reset_flags: job.is_hidden },
                          job.is_hidden ? `Restored "${job.title}".` : `Hidden "${job.title}".`
                        )
                      }
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#44403C] hover:border-[#0F5C4D]"
                    >
                      {job.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {job.is_hidden ? "Restore" : "Hide"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: "job", item: job })}
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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
              {applications.map((app) => {
                const isExpanded = expandedAppId === app.id;
                return (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const cand = users.find((u) => u.id === app.candidate_id);
                              if (cand) openUserProfile(cand);
                            }}
                            className="text-sm font-bold text-[#1C1917] hover:text-[#0F5C4D] hover:underline"
                          >
                            {app.candidate_name}
                          </button>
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
                        <p className="text-xs text-[#57534E] break-words">
                          {app.candidate_email} →{" "}
                          <button
                            type="button"
                            onClick={() => {
                              const j = jobs.find((item) => item.id === app.job_id);
                              if (j) openJobApplicants(j);
                            }}
                            className="font-semibold text-[#0F5C4D] hover:underline"
                          >
                            {app.job_title}
                          </button>{" "}
                          at {app.company_name} ({app.opportunity_type})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                          className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {isExpanded ? "Hide Form" : "View Form"}
                        </button>
                        {app.resume_id && (
                          <button
                            type="button"
                            onClick={() =>
                              api.downloadResumeBlob(app.resume_id, app.resume_filename || "resume.pdf")
                            }
                            className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#44403C]"
                          >
                            <Download className="h-3.5 w-3.5 text-[#0F5C4D]" />
                            Resume
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteApplication(app)}
                          className="btn-press inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 space-y-3 text-xs animate-fade-in">
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Phone</p>
                            <p className="font-semibold text-[#1C1917]">{app.applicant_phone || "—"}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Education & Branch</p>
                            <p className="font-semibold text-[#1C1917]">{app.education_branch || "—"}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Experience / Type</p>
                            <p className="font-semibold text-[#1C1917] capitalize">
                              {app.experience_level || "—"} {app.applicant_type ? `• ${app.applicant_type}` : ""}
                            </p>
                          </div>
                        </div>
                        {app.skills_summary && (
                          <div>
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Skills Entered in Form</p>
                            <p className="mt-0.5 text-[#44403C]">{app.skills_summary}</p>
                          </div>
                        )}
                        {app.portfolio_url && (
                          <div>
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Portfolio / LinkedIn / GitHub</p>
                            <a
                              href={app.portfolio_url.startsWith("http") ? app.portfolio_url : `https://${app.portfolio_url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline break-all"
                            >
                              {app.portfolio_url}
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </div>
                        )}
                        {app.cover_note && (
                          <div className="rounded-lg border border-[#E6E2DA] bg-white p-3">
                            <p className="text-[10px] font-bold uppercase text-[#78716C]">Cover Note / Answer</p>
                            <p className="mt-1 text-[#44403C] leading-relaxed whitespace-pre-line">{app.cover_note}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "inquiries" && (
            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
                  No Contact Us messages yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#0F5C4D] shrink-0" />
                        <span className="text-sm font-bold text-[#1C1917]">{inq.subject}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#57534E]">
                        From: {inq.name} ({inq.email})
                      </p>
                      <p className="text-xs leading-relaxed text-[#78716C]">{inq.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInquiry(inq)}
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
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

      {/* Full User Profile Inspection Drawer (portaled to body so header never clips it) */}
      {selectedProfile &&
        createPortal(
          <div
            className="inner-human fixed inset-0 z-[80] flex justify-end bg-[#1C1917]/45 backdrop-blur-xs animate-fade-in"
            onClick={closeProfile}
          >
            <div
              role="dialog"
              aria-label={`Profile of ${profileUser.full_name}`}
              className="h-[100dvh] w-full max-w-3xl overflow-hidden bg-[#FAF9F6] text-[#1C1917] shadow-float sm:border-l sm:border-[#E6E2DA] flex flex-col animate-drawer-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#E6E2DA] bg-white px-4 py-4 sm:px-6">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold ${
                    profileUser.is_blocked
                      ? "bg-rose-100 text-rose-700"
                      : profileUser.role === "hr"
                      ? "bg-[#EAF4F1] text-[#0F5C4D]"
                      : "bg-[#F3F0EA] text-[#1C1917]"
                  }`}
                >
                  {(profileUser.full_name || "U").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917]">
                      {profileUser.full_name}
                    </h2>
                    <span className="rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#57534E]">
                      {getUserRoleLabel(profileUser)}
                    </span>
                    <UserStatusBadge u={profileUser} />
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
                    <span className="inline-flex items-center gap-1 break-all">
                      <Mail className="h-3.5 w-3.5 text-[#0F5C4D]" />
                      {profileUser.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(profileUser.email)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6E2DA] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#44403C] hover:border-[#0F5C4D]"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3 w-3 text-[#0F5C4D]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                    <span className="inline-flex items-center gap-1 text-[#78716C]">
                      <Calendar className="h-3 w-3" />
                      Joined {formatDate(profileUser.created_at)}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProfile}
                aria-label="Close profile drawer"
                className="shrink-0 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-2 text-[#57534E] hover:bg-[#F3F0EA] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Dossier Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {profileUser.is_blocked && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 space-y-1">
                  <p className="flex items-center gap-1.5 font-bold">
                    <Ban className="h-4 w-4" />
                    This account is currently blocked
                  </p>
                  <p>
                    {profileUser.blocked_reason || "Login and API access are disabled, and posted listings are hidden."}
                  </p>
                </div>
              )}

              {/* Identity, Contact & Linked Profiles */}
              <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 sm:p-5 shadow-soft space-y-4">
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  Account Details & Linked Profiles
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                      Email ID
                    </p>
                    <p className="mt-1 font-semibold text-[#1C1917] break-all">
                      {profileUser.email}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                      Organization / Affiliation
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#1C1917]">
                      <Building2 className="h-3.5 w-3.5 text-[#0F5C4D] shrink-0" />
                      <span>{profileUser.company_name || "Individual Candidate"}</span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                      Phone Number(s)
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-[#1C1917]">
                      <Phone className="h-3.5 w-3.5 text-[#0F5C4D] shrink-0" />
                      <span>
                        {selectedProfile.phones?.length > 0
                          ? selectedProfile.phones.join(" • ")
                          : "Not provided"}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                      Verification Note
                    </p>
                    <p className="mt-1 font-medium text-[#44403C]">
                      {profileUser.ai_verification_notes || "No notes recorded"}
                    </p>
                  </div>
                </div>

                {/* All Linked Profiles (LinkedIn, Website, GitHub, Portfolio) */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Linked Profiles & URLs ({selectedProfile.profile_links?.length || 0})
                  </p>
                  {selectedProfile.profile_links?.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedProfile.profile_links.map((lk) => (
                        <a
                          key={lk.url}
                          href={lk.url.startsWith("http") ? lk.url : `https://${lk.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8] max-w-full"
                        >
                          {lk.label === "Official Website" ? (
                            <Globe className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Link2 className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate max-w-[240px]">{lk.label}: {lk.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#78716C]">
                      No LinkedIn, website, GitHub, or portfolio links attached yet.
                    </p>
                  )}
                </div>

                {selectedProfile.trust_breakdown && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowProfileTrustAudit((prev) => !prev)}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {showProfileTrustAudit ? "Hide DNS & Trust Audit" : "Inspect DNS & Trust Audit"}
                      {showProfileTrustAudit ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {showProfileTrustAudit && (
                      <div className="mt-3">
                        <TrustBreakdownPanel
                          trustBreakdown={selectedProfile.trust_breakdown}
                          title="Live Organization DNS & Safety Audit"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Activity Tabs */}
              {profileLoading ? (
                <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
                  Loading full profile history...
                </div>
              ) : (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {[
                      {
                        id: "posts",
                        label: `Posted Listings (${selectedProfile.jobs_posted?.length || 0})`,
                        icon: Briefcase,
                      },
                      {
                        id: "resume",
                        label: selectedProfile.resume ? "Resume & Skills" : "Resume (None)",
                        icon: FileText,
                      },
                      {
                        id: "applications",
                        label: `Applications (${selectedProfile.applications?.length || 0})`,
                        icon: CheckCircle2,
                      },
                      {
                        id: "reports",
                        label: `Reports & Messages (${
                          (selectedProfile.reports_filed?.length || 0) +
                          (selectedProfile.inquiries?.length || 0)
                        })`,
                        icon: Flag,
                      },
                    ].map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setProfileTab(t.id)}
                          className={`btn-press shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            profileTab === t.id
                              ? "bg-[#0F5C4D] text-white"
                              : "border border-[#E6E2DA] bg-white text-[#44403C] hover:border-[#0F5C4D]/40"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab: Posted Listings */}
                  {profileTab === "posts" && (
                    <div className="space-y-3">
                      {selectedProfile.jobs_posted?.length === 0 ? (
                        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-8 text-center text-xs text-[#78716C]">
                          This user has not posted any jobs, internships, or hackathons.
                        </div>
                      ) : (
                        selectedProfile.jobs_posted.map((job) => (
                          <div
                            key={job.id}
                            className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-display text-base font-semibold text-[#1C1917]">
                                    {job.title}
                                  </span>
                                  <span className="rounded-lg bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                                    {job.opportunity_type}
                                  </span>
                                  {job.is_hidden && (
                                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                      Hidden
                                    </span>
                                  )}
                                  {job.flag_count > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                      <Flag className="h-2.5 w-2.5" />
                                      {job.flag_count} flag(s)
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-[#57534E]">
                                  {job.company_name} • {job.domain} • {job.location} ({job.work_mode}) •{" "}
                                  <strong className="text-[#1C1917]">{job.compensation_display}</strong> •{" "}
                                  {job.applications_count} applicants
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openJobApplicants(job)}
                                  className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F5C4D]"
                                >
                                  <Users className="h-3 w-3" />
                                  Applicants ({job.applications_count})
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleJobVisibility(
                                      job,
                                      { is_hidden: !job.is_hidden, is_active: job.is_hidden, reset_flags: job.is_hidden },
                                      job.is_hidden ? `Restored "${job.title}".` : `Hidden "${job.title}".`
                                    )
                                  }
                                  className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-semibold text-[#44403C]"
                                >
                                  {job.is_hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                  {job.is_hidden ? "Restore" : "Hide"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "job", item: job })}
                                  className="btn-press inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete
                                </button>
                              </div>
                            </div>

                            <p className="text-xs leading-relaxed text-[#57534E] whitespace-pre-line">
                              {job.description}
                            </p>

                            {job.required_skills?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {job.required_skills.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}

                            {job.reports?.length > 0 && (
                              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 space-y-1.5 text-xs">
                                <p className="font-bold text-rose-800">
                                  Community reports on this post ({job.reports.length})
                                </p>
                                {job.reports.map((rep) => (
                                  <p key={rep.id} className="text-rose-700">
                                    • <strong>{rep.reason}</strong>
                                    {rep.details ? ` — “${rep.details}”` : ""} (by {rep.reporter_name}, {rep.reporter_email})
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Tab: Resume & Skills */}
                  {profileTab === "resume" && (
                    <div className="space-y-3">
                      {!selectedProfile.resume ? (
                        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-8 text-center text-xs text-[#78716C]">
                          No resume uploaded for this profile.
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-[#1C1917]">
                                {selectedProfile.resume.filename}
                              </h4>
                              <p className="text-xs text-[#78716C]">
                                {selectedProfile.resume.detected_domain} •{" "}
                                {selectedProfile.resume.education_branch} •{" "}
                                {selectedProfile.resume.experience_level}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="tabular-nums rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1 text-xs font-bold text-[#0F5C4D]">
                                ATS {selectedProfile.resume.ats_score}/100
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  api.downloadResumeBlob(
                                    selectedProfile.resume.id,
                                    selectedProfile.resume.filename
                                  )
                                }
                                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download PDF
                              </button>
                            </div>
                          </div>

                          {selectedProfile.resume.extracted_skills?.length > 0 && (
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                                Extracted Skills
                              </p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {selectedProfile.resume.extracted_skills.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-medium text-[#44403C]"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {selectedProfile.resume.projects?.length > 0 && (
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                                Projects
                              </p>
                              <ul className="mt-1.5 space-y-1 text-xs text-[#57534E]">
                                {selectedProfile.resume.projects.map((p, idx) => (
                                  <li key={idx}>• {p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab: Applications Submitted */}
                  {profileTab === "applications" && (
                    <div className="space-y-3">
                      {selectedProfile.applications?.length === 0 ? (
                        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-8 text-center text-xs text-[#78716C]">
                          This user has not applied to any listings yet.
                        </div>
                      ) : (
                        selectedProfile.applications.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#1C1917]">
                                  {app.job_title} • {app.company_name}
                                </p>
                                <p className="text-xs text-[#78716C]">
                                  Applied {formatDate(app.applied_at)} • {app.education_branch || "—"}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeStyle(
                                    app.status
                                  )}`}
                                >
                                  {app.status}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteApplication(app)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700"
                                  title="Remove application"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            {app.cover_note && (
                              <p className="text-xs italic text-[#57534E]">“{app.cover_note}”</p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Tab: Reports Filed & Inquiries */}
                  {profileTab === "reports" && (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                          Reports Filed by User ({selectedProfile.reports_filed?.length || 0})
                        </h4>
                        {selectedProfile.reports_filed?.length > 0 ? (
                          <div className="space-y-2 text-xs">
                            {selectedProfile.reports_filed.map((r) => (
                              <div key={r.id} className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
                                <p className="font-bold text-[#1C1917]">
                                  {r.job_title} ({r.company_name})
                                </p>
                                <p className="text-[#57534E]">{r.reason}</p>
                                {r.details && <p className="text-[#78716C] italic">“{r.details}”</p>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[#78716C]">No reports filed by this user.</p>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                          Contact Inquiries ({selectedProfile.inquiries?.length || 0})
                        </h4>
                        {selectedProfile.inquiries?.length > 0 ? (
                          <div className="space-y-2 text-xs">
                            {selectedProfile.inquiries.map((inq) => (
                              <div
                                key={inq.id}
                                className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3 flex items-start justify-between gap-3"
                              >
                                <div>
                                  <p className="font-bold text-[#1C1917]">{inq.subject}</p>
                                  <p className="text-[#57534E]">{inq.message}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInquiry(inq)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 shrink-0"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[#78716C]">No contact messages from this email.</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Optional Block Reason Form */}
              {showBlockForm && !isProfileOwner && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-3 animate-fade-in">
                  <p className="text-xs font-bold text-rose-800">
                    Block {profileUser.full_name} — pauses all their posts & disables login
                  </p>
                  <input
                    type="text"
                    value={blockReasonInput}
                    onChange={(e) => setBlockReasonInput(e.target.value)}
                    placeholder="Optional reason (e.g., asking candidates for fees / spam)..."
                    className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-[#1C1917] outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBlockForm(false)}
                      className="rounded-xl border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#57534E]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleUserAction(profileUser, "block", blockReasonInput)}
                      className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {actionBusy ? "Blocking..." : "Confirm Block"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Moderation Action Bar: Keep / Flag Suspicious / Block / Remove */}
            {!isProfileOwner && (
              <div className="shrink-0 safe-pb border-t border-[#E6E2DA] bg-white px-4 pt-3 sm:px-6 sm:py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleUserAction(profileUser, "keep")}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E] disabled:opacity-50"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Keep
                    </button>

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleUserAction(profileUser, "flag")}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Flag Suspicious
                    </button>

                    {profileUser.is_blocked ? (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleUserAction(profileUser, "unblock")}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3.5 py-2 text-xs font-semibold text-[#0F5C4D] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Unblock
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => setShowBlockForm((prev) => !prev)}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-100 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-200 disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Block
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setConfirmAction({ type: "user", item: profileUser })}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {selectedJobApplicants &&
        createPortal(
          <div
            className="inner-human fixed inset-0 z-[85] flex justify-end bg-[#1C1917]/50 backdrop-blur-xs animate-fade-in"
            onClick={closeJobApplicants}
          >
            <div
              role="dialog"
              aria-label={`Applicants for ${selectedJobApplicants.job.title}`}
              className="h-[100dvh] w-full max-w-3xl overflow-hidden bg-[#FAF9F6] text-[#1C1917] shadow-float sm:border-l sm:border-[#E6E2DA] flex flex-col animate-drawer-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#E6E2DA] bg-white px-4 py-4 sm:px-6">
                <div className="flex items-start gap-3 min-w-0">
                  <CompanyLogo
                    name={selectedJobApplicants.job.company_name}
                    logoUrl={selectedJobApplicants.job.logo_url}
                    companyDomain={selectedJobApplicants.job.company_domain}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                        {selectedJobApplicants.job.opportunity_type}
                      </span>
                      <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-[11px] font-bold text-[#1C1917] tabular-nums">
                        {selectedJobApplicants.applicants_count} Applied
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#1C1917]">
                      {selectedJobApplicants.job.title}
                    </h2>
                    <p className="text-xs text-[#57534E]">
                      {selectedJobApplicants.job.company_name} • {selectedJobApplicants.job.domain} •{" "}
                      {selectedJobApplicants.job.compensation_display} • {selectedJobApplicants.job.location}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeJobApplicants}
                  aria-label="Close applicants drawer"
                  className="shrink-0 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-2 text-[#57534E] hover:bg-[#F3F0EA] hover:text-[#1C1917]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Filter Bar */}
              <div className="shrink-0 border-b border-[#E6E2DA] bg-white px-4 py-3 sm:px-6 space-y-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                  <input
                    type="text"
                    value={jobAppSearch}
                    onChange={(e) => setJobAppSearch(e.target.value)}
                    placeholder="Search applicant name, email, skill, or college..."
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm sm:text-xs text-[#1C1917] placeholder:text-[#A8A29E] outline-none focus:border-[#0F5C4D] focus:bg-white"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {["All", ...APPLICATION_STATUSES].map((st) => {
                    const count =
                      st === "All"
                        ? selectedJobApplicants.applicants.length
                        : selectedJobApplicants.applicants.filter((a) => a.status === st).length;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setJobAppStatusFilter(st)}
                        className={`btn-press shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                          jobAppStatusFilter === st
                            ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                            : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/40"
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Applicants List */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
                {jobAppsLoading ? (
                  <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center text-xs text-[#78716C]">
                    Loading applicants & full form submissions...
                  </div>
                ) : (() => {
                  const q = jobAppSearch.trim().toLowerCase();
                  const list = selectedJobApplicants.applicants.filter((a) => {
                    if (jobAppStatusFilter !== "All" && a.status !== jobAppStatusFilter) return false;
                    if (!q) return true;
                    return (
                      (a.candidate_name || "").toLowerCase().includes(q) ||
                      (a.candidate_email || "").toLowerCase().includes(q) ||
                      (a.education_branch || "").toLowerCase().includes(q) ||
                      (a.skills_summary || "").toLowerCase().includes(q) ||
                      (a.cover_note || "").toLowerCase().includes(q)
                    );
                  });

                  if (list.length === 0) {
                    return (
                      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center space-y-1">
                        <Users className="mx-auto h-8 w-8 text-[#A8A29E]" />
                        <p className="font-display text-base font-semibold text-[#1C1917]">
                          {selectedJobApplicants.applicants.length === 0
                            ? "No one has applied yet"
                            : "No applicants match this filter"}
                        </p>
                        <p className="text-xs text-[#78716C]">
                          {selectedJobApplicants.applicants.length === 0
                            ? "When candidates submit applications, their full form answers and resumes will appear here."
                            : "Try clearing the search or choosing 'All'."}
                        </p>
                      </div>
                    );
                  }

                  return list.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-[#E6E2DA] bg-white p-4 sm:p-5 shadow-soft space-y-3.5"
                    >
                      {/* Top row */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const cand = users.find((u) => u.id === app.candidate_id);
                                closeJobApplicants();
                                if (cand) openUserProfile(cand);
                              }}
                              className="font-display text-base font-semibold text-[#1C1917] hover:text-[#0F5C4D] hover:underline"
                            >
                              {app.candidate_name}
                            </button>
                            <span
                              className={`tabular-nums rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getMatchBadgeStyle(
                                app.match_score
                              )}`}
                            >
                              {Math.round(app.match_score)}% Match
                            </span>
                            {app.ats_score !== null && app.ats_score !== undefined && (
                              <span className="tabular-nums rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#57534E]">
                                ATS {app.ats_score}/100
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeStyle(
                                app.status
                              )}`}
                            >
                              {app.status}
                            </span>
                            {app.candidate_is_blocked && (
                              <span className="rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                Blocked Account
                              </span>
                            )}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
                            <span className="inline-flex items-center gap-1 break-all">
                              <Mail className="h-3.5 w-3.5 text-[#0F5C4D]" />
                              {app.candidate_email}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(app.candidate_email);
                                setCopiedAppEmailId(app.id);
                                setTimeout(() => setCopiedAppEmailId(null), 1600);
                              }}
                              className="inline-flex items-center gap-1 rounded border border-[#E6E2DA] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#44403C]"
                            >
                              {copiedAppEmailId === app.id ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-[#0F5C4D]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" />
                                  Copy
                                </>
                              )}
                            </button>
                            <span className="inline-flex items-center gap-1 text-[#78716C]">
                              <Calendar className="h-3 w-3" />
                              Applied {formatDate(app.applied_at)}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {app.resume_id && (
                            <button
                              type="button"
                              onClick={() =>
                                api.downloadResumeBlob(app.resume_id, app.resume_filename || "resume.pdf")
                              }
                              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B4A3E]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Resume PDF
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteApplication(app)}
                            className="btn-press rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
                            title="Remove application"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Everything written during form filling */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                            Phone
                          </p>
                          <p className="mt-0.5 font-semibold text-[#1C1917]">
                            {app.applicant_phone || "Not provided"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                            Degree & Branch
                          </p>
                          <p className="mt-0.5 font-semibold text-[#1C1917]">
                            {app.education_branch || "Not provided"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                            Experience & Status
                          </p>
                          <p className="mt-0.5 font-semibold text-[#1C1917] capitalize">
                            {app.experience_level || "—"}{app.applicant_type ? ` • ${app.applicant_type}` : ""}
                          </p>
                        </div>
                      </div>

                      {app.cover_note && (
                        <div className="rounded-xl border border-[#C1DDD4] bg-[#EAF4F1]/45 p-3.5 text-xs">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C4D]">
                            What they wrote (Cover Note)
                          </p>
                          <p className="mt-1 leading-relaxed text-[#1C1917] whitespace-pre-line">
                            {app.cover_note}
                          </p>
                        </div>
                      )}

                      {app.skills_summary && (
                        <div className="text-xs">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                            Skills Entered on Form
                          </p>
                          <p className="mt-1 text-[#44403C]">{app.skills_summary}</p>
                        </div>
                      )}

                      {(app.matched_skills?.length > 0 || app.missing_skills?.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 text-[10px]">
                          {app.matched_skills?.map((s) => (
                            <span
                              key={`m-${s}`}
                              className="rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 font-bold text-[#0F5C4D]"
                            >
                              ✓ {s}
                            </span>
                          ))}
                          {app.missing_skills?.map((s) => (
                            <span
                              key={`x-${s}`}
                              className="rounded-full border border-[#F0CFC2] bg-[#FBF1EC] px-2 py-0.5 font-semibold text-[#B34E31]"
                            >
                              Missing: {s}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Links (Portfolio / Resume links) */}
                      {(app.portfolio_url || app.resume_links?.length > 0) && (
                        <div className="flex flex-wrap gap-2">
                          {Array.from(new Set([app.portfolio_url, ...(app.resume_links || [])].filter(Boolean))).map((link) => (
                            <a
                              key={link}
                              href={link.startsWith("http") ? link : `https://${link}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#0F5C4D] hover:border-[#0F5C4D]"
                            >
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span className="truncate max-w-[240px]">{link}</span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}

                      {app.resume_projects?.length > 0 && (
                        <div className="text-xs border-t border-[#F0EDE6] pt-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                            Projects from Resume
                          </p>
                          <ul className="mt-1 space-y-0.5 text-[#57534E]">
                            {app.resume_projects.map((p, idx) => (
                              <li key={idx}>• {p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ));
                })()}

                {/* Community reports on this listing */}
                {selectedJobApplicants.reports?.length > 0 && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-2 text-xs">
                    <p className="font-bold text-rose-800">
                      Community reports on this listing ({selectedJobApplicants.reports.length})
                    </p>
                    {selectedJobApplicants.reports.map((rep) => (
                      <p key={rep.id} className="text-rose-700">
                        • <strong>{rep.reason}</strong>
                        {rep.details ? ` — “${rep.details}”` : ""} (by {rep.reporter_name}, {rep.reporter_email})
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="shrink-0 safe-pb flex items-center justify-between gap-2 border-t border-[#E6E2DA] bg-white px-4 pt-3 sm:px-6 sm:py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    const poster = users.find((u) => u.id === selectedJobApplicants.job.hr_id);
                    closeJobApplicants();
                    if (poster) openUserProfile(poster);
                  }}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#0F5C4D]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#0F5C4D]" />
                  Open Poster Profile ({selectedJobApplicants.job.hr_name})
                </button>
                <button
                  type="button"
                  onClick={closeJobApplicants}
                  className="btn-press rounded-xl bg-[#0F5C4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {confirmAction &&
        createPortal(
          <div className="inner-human fixed inset-0 z-[90] flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-xs animate-fade-in">
            <div className="w-full max-w-md rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-float space-y-4 text-[#1C1917] animate-toast-in">
              <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                {confirmAction.type === "user"
                  ? `Remove ${confirmAction.item.full_name}?`
                  : `Delete "${confirmAction.item.title}"?`}
              </h3>
              <p className="text-xs leading-relaxed text-[#57534E]">
                {confirmAction.type === "user"
                  ? `This will permanently remove ${confirmAction.item.email} along with all their posted roles, applications, and resumes.`
                  : `This will permanently delete this listing and all associated applications.`}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="btn-press rounded-xl border border-[#E6E2DA] bg-white px-4 py-2 text-xs font-semibold text-[#57534E]"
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
                  className="btn-press rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm Remove
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
