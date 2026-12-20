import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Briefcase,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FileCheck2,
  Filter,
  Lock,
  LogOut,
  MessageCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { api } from "./api";
import AuthView from "./components/AuthView";
import ApplicationTracker from "./components/ApplicationTracker";
import CoordinatorMascot from "./components/CoordinatorMascot";
import HomePage from "./components/HomePage";
import HrPortal from "./components/HrPortal";
import JobCard from "./components/JobCard";
import JobDetailDrawer from "./components/JobDetailDrawer";
import PlacementCoordinatorBot, {
  CoordinatorToastStack,
  PlacementCoordinatorNavbarTrigger,
} from "./components/PlacementCoordinatorBot";
import ResumeStudio from "./components/ResumeStudio";
import SiteFooter from "./components/SiteFooter";
import SuperAdminPortal from "./components/SuperAdminPortal";
import {
  DOMAIN_OPTIONS,
  OPPORTUNITY_TYPES,
  WORK_MODES,
  getGreeting,
} from "./utils/formatters";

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
  const [botOpen, setBotOpen] = useState(false);
  const [botTab, setBotTab] = useState("chat");
  const [botFullScreen, setBotFullScreen] = useState(false);
  const [botPendingPrompt, setBotPendingPrompt] = useState(null);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("All");
  const [workModeFilter, setWorkModeFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [orgTypeFilter, setOrgTypeFilter] = useState("All");
  const [minPackage, setMinPackage] = useState("0");
  const [minMatch, setMinMatch] = useState("0");
  const [strictDomain, setStrictDomain] = useState(true);
  const [blindFeedMode, setBlindFeedMode] = useState(false);
  const [pendingFixSkills, setPendingFixSkills] = useState([]);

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
        setToasts(unreadOnLogin.slice(0, 2));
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
        blind_mode: blindFeedMode,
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
    blindFeedMode,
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
    setBotOpen(false);
    setBotFullScreen(false);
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

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function resetAllFilters() {
    setSearch("");
    setDomainFilter("All");
    setWorkModeFilter("All");
    setTypeFilter("All");
    setOrgTypeFilter("All");
    setMinPackage("0");
    setMinMatch("0");
  }

  if (authChecking) {
    return (
      <div className="inner-human paper-bg min-h-screen flex flex-col items-center justify-center gap-3 text-[#57534E]">
        <CoordinatorMascot size="lg" waving />
        <p className="font-display text-lg font-medium text-[#1C1917]">Getting your workspace ready…</p>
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

  const selectCls =
    "w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2.5 text-sm sm:text-xs font-medium text-[#1C1917] outline-none transition focus:border-[#0F5C4D] focus:bg-white";

  return (
    <div className="inner-human min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col">
      {/* Warm Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#E6E2DA] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => user.role === "candidate" && setActiveTab("jobs")}
              className="flex items-center gap-2.5 shrink-0"
            >
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F5C4D] text-white shadow-soft">
                <Briefcase className="h-4 w-4" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C2593B]" />
              </div>
              <span className="brand-wordmark font-display text-xl font-bold tracking-tight text-[#1C1917]">
                SkillSync
              </span>
            </button>

            {user.role === "candidate" && (
              <nav className="hidden md:flex items-center gap-1">
                {[
                  { id: "jobs", label: "Explore Jobs", icon: Briefcase },
                  { id: "resume", label: "Resume & ATS", icon: FileCheck2 },
                  {
                    id: "applications",
                    label: `Applied (${applications.length})`,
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
                      className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-[#EAF4F1] text-[#0F5C4D]"
                          : "text-[#57534E] hover:bg-[#F3F0EA] hover:text-[#1C1917]"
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

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {user.role === "candidate" && (
              <PlacementCoordinatorNavbarTrigger
                unreadCount={unreadCount}
                onClick={() => {
                  setBotTab("alerts");
                  setBotOpen(true);
                }}
              />
            )}

            <div className="hidden lg:flex items-center gap-2 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5">
              <div className="text-right">
                <p className="text-xs font-bold text-[#1C1917] leading-none">{user.full_name}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F5C4D]">
                  {user.role === "super_admin"
                    ? "Owner • Admin"
                    : user.role === "hr"
                    ? user.org_type === "college"
                      ? "College Cell"
                      : "Corporate HR"
                    : user.candidate_type === "employee"
                    ? "Professional"
                    : "Student"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white px-3 py-2 text-xs font-semibold text-[#44403C] transition hover:border-[#C2593B]/50 hover:text-[#C2593B]"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:py-8 ${
          user.role === "candidate" ? "pb-24 md:pb-10" : "pb-10"
        }`}
      >
        {bannerError && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 animate-fade-in">
            <span>{bannerError}</span>
            <button type="button" onClick={() => setBannerError("")} className="underline shrink-0">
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
              <div className="space-y-5 sm:space-y-6 animate-fade-up">
                {/* Warm Personal Greeting Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">
                      {getGreeting(user.full_name)} 👋
                    </h1>
                    <p className="mt-0.5 text-sm text-[#57534E]">
                      {resume
                        ? `Showing verified openings tailored to ${resume.detected_domain}.`
                        : "Browse verified roles or upload your resume to see personal match scores."}
                    </p>
                    <p className="mt-1 font-hand text-lg font-semibold text-[#C2593B]">
                      Every role here is verified & zero-fee.
                    </p>
                  </div>

                  {resume && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBotTab("chat");
                          setBotFullScreen(true);
                          setBotOpen(true);
                        }}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#C1DDD4] bg-[#EAF4F1] px-3.5 py-2 text-xs font-semibold text-[#0F5C4D] hover:bg-[#dceee8]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Talk to Coordinator
                      </button>
                    </div>
                  )}
                </div>

                {!resume ? (
                  <div className="rounded-2xl border border-[#C1DDD4] bg-gradient-to-br from-[#EAF4F1] via-white to-[#FBF1EC] p-5 sm:p-6 shadow-soft">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C1DDD4] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0F5C4D]">
                          <Sparkles className="h-3 w-3 text-[#C2593B]" />
                          Quick setup • Under 10 seconds
                        </div>
                        <h2 className="font-display text-lg font-semibold text-[#1C1917] sm:text-xl">
                          Upload your resume to unlock match scores & auto-fill applications
                        </h2>
                        <p className="text-xs sm:text-sm text-[#57534E]">
                          Get an instant 100-point ATS review, skill gap simulator, and smart job alerts.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                          className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E] disabled:opacity-60"
                        >
                          <UploadCloud className="h-4 w-4" />
                          {quickUploading ? "Reading resume..." : "Upload Resume"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("resume")}
                          className="btn-press rounded-xl border border-[#E6E2DA] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#44403C] hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
                        >
                          Try 6 Samples
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        {
                          label: "Your Field",
                          val: resume.detected_domain,
                          sub: resume.education_branch,
                        },
                        {
                          label: "ATS Score",
                          val: `${resume.ats_score}/100`,
                          sub: `Bias Δ: ${resume.bias_delta ?? 0} pts`,
                        },
                        {
                          label: "Best Match",
                          val: jobs[0]?.match_score ? `${Math.round(jobs[0].match_score)}%` : "Active",
                          sub: `${jobs.length} roles shown`,
                        },
                        {
                          label: "Applied / Saved",
                          val: `${applications.length} / ${savedJobs.length}`,
                          sub: "Your shortlist tracker",
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-2xl border border-[#E6E2DA] bg-white p-3.5 sm:p-4 shadow-soft"
                        >
                          <p className="text-[11px] font-semibold text-[#78716C]">{stat.label}</p>
                          <p className="mt-1 truncate tabular-nums font-display text-lg font-semibold text-[#1C1917] sm:text-xl">
                            {stat.val}
                          </p>
                          <p className="truncate text-[11px] text-[#0F5C4D] font-medium">{stat.sub}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E6E2DA] bg-white px-4 py-3 shadow-soft">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setBlindFeedMode((prev) => !prev)}
                          className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            blindFeedMode
                              ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                              : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/50"
                          }`}
                          title="Score jobs with personal info and college stripped"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          Blind Mode: {blindFeedMode ? "On" : "Off"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStrictDomain((prev) => !prev)}
                          className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            strictDomain
                              ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                              : "border-[#E6E2DA] bg-[#FAF9F6] text-[#78716C]"
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Field Lock: {strictDomain ? "On" : "Off"}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("resume")}
                        className="text-xs font-bold text-[#0F5C4D] hover:underline"
                      >
                        Improve Resume & ATS →
                      </button>
                    </div>
                  </div>
                )}

                {/* Clean Job Search & Filter Bar */}
                <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft space-y-3">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search job title, company, skill, or city..."
                        className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] py-2.5 pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white focus:ring-2 focus:ring-[#EAF4F1]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen((prev) => !prev)}
                      className={`btn-press inline-flex md:hidden items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shrink-0 ${
                        activeFilterCount > 0 || mobileFiltersOpen
                          ? "border-[#0F5C4D] bg-[#EAF4F1] text-[#0F5C4D]"
                          : "border-[#E6E2DA] bg-[#FAF9F6] text-[#44403C]"
                      }`}
                    >
                      <Filter className="h-3.5 w-3.5" />
                      <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
                      {mobileFiltersOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Filter selects: collapsible on smartphone, always shown on desktop */}
                  <div
                    className={`${
                      mobileFiltersOpen ? "grid" : "hidden"
                    } md:grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4`}
                  >
                    <select
                      value={domainFilter}
                      onChange={(e) => setDomainFilter(e.target.value)}
                      className={selectCls}
                    >
                      <option value="All">All Fields</option>
                      {DOMAIN_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>

                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className={selectCls}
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
                      className={selectCls}
                    >
                      <option value="All">Companies & Colleges</option>
                      <option value="corporate">Companies Only</option>
                      <option value="college">Colleges Only</option>
                    </select>

                    <select
                      value={workModeFilter}
                      onChange={(e) => setWorkModeFilter(e.target.value)}
                      className={selectCls}
                    >
                      <option value="All">All Work Modes</option>
                      {WORK_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                        <span className="h-2 w-2 rounded-full bg-[#0F5C4D]" />
                        {jobs.length} verified {jobs.length === 1 ? "role" : "roles"}
                      </span>

                      <select
                        value={minPackage}
                        onChange={(e) => setMinPackage(e.target.value)}
                        className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#44403C] outline-none"
                      >
                        <option value="0">Any Package</option>
                        <option value="5">₹5+ LPA</option>
                        <option value="10">₹10+ LPA</option>
                        <option value="18">₹18+ LPA</option>
                        <option value="25">₹25+ LPA</option>
                      </select>

                      {resume && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-medium text-[#78716C]">Match:</span>
                          {["0", "60", "75", "85"].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setMinMatch(val)}
                              className={`btn-press rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                minMatch === val
                                  ? "border-[#0F5C4D] bg-[#0F5C4D] text-white"
                                  : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#0F5C4D]/50"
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
                        onClick={resetAllFilters}
                        className="text-xs font-bold text-[#C2593B] hover:underline"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Job Grid */}
                {jobsLoading ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="h-64 animate-pulse rounded-2xl border border-[#E6E2DA] bg-white p-5"
                      />
                    ))}
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="rounded-2xl border border-[#E6E2DA] bg-white p-12 text-center shadow-soft">
                    <Briefcase className="mx-auto h-9 w-9 text-[#A8A29E]" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#1C1917]">
                      No roles match your current filters
                    </h3>
                    <p className="mt-1 text-sm text-[#57534E]">
                      Try clearing filters or turning Field Lock off to browse all disciplines.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        resetAllFilters();
                        setStrictDomain(false);
                      }}
                      className="btn-press mt-4 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      Show all verified roles
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {jobs.map((job, idx) => (
                      <div
                        key={job.id}
                        style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                        className="animate-fade-up h-full"
                      >
                        <JobCard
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
                          onAskCoordinator={(j) => {
                            setBotPendingPrompt({
                              jobId: j.id,
                              message: `Tell me about the recruiter who posted ${j.title} at ${j.company_name}`,
                            });
                            setBotTab("chat");
                            setBotOpen(true);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "resume" && (
              <div className="animate-fade-up">
                <ResumeStudio
                  resume={resume}
                  samples={samples}
                  onResumeUploaded={handleResumeUploaded}
                  pendingFixSkills={pendingFixSkills}
                  onClearPendingFixSkills={() => setPendingFixSkills([])}
                />
              </div>
            )}

            {activeTab === "applications" && (
              <div className="animate-fade-up">
                <ApplicationTracker
                  applications={applications}
                  onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
                />
              </div>
            )}

            {activeTab === "saved" && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-soft">
                  <h2 className="font-display text-xl font-semibold text-[#1C1917]">
                    Saved Roles & Deadlines
                  </h2>
                  <p className="mt-0.5 text-sm text-[#57534E]">
                    Keep an eye on closing dates and apply whenever you’re ready.
                  </p>
                </div>

                {savedJobs.length === 0 ? (
                  <div className="rounded-2xl border border-[#E6E2DA] bg-white p-12 text-center shadow-soft">
                    <Bookmark className="mx-auto h-9 w-9 text-[#A8A29E]" />
                    <p className="mt-2 font-display text-lg font-semibold text-[#1C1917]">
                      Nothing bookmarked yet
                    </p>
                    <p className="mt-1 text-sm text-[#57534E]">
                      Tap the bookmark icon on any role to save it for later.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("jobs")}
                      className="btn-press mt-4 rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      Explore Jobs
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                        onAskCoordinator={(j) => {
                          setBotPendingPrompt({
                            jobId: j.id,
                            message: `Tell me about the recruiter who posted ${j.title} at ${j.company_name}`,
                          });
                          setBotTab("chat");
                          setBotOpen(true);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <div className={user.role === "candidate" ? "pb-16 md:pb-0" : ""}>
        <SiteFooter />
      </div>

      {/* Native-feeling Smartphone Bottom Navigation Bar for Candidates */}
      {user.role === "candidate" && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E6E2DA] bg-white/95 backdrop-blur-md safe-pb pt-1.5 px-2"
        >
          <div className="grid grid-cols-5 gap-1">
            {[
              { id: "jobs", label: "Jobs", icon: Briefcase },
              { id: "resume", label: "Resume", icon: FileCheck2 },
              { id: "applications", label: "Applied", icon: SlidersHorizontal, count: applications.length },
              { id: "saved", label: "Saved", icon: Bookmark, count: savedJobs.length },
            ].map((item) => {
              const Icon = item.icon;
              const active = !botOpen && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setBotOpen(false);
                    setActiveTab(item.id);
                  }}
                  className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold transition ${
                    active ? "text-[#0F5C4D]" : "text-[#78716C]"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
                  <span className="mt-0.5">{item.label}</span>
                  {item.count > 0 && (
                    <span className="tabular-nums absolute right-2 top-0.5 rounded-full bg-[#F3F0EA] px-1 text-[9px] font-bold text-[#44403C]">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setBotTab("chat");
                setBotOpen(true);
              }}
              className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold transition ${
                botOpen ? "text-[#0F5C4D]" : "text-[#78716C]"
              }`}
            >
              <MessageCircle className={`h-5 w-5 ${botOpen ? "stroke-[2.4]" : ""}`} />
              <span className="mt-0.5">Chat</span>
              {unreadCount > 0 && (
                <span className="tabular-nums absolute right-2.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C2593B] px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </div>
        </nav>
      )}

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
            onApplySkillsToResume={(skillsToAdd) => {
              setSelectedJob(null);
              setPendingFixSkills(skillsToAdd);
              setActiveTab("resume");
            }}
            onAskCoordinator={(j) => {
              setSelectedJob(null);
              setBotPendingPrompt({
                jobId: j.id,
                message: `Tell me about the recruiter who posted ${j.title} at ${j.company_name}`,
              });
              setBotTab("chat");
              setBotOpen(true);
            }}
          />
        </div>
      )}

      {user.role === "candidate" && (
        <>
          <CoordinatorToastStack
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
            onStartApplyById={(jobId) => openJobDrawerById(jobId, true)}
            onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
            onAskAboutJobId={(jobId, companyName, jobTitle) => {
              setBotPendingPrompt({
                jobId,
                message: `Tell me about the recruiter who posted ${jobTitle} at ${companyName}`,
              });
              setBotTab("chat");
              setBotOpen(true);
            }}
          />
          <PlacementCoordinatorBot
            user={user}
            resume={resume}
            applicationsCount={applications.length}
            notifications={notifications}
            isOpen={botOpen}
            activeTab={botTab}
            isFullScreen={botFullScreen}
            onFullScreenChange={setBotFullScreen}
            pendingPrompt={botPendingPrompt}
            onOpenChange={setBotOpen}
            onTabChange={setBotTab}
            onClearPendingPrompt={() => setBotPendingPrompt(null)}
            onMarkRead={handleMarkRead}
            onMarkAllRead={handleMarkAllRead}
            onStartApplyById={(jobId) => openJobDrawerById(jobId, true)}
            onSelectJobId={(jobId) => openJobDrawerById(jobId, false)}
          />
        </>
      )}
    </div>
  );
}
