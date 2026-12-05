import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Briefcase,
  FileCheck2,
  Filter,
  Lock,
  LogOut,
  Search,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { api } from "./api";
import AuthView from "./components/AuthView";
import ApplicationTracker from "./components/ApplicationTracker";
import HomePage from "./components/HomePage";
import HrPortal from "./components/HrPortal";
import JobCard from "./components/JobCard";
import JobDetailDrawer from "./components/JobDetailDrawer";
import { LiveMatchToastStack, NotificationBell } from "./components/NotificationCenter";
import ResumeStudio from "./components/ResumeStudio";
import SiteFooter from "./components/SiteFooter";
import SuperAdminPortal from "./components/SuperAdminPortal";
import { DOMAIN_OPTIONS, OPPORTUNITY_TYPES, WORK_MODES } from "./utils/formatters";

export default function App() {
  const [user, setUser] = useState(null);
  const [authViewMode, setAuthViewMode] = useState(null);
  const [initialDemoOtp, setInitialDemoOtp] = useState("");
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("jobs");

  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resume, setResume] = useState(null);
  const [samples, setSamples] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [selectedJob, setSelectedJob] = useState(null);
  const [openDrawerWithForm, setOpenDrawerWithForm] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [bannerError, setBannerError] = useState("");

  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("All");
  const [workModeFilter, setWorkModeFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [orgTypeFilter, setOrgTypeFilter] = useState("All");
  const [minPackage, setMinPackage] = useState("0");
  const [minMatch, setMinMatch] = useState("0");
  const [strictDomain, setStrictDomain] = useState(true);

  const seenNotifIdsRef = useRef(new Set());
  const quickUploadRef = useRef(null);
  const [quickUploading, setQuickUploading] = useState(false);

  const fetchCandidateData = useCallback(async () => {
    setJobsLoading(true);
    try {
      const [resumeRes, appsRes, savedRes, notifsRes, samplesRes] = await Promise.all([
        api.getMyResume().catch(() => null),
        api.listMyApplications().catch(() => []),
        api.listSavedJobs().catch(() => []),
        api.listNotifications().catch(() => []),
        api.listSampleResumes().catch(() => []),
      ]);
      setResume(resumeRes);
      setApplications(appsRes);
      setSavedJobs(savedRes);
      setNotifications(notifsRes);
      setSamples(samplesRes);
      const unreadOnLogin = notifsRes.filter((n) => !n.is_read);
      if (unreadOnLogin.length > 0) {
        setToasts(unreadOnLogin.slice(0, 3));
      }
      notifsRes.forEach((n) => seenNotifIdsRef.current.add(n.id));
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const fetchJobs = useCallback(async () => {
    if (!user || user.role !== "candidate") return;
    setJobsLoading(true);
    try {
      const list = await api.listJobs({
        search,
        domain: domainFilter,
        work_mode: workModeFilter,
        opportunity_type: typeFilter,
        org_type: orgTypeFilter,
        min_package_lpa: Number(minPackage) > 0 ? minPackage : undefined,
        min_match: Number(minMatch) > 0 ? minMatch : undefined,
        strict_domain: strictDomain,
      });
      setJobs(list);
    } catch (err) {
      setBannerError(err.message || "Failed to load jobs");
    } finally {
      setJobsLoading(false);
    }
  }, [
    user,
    search,
    domainFilter,
    workModeFilter,
    typeFilter,
    orgTypeFilter,
    minPackage,
    minMatch,
    strictDomain,
  ]);

  useEffect(() => {
    const token = localStorage.getItem("skillsync_token");
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((me) => {
        setUser(me);
      })
      .catch(() => {
        localStorage.removeItem("skillsync_token");
      })
      .finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    if (user && user.role === "candidate") {
      fetchCandidateData();
    }
  }, [user, fetchCandidateData]);

  useEffect(() => {
    if (user && user.role === "candidate") {
      const timer = setTimeout(() => {
        fetchJobs();
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [user, fetchJobs]);

  useEffect(() => {
    if (!user || user.role !== "candidate") return;
    const interval = setInterval(async () => {
      try {
        const latest = await api.listNotifications();
        setNotifications(latest);
        const unseen = latest.filter((n) => !seenNotifIdsRef.current.has(n.id) && !n.is_read);
        if (unseen.length > 0) {
          unseen.forEach((n) => seenNotifIdsRef.current.add(n.id));
          setToasts((prev) => [...unseen.slice(0, 2), ...prev].slice(0, 3));
          fetchJobs();
        }
      } catch {
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [user, fetchJobs]);

  function handleAuthSuccess(authRes) {
    localStorage.setItem("skillsync_token", authRes.access_token);
    seenNotifIdsRef.current = new Set();
    setToasts([]);
    setInitialDemoOtp(authRes.demo_otp || "");
    setUser(authRes.user);
    setAuthViewMode(null);
    setActiveTab("jobs");
  }

  function handleLogout() {
    localStorage.removeItem("skillsync_token");
    setUser(null);
    setAuthViewMode(null);
    setInitialDemoOtp("");
    setResume(null);
    setJobs([]);
    setApplications([]);
    setSavedJobs([]);
    setNotifications([]);
    setToasts([]);
    setSelectedJob(null);
  }

  async function handleResumeUploaded(uploadRes) {
    setResume(uploadRes.resume);
    setDomainFilter("All");
    setStrictDomain(true);
    const [notifsRes] = await Promise.all([api.listNotifications(), fetchJobs()]);
    setNotifications(notifsRes);
    notifsRes.forEach((n) => seenNotifIdsRef.current.add(n.id));
    if (notifsRes.length > 0) {
      setToasts(notifsRes.slice(0, 2));
    }
  }

  async function handleQuickResumeUpload(file) {
    if (!file) return;
    setBannerError("");
    setQuickUploading(true);
    try {
      const res = await api.uploadResume(file);
      await handleResumeUploaded(res);
    } catch (err) {
      setBannerError(err.message || "Could not parse uploaded resume");
    } finally {
      setQuickUploading(false);
    }
  }

  function handleApplicationSubmitted(jobId, app) {
    setApplications((prev) => [app, ...prev]);
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, is_applied: true, application_status: app.status } : j
      )
    );
    setSavedJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, is_applied: true, application_status: app.status } : j
      )
    );
    setNotifications((prev) => prev.map((n) => (n.job_id === jobId ? { ...n, is_applied: true } : n)));
    setToasts((prev) => prev.map((t) => (t.job_id === jobId ? { ...t, is_applied: true } : t)));
    if (selectedJob && selectedJob.id === jobId) {
      setSelectedJob((prev) => ({ ...prev, is_applied: true, application_status: app.status }));
    }
    setOpenDrawerWithForm(false);
  }

  function handleJobReported(jobId, reportRes) {
    if (reportRes.is_hidden) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setSavedJobs((prev) => prev.filter((j) => j.id !== jobId));
      setSelectedJob(null);
    } else {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId ? { ...j, flag_count: reportRes.flag_count, is_flagged_by_me: true } : j
        )
      );
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob((prev) => ({
          ...prev,
          flag_count: reportRes.flag_count,
          is_flagged_by_me: true,
        }));
      }
    }
  }

  async function handleToggleSave(jobId) {
    try {
      const res = await api.toggleSaveJob(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_saved: res.saved } : j)));
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob((prev) => ({ ...prev, is_saved: res.saved }));
      }
      const updatedSaved = await api.listSavedJobs();
      setSavedJobs(updatedSaved);
    } catch (err) {
      setBannerError(err.message || "Could not update saved job");
    }
  }

  async function openJobDrawerById(jobId, withForm = false) {
    const existing = jobs.find((j) => j.id === jobId) || savedJobs.find((j) => j.id === jobId);
    if (existing) {
      setOpenDrawerWithForm(withForm);
      setSelectedJob(existing);
      return;
    }
    try {
      const detail = await api.getJob(jobId);
      setOpenDrawerWithForm(withForm);
      setSelectedJob(detail);
    } catch (err) {
      setBannerError(err.message || "Could not load job details");
    }
  }

  async function handleMarkRead(notifId) {
    await api.markNotificationRead(notifId).catch(() => {});
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n)));
  }

  async function handleMarkAllRead() {
    await api.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (domainFilter !== "All") count += 1;
    if (workModeFilter !== "All") count += 1;
    if (typeFilter !== "All") count += 1;
    if (orgTypeFilter !== "All") count += 1;
    if (Number(minPackage) > 0) count += 1;
    if (Number(minMatch) > 0) count += 1;
    return count;
  }, [domainFilter, workModeFilter, typeFilter, orgTypeFilter, minPackage, minMatch]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center text-sm font-medium text-slate-500">
        Loading SkillSync...
      </div>
    );
  }

  if (!user) {
    if (authViewMode) {
      return (
        <AuthView
          initialMode={authViewMode}
          onBackToHome={() => setAuthViewMode(null)}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }
    return <HomePage onNavigateAuth={(mode) => setAuthViewMode(mode)} />;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                <Sparkles className="h-4 w-4 text-teal-400" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">SkillSync</span>
            </div>

            {user.role === "candidate" && (
              <nav className="hidden md:flex items-center gap-1">
                {[
                  { id: "jobs", label: "Discover Opportunities", icon: Briefcase },
                  { id: "resume", label: "Resume & ATS Engine", icon: FileCheck2 },
                  {
                    id: "applications",
                    label: `My Applications (${applications.length})`,
                    icon: SlidersHorizontal,
                  },
                  { id: "saved", label: `Saved (${savedJobs.length})`, icon: Bookmark },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user.role === "candidate" && (
              <NotificationBell
                notifications={notifications}
                onStartApplyById={(jobId) => openJobDrawerById(jobId, true)}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
              />
            )}

            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5">
              <div className="text-right">
                <p className="text-xs font-bold text-[#0F172A] leading-none">{user.full_name}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {user.role === "super_admin"
                    ? "Owner • Super Admin"
                    : user.role === "hr"
                    ? user.org_type === "college"
                      ? "College Organizer"
                      : "Corporate HR"
                    : user.candidate_type === "employee"
                    ? "Employee"
                    : "Student"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {user.role === "candidate" && (
          <div className="flex md:hidden overflow-x-auto border-t border-slate-100 px-4 py-2 gap-1.5">
            {[
              { id: "jobs", label: "Explore" },
              { id: "resume", label: "Resume & ATS" },
              { id: "applications", label: `Applied (${applications.length})` },
              { id: "saved", label: `Saved (${savedJobs.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeTab === item.id ? "bg-[#0F172A] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {bannerError && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            <span>{bannerError}</span>
            <button type="button" onClick={() => setBannerError("")} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {user.role === "super_admin" ? (
          <SuperAdminPortal user={user} />
        ) : user.role === "hr" ? (
          <HrPortal
            user={user}
            initialDemoOtp={initialDemoOtp}
            onUserUpdated={(updated) => setUser(updated)}
          />
        ) : (
          <>
            {activeTab === "jobs" && (
              <div className="space-y-6">
                {!resume ? (
                  <div className="rounded-xl border border-teal-200 bg-gradient-to-r from-white to-teal-50/50 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                          <Sparkles className="h-3 w-3 text-[#0D9488]" />
                          AI Resume, Fix Editor & Domain Lock Ready
                        </div>
                        <h2 className="text-base font-bold text-[#0F172A]">
                          Upload your resume to auto-fill applications, check ATS score & unlock domain-locked alerts
                        </h2>
                        <p className="text-xs text-slate-600">
                          Or click any role below to review full Company Overview, JD & CTC and apply manually without a resume.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          ref={quickUploadRef}
                          type="file"
                          accept=".pdf,.docx,.doc"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleQuickResumeUpload(f);
                            e.target.value = "";
                          }}
                        />
                        <button
                          type="button"
                          disabled={quickUploading}
                          onClick={() => quickUploadRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                        >
                          <UploadCloud className="h-4 w-4" />
                          {quickUploading ? "Parsing Resume..." : "Upload Resume (PDF/DOCX)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("resume")}
                          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          ATS Studio & 6 Samples
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
                        <Lock className="h-3.5 w-3.5 text-[#0D9488]" />
                        Domain: {resume.detected_domain}
                      </span>
                      <span className="tabular-nums rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0F172A]">
                        ATS Score: {resume.ats_score}/100
                      </span>
                      <span className="text-xs text-slate-600">
                        Branch: <span className="font-semibold text-[#0F172A]">{resume.education_branch}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setStrictDomain((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          strictDomain
                            ? "border-teal-200 bg-teal-50 text-teal-900"
                            : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Strict Domain Lock: {strictDomain ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("resume")}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                      >
                        Fix Resume & ATS →
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search job, hackathon, college, skill, city..."
                        className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs font-medium text-[#0F172A] outline-none transition focus:border-[#0D9488] focus:bg-white"
                      />
                    </div>

                    <select
                      value={domainFilter}
                      onChange={(e) => setDomainFilter(e.target.value)}
                      className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D9488]"
                    >
                      <option value="All">All Domains</option>
                      {DOMAIN_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>

                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D9488]"
                    >
                      <option value="All">All Types (Jobs & Hackathons)</option>
                      {OPPORTUNITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <select
                      value={orgTypeFilter}
                      onChange={(e) => setOrgTypeFilter(e.target.value)}
                      className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D9488]"
                    >
                      <option value="All">Companies & Colleges</option>
                      <option value="corporate">Companies Only</option>
                      <option value="college">Colleges Only</option>
                    </select>

                    <select
                      value={workModeFilter}
                      onChange={(e) => setWorkModeFilter(e.target.value)}
                      className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D9488]"
                    >
                      <option value="All">All Work Modes</option>
                      {WORK_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <Filter className="h-3.5 w-3.5" />
                        Showing {jobs.length} verified {jobs.length === 1 ? "opportunity" : "opportunities"}
                      </span>

                      <select
                        value={minPackage}
                        onChange={(e) => setMinPackage(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none"
                      >
                        <option value="0">Any Package</option>
                        <option value="5">₹5+ LPA</option>
                        <option value="10">₹10+ LPA</option>
                        <option value="18">₹18+ LPA</option>
                        <option value="25">₹25+ LPA</option>
                      </select>

                      {resume && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-500">Min Match:</span>
                          {["0", "60", "75", "85"].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setMinMatch(val)}
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                minMatch === val
                                  ? "border-[#0D9488] bg-teal-50 text-teal-900"
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              {val === "0" ? "Any" : `${val}%+`}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {(activeFilterCount > 0 || search) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setDomainFilter("All");
                          setWorkModeFilter("All");
                          setTypeFilter("All");
                          setOrgTypeFilter("All");
                          setMinPackage("0");
                          setMinMatch("0");
                        }}
                        className="text-xs font-semibold text-[#0D9488] hover:underline"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {jobsLoading ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                      />
                    ))}
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                    <Briefcase className="mx-auto h-9 w-9 text-slate-300" />
                    <h3 className="mt-3 text-base font-bold text-[#0F172A]">
                      No roles match your current filters
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Try resetting filters or turning Strict Domain Lock OFF to browse all disciplines.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {jobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        onSelect={(j, withForm) => {
                          setOpenDrawerWithForm(Boolean(withForm));
                          setSelectedJob(j);
                        }}
                        onStartApply={(j) => {
                          setOpenDrawerWithForm(true);
                          setSelectedJob(j);
                        }}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "resume" && (
              <ResumeStudio
                resume={resume}
                samples={samples}
                onResumeUploaded={handleResumeUploaded}
              />
            )}

            {activeTab === "applications" && (
              <ApplicationTracker
                applications={applications}
                onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
              />
            )}

            {activeTab === "saved" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Saved Roles & Deadline Watchlist
                  </h2>
                  <p className="text-xs text-slate-500">
                    Track application closing dates and apply before deadlines expire.
                  </p>
                </div>

                {savedJobs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                    <Bookmark className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-2 text-sm font-bold text-[#0F172A]">No saved roles yet</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Bookmark roles in Discover Opportunities to monitor their deadlines here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {savedJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        onSelect={(j, withForm) => {
                          setOpenDrawerWithForm(Boolean(withForm));
                          setSelectedJob(j);
                        }}
                        onStartApply={(j) => {
                          setOpenDrawerWithForm(true);
                          setSelectedJob(j);
                        }}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <SiteFooter />

      {selectedJob && (
        <div onClick={() => setSelectedJob(null)}>
          <JobDetailDrawer
            job={selectedJob}
            user={user}
            resume={resume}
            initialShowForm={openDrawerWithForm}
            onClose={() => setSelectedJob(null)}
            onSubmitted={handleApplicationSubmitted}
            onToggleSave={handleToggleSave}
            onJobReported={handleJobReported}
          />
        </div>
      )}

      {user.role === "candidate" && (
        <LiveMatchToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          onStartApplyById={(jobId) => openJobDrawerById(jobId, true)}
          onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
        />
      )}
    </div>
  );
}
