import { useEffect, useRef, useState } from "react";
import {
  Award,
  Bell,
  Briefcase,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  Mail,
  Maximize2,
  MessageCircle,
  Minimize2,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { api } from "../api";
import CompanyLogo from "./CompanyLogo";
import CoordinatorMascot from "./CoordinatorMascot";
import { formatDeadlineLabel, getGreeting } from "../utils/formatters";

const QUICK_STARTERS = [
  "Show my top domain matches",
  "Any shortlisted updates?",
  "Check my ATS resume score",
  "Show upcoming hackathons",
  "Show internships closing soon",
];

function formatTime(date = new Date()) {
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function FormattedReply({ text, fullScreen = false }) {
  const lines = String(text || "").split("\n");
  return (
    <div
      className={`space-y-1.5 leading-relaxed text-[#44403C] ${
        fullScreen ? "text-sm sm:text-[15px]" : "text-[13px]"
      }`}
    >
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
        return (
          <p key={idx}>
            {parts.map((part, pIdx) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={pIdx} className="font-bold text-[#1C1917]">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
                return (
                  <em key={pIdx} className="italic text-[#57534E]">
                    {part.slice(1, -1)}
                  </em>
                );
              }
              return <span key={pIdx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function PlacementCoordinatorNavbarTrigger({ unreadCount, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-press relative inline-flex items-center gap-2 rounded-xl border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] shadow-xs transition hover:border-[#0F5C4D]/50 hover:bg-[#FAF9F6]"
      aria-label="Open Personal Placement Coordinator"
    >
      <CoordinatorMascot size="xs" waving={unreadCount > 0} />
      <span className="hidden sm:inline">Coordinator</span>
      {unreadCount > 0 && (
        <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C2593B] px-1.5 text-[10px] font-bold text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}

export function CoordinatorToastStack({
  toasts,
  onDismiss,
  onStartApplyById,
  onSelectJobId,
  onAskAboutJobId,
}) {
  const [copiedId, setCopiedId] = useState(null);

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-20 left-3 right-3 z-40 flex flex-col gap-2.5 sm:top-auto sm:left-auto sm:bottom-24 sm:right-5 sm:w-[385px]">
      {toasts.map((toast) => {
        const isShortlist =
          toast.notification_type === "shortlisted" || toast.notification_type === "interview";
        return (
          <div
            key={toast.id}
            className={`animate-toast-in rounded-2xl border bg-white/95 backdrop-blur-md p-4 shadow-float text-[#1C1917] ${
              isShortlist ? "border-[#0F5C4D] ring-2 ring-[#EAF4F1]" : "border-[#E6E2DA]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <CoordinatorMascot size="sm" waving />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C4D]">
                    Placement Coordinator
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-[#57534E]">
                      {toast.company_name}
                    </span>
                    {isShortlist ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                        <Award className="h-3 w-3" />
                        {toast.notification_type === "interview" ? "Interview" : "Shortlisted!"}
                      </span>
                    ) : (
                      <span className="tabular-nums rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                        {Math.round(toast.match_score)}% Match
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectJobId(toast.job_id)}
                    className="mt-0.5 truncate block max-w-full text-left text-sm font-bold text-[#1C1917] hover:text-[#0F5C4D]"
                  >
                    {isShortlist ? toast.title : toast.job_title}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-lg p-1 text-[#78716C] hover:bg-[#F3F0EA] hover:text-[#1C1917]"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isShortlist && (
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{toast.message}</p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[#57534E]">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FBF1EC] px-2 py-0.5 font-semibold text-[#B34E31]">
                <Clock className="h-3 w-3" />
                {formatDeadlineLabel(toast.deadline_date, toast.days_remaining)}
              </span>
              <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                <Mail className="h-3 w-3 text-[#78716C]" />
                {toast.hr_contact_email}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {isShortlist ? (
                <button
                  type="button"
                  onClick={() => onSelectJobId(toast.job_id)}
                  className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F5C4D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B4A3E]"
                >
                  View Role
                </button>
              ) : (
                <button
                  type="button"
                  disabled={toast.is_applied}
                  onClick={() => onStartApplyById(toast.job_id)}
                  className={`btn-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    toast.is_applied
                      ? "bg-[#F3F0EA] text-[#78716C]"
                      : "bg-[#0F5C4D] text-white hover:bg-[#0B4A3E]"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {toast.is_applied ? "Applied" : "Review & Apply"}
                </button>
              )}
              <button
                type="button"
                onClick={() => onAskAboutJobId(toast.job_id, toast.company_name, toast.job_title)}
                className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-white px-2.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#0F5C4D]" />
                Ask
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(toast.hr_contact_email);
                  setCopiedId(toast.id);
                  setTimeout(() => setCopiedId(null), 1800);
                }}
                className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#E6E2DA] bg-white px-2.5 py-2 text-xs font-semibold text-[#57534E] hover:border-[#0F5C4D]"
              >
                {copiedId === toast.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0F5C4D]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Email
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

export default function PlacementCoordinatorBot({
  user,
  resume = null,
  applicationsCount = 0,
  notifications,
  isOpen,
  activeTab,
  pendingPrompt,
  isFullScreen = false,
  onFullScreenChange,
  onOpenChange,
  onTabChange,
  onClearPendingPrompt,
  onMarkRead,
  onMarkAllRead,
  onStartApplyById,
  onSelectJobId,
}) {
  const [internalFullScreen, setInternalFullScreen] = useState(false);
  const fullScreen = onFullScreenChange ? isFullScreen : internalFullScreen;
  const setFullScreen = onFullScreenChange || setInternalFullScreen;

  function buildWelcomeMessage() {
    return {
      id: `welcome_${Date.now()}`,
      sender: "bot",
      timestamp: formatTime(),
      text: `${getGreeting(user?.full_name)}! I'm your **Personal Placement Coordinator**.\n\nAsk me **who posted any job**, whether a **company or college is verified**, how to improve your **ATS score**, your **shortlist updates**, or the best roles closing soon.`,
      recruiter_card: null,
      suggestions: [
        "Show my top domain matches",
        "Any shortlisted updates?",
        "Check my ATS resume score",
        "Show upcoming hackathons",
      ],
    };
  }

  const [messages, setMessages] = useState(() => [buildWelcomeMessage()]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (isOpen && activeTab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, isOpen, activeTab, fullScreen]);

  // Lock body scroll in full-screen or on mobile when open
  useEffect(() => {
    if (!isOpen) return;
    const isMobile = window.innerWidth < 640;
    if (fullScreen || isMobile) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isOpen, fullScreen]);

  // Escape exits full-screen first, then closes chat
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        if (fullScreen) {
          setFullScreen(false);
        } else {
          onOpenChange(false);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, fullScreen, onOpenChange]);

  async function sendChatMessage(text, jobId = null) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      sender: "user",
      timestamp: formatTime(),
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await api.askCoordinator(trimmed, jobId);
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: "bot",
          timestamp: formatTime(),
          text: res.reply,
          recruiter_card: res.recruiter_card || null,
          suggestions: res.suggestions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: "bot",
          timestamp: formatTime(),
          text: err.message || "Sorry, I couldn't reach the coordinator service right now.",
          recruiter_card: null,
          suggestions: [],
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  useEffect(() => {
    if (pendingPrompt && isOpen) {
      onTabChange("chat");
      sendChatMessage(pendingPrompt.message, pendingPrompt.jobId || null);
      onClearPendingPrompt();
    }
  }, [pendingPrompt, isOpen]);

  function handleCopy(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function handleResetChat() {
    setMessages([buildWelcomeMessage()]);
    setInput("");
  }

  function handleClose() {
    setFullScreen(false);
    onOpenChange(false);
  }

  return (
    <>
      {/* Desktop Floating Launcher (Mobile uses Bottom Nav tab to avoid crowding) */}
      {!isOpen && (
        <div className="hidden md:flex fixed bottom-5 right-5 z-40 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onTabChange("chat");
              onOpenChange(true);
            }}
            className="card-warm group relative flex items-center gap-3 rounded-2xl border border-[#E6E2DA] bg-white py-2 pl-2.5 pr-4 text-[#1C1917] shadow-float hover:border-[#0F5C4D]/60"
          >
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF4F1]">
              <CoordinatorMascot size="sm" waving={unreadCount > 0} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 animate-breathe" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold leading-tight text-[#1C1917]">
                Placement Coordinator
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#0F5C4D]">
                <MessageCircle className="h-3 w-3" />
                Chat • Online & ready to help
              </p>
            </div>
            {unreadCount > 0 && (
              <span className="tabular-nums absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C2593B] px-1.5 text-[10px] font-bold text-white ring-2 ring-[#FAF9F6]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {isOpen && (
        <>
          {/* Subtle dim backdrop only on desktop full-screen */}
          {fullScreen && (
            <div
              className="fixed inset-0 z-40 bg-[#1C1917]/20 backdrop-blur-[2px] animate-fade-in"
              onClick={() => setFullScreen(false)}
            />
          )}

          <div
            role="dialog"
            aria-label="Personal Placement Coordinator"
            className={`fixed z-50 flex flex-col overflow-hidden bg-[#FAF9F6] text-[#1C1917] transition-all duration-300 ease-out ${
              fullScreen
                ? "inset-0 h-[100dvh] w-full rounded-none border-0 shadow-none animate-fade-in"
                : "inset-0 h-[100dvh] w-full rounded-none sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[620px] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[420px] sm:max-w-[calc(100vw-2rem)] sm:rounded-3xl sm:border sm:border-[#E6E2DA] sm:shadow-float animate-sheet-up"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E6E2DA] bg-white px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EAF4F1]">
                  <CoordinatorMascot size="sm" waving />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-semibold leading-tight text-[#1C1917]">
                    Placement Coordinator
                  </h3>
                  <p className="truncate text-[11px] font-medium text-[#0F5C4D]">
                    Online • Here to verify recruiters & guide your search
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {activeTab === "chat" && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Start new conversation"
                    aria-label="Start new conversation"
                    className="rounded-xl p-2 text-[#78716C] transition hover:bg-[#F3F0EA] hover:text-[#1C1917]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}

                {/* Full Screen toggle button — prominently available on desktop/tablet */}
                <button
                  type="button"
                  onClick={() => setFullScreen(!fullScreen)}
                  title={fullScreen ? "Exit full screen (Esc)" : "Open full screen chat"}
                  aria-label={fullScreen ? "Exit full screen chat" : "Open full screen chat"}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-semibold text-[#44403C] transition hover:border-[#0F5C4D] hover:bg-[#EAF4F1] hover:text-[#0F5C4D]"
                >
                  {fullScreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Minimize</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Full screen</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl p-2 text-[#78716C] transition hover:bg-[#F3F0EA] hover:text-[#1C1917]"
                  aria-label="Close Placement Coordinator"
                >
                  <X className="h-5 w-5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>

            {/* Main body — splits into sidebar + spacious reading column in Desktop Full Screen */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {fullScreen && (
                <aside className="hidden lg:flex w-80 shrink-0 flex-col justify-between border-r border-[#E6E2DA] bg-white p-5 overflow-y-auto">
                  <div className="space-y-6">
                    {/* Profile Snapshot */}
                    <div className="rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F5C4D] font-display text-sm font-bold text-white">
                          {(user?.full_name || "C").slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#1C1917]">
                            {user?.full_name || "Candidate"}
                          </p>
                          <p className="text-xs text-[#78716C]">
                            {user?.candidate_type === "employee" ? "Professional" : "Student"}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl border border-[#E6E2DA] bg-white p-2.5">
                          <p className="text-[10px] font-semibold uppercase text-[#78716C]">
                            ATS Score
                          </p>
                          <p className="mt-0.5 tabular-nums text-sm font-bold text-[#0F5C4D]">
                            {resume ? `${resume.ats_score}/100` : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#E6E2DA] bg-white p-2.5">
                          <p className="text-[10px] font-semibold uppercase text-[#78716C]">
                            Applied
                          </p>
                          <p className="mt-0.5 tabular-nums text-sm font-bold text-[#1C1917]">
                            {applicationsCount}
                          </p>
                        </div>
                      </div>
                      {resume && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                          <FileCheck2 className="h-3.5 w-3.5 text-[#0F5C4D] shrink-0" />
                          <span className="truncate">{resume.detected_domain}</span>
                        </p>
                      )}
                    </div>

                    {/* Quick Prompts */}
                    <div className="space-y-2">
                      <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                        Quick questions
                      </p>
                      <div className="space-y-1.5">
                        {QUICK_STARTERS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              onTabChange("chat");
                              sendChatMessage(q);
                            }}
                            className="btn-press flex w-full items-center gap-2 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2.5 text-left text-xs font-medium text-[#44403C] transition hover:border-[#0F5C4D]/50 hover:bg-[#EAF4F1] hover:text-[#0F5C4D]"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C2593B]" />
                            <span>{q}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* View switch shortcut */}
                    <div className="space-y-1.5">
                      <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                        Sections
                      </p>
                      <button
                        type="button"
                        onClick={() => onTabChange("chat")}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                          activeTab === "chat"
                            ? "bg-[#EAF4F1] text-[#0F5C4D]"
                            : "text-[#57534E] hover:bg-[#F3F0EA]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MessageCircle className="h-4 w-4" />
                          Conversation
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onTabChange("alerts")}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                          activeTab === "alerts"
                            ? "bg-[#EAF4F1] text-[#0F5C4D]"
                            : "text-[#57534E] hover:bg-[#F3F0EA]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Bell className="h-4 w-4" />
                          Job & Shortlist Alerts
                        </span>
                        {unreadCount > 0 && (
                          <span className="tabular-nums rounded-full bg-[#C2593B] px-2 py-0.5 text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-6 flex items-center gap-2 rounded-xl bg-[#FBF1EC] p-3 text-[11px] leading-snug text-[#8C3F28]">
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                    Press <strong>Esc</strong> anytime to return to the job board.
                  </p>
                  <p className="mt-3 text-center font-hand text-xl font-semibold text-[#C2593B] -rotate-1">
                    Always happy to help you!
                  </p>
                </aside>
              )}

              {/* Right Column: Chat or Alerts */}
              <div className="flex flex-1 flex-col min-w-0 min-h-0">
                {/* Compact tab bar (always visible on non-sidebar sizes) */}
                <div
                  className={`flex border-b border-[#E6E2DA] bg-white px-3 py-2 gap-1.5 ${
                    fullScreen ? "lg:hidden" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onTabChange("chat")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                      activeTab === "chat"
                        ? "bg-[#0F5C4D] text-white shadow-xs"
                        : "text-[#57534E] hover:bg-[#F3F0EA]"
                    }`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => onTabChange("alerts")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                      activeTab === "alerts"
                        ? "bg-[#0F5C4D] text-white shadow-xs"
                        : "text-[#57534E] hover:bg-[#F3F0EA]"
                    }`}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Alerts ({notifications.length})
                    {unreadCount > 0 && (
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          activeTab === "alerts"
                            ? "bg-white/25 text-white"
                            : "bg-[#C2593B] text-white"
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </div>

                {activeTab === "chat" ? (
                  <>
                    <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                      <div
                        className={`mx-auto space-y-5 ${
                          fullScreen ? "max-w-3xl" : "w-full"
                        }`}
                      >
                        {messages.map((m) => (
                          <div
                            key={m.id}
                            className={`animate-fade-up flex ${
                              m.sender === "user"
                                ? "justify-end"
                                : "justify-start items-start gap-2.5 sm:gap-3"
                            }`}
                          >
                            {m.sender === "bot" && (
                              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F1]">
                                <CoordinatorMascot size="xs" />
                              </div>
                            )}

                            <div
                              className={`flex flex-col ${
                                m.sender === "user"
                                  ? "items-end max-w-[85%] sm:max-w-[78%]"
                                  : "items-start max-w-[88%] sm:max-w-[82%]"
                              }`}
                            >
                              <div
                                className={`space-y-3 ${
                                  m.sender === "user"
                                    ? `rounded-2xl rounded-br-md bg-[#0F5C4D] px-4 py-2.5 font-medium text-white shadow-xs ${
                                        fullScreen ? "text-sm sm:text-[15px]" : "text-[13px]"
                                      }`
                                    : "rounded-2xl rounded-tl-md border border-[#E6E2DA] bg-white p-4 shadow-soft"
                                }`}
                              >
                                {m.sender === "user" ? (
                                  <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                                ) : (
                                  <FormattedReply text={m.text} fullScreen={fullScreen} />
                                )}

                                {m.recruiter_card && (
                                  <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3.5 space-y-2.5 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-bold text-[#1C1917]">
                                        {m.recruiter_card.company_name}
                                      </span>
                                      {m.recruiter_card.is_verified &&
                                      !m.recruiter_card.is_suspicious ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2.5 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                                          <ShieldCheck className="h-3 w-3" />
                                          Verified {m.recruiter_card.ai_trust_score}/100
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                                          <ShieldAlert className="h-3 w-3" />
                                          Caution / Unverified
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[#57534E]">
                                      HR:{" "}
                                      <span className="font-semibold text-[#1C1917]">
                                        {m.recruiter_card.hr_name}
                                      </span>{" "}
                                      <span className="break-all">
                                        ({m.recruiter_card.hr_email})
                                      </span>
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (fullScreen) setFullScreen(false);
                                          onStartApplyById(m.recruiter_card.job_id);
                                        }}
                                        className="btn-press rounded-lg bg-[#0F5C4D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B4A3E]"
                                      >
                                        View & Apply
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCopy(m.recruiter_card.hr_email, `rc_${m.id}`)
                                        }
                                        className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#44403C] hover:border-[#0F5C4D]"
                                      >
                                        {copiedId === `rc_${m.id}` ? (
                                          <>
                                            <Check className="h-3 w-3 text-[#0F5C4D]" />
                                            Copied
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3 w-3" />
                                            Copy HR Email
                                          </>
                                        )}
                                      </button>
                                      {m.recruiter_card.linkedin_url && (
                                        <a
                                          href={m.recruiter_card.linkedin_url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0F5C4D] hover:underline"
                                        >
                                          LinkedIn <ExternalLink className="h-3 w-3" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {m.sender === "bot" && m.suggestions && m.suggestions.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {m.suggestions.map((s) => (
                                      <button
                                        key={s}
                                        type="button"
                                        onClick={() => sendChatMessage(s)}
                                        className="btn-press rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1.5 text-[11px] font-semibold text-[#44403C] transition hover:border-[#0F5C4D] hover:bg-[#EAF4F1] hover:text-[#0F5C4D]"
                                      >
                                        {s}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {m.timestamp && (
                                <span className="mt-1 px-1 text-[10px] font-medium text-[#A8A29E]">
                                  {m.timestamp}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}

                        {sending && (
                          <div className="flex items-center gap-2.5 animate-fade-in">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F1]">
                              <CoordinatorMascot size="xs" waving />
                            </div>
                            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-[#E6E2DA] bg-white px-4 py-3 shadow-soft">
                              <span className="text-xs font-medium text-[#78716C]">
                                Checking for you
                              </span>
                              <span className="flex items-center gap-1">
                                <span
                                  className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D] animate-typing-dot"
                                  style={{ animationDelay: "0ms" }}
                                />
                                <span
                                  className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D] animate-typing-dot"
                                  style={{ animationDelay: "160ms" }}
                                />
                                <span
                                  className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D] animate-typing-dot"
                                  style={{ animationDelay: "320ms" }}
                                />
                              </span>
                            </div>
                          </div>
                        )}
                        <div ref={chatEndRef} />
                      </div>
                    </div>

                    {/* Composer */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendChatMessage(input);
                      }}
                      className="safe-pb border-t border-[#E6E2DA] bg-white px-3 pt-3 sm:px-5 sm:py-3.5"
                    >
                      <div
                        className={`mx-auto flex items-center gap-2 ${
                          fullScreen ? "max-w-3xl" : "w-full"
                        }`}
                      >
                        <input
                          ref={inputRef}
                          type="text"
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          placeholder="Ask about any recruiter, ATS score, or role..."
                          className={`flex-1 rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-2.5 text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white focus:ring-2 focus:ring-[#EAF4F1] ${
                            fullScreen ? "text-sm sm:py-3" : "text-sm"
                          }`}
                        />
                        <button
                          type="submit"
                          disabled={sending || !input.trim()}
                          className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0F5C4D] text-white shadow-soft transition hover:bg-[#0B4A3E] disabled:opacity-45"
                          aria-label="Send message"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 overflow-y-auto bg-[#FAF9F6] p-3 sm:p-5">
                    <div
                      className={`mx-auto space-y-3 ${fullScreen ? "max-w-3xl" : "w-full"}`}
                    >
                      <div className="flex items-center justify-between rounded-2xl border border-[#E6E2DA] bg-white px-4 py-3 text-xs">
                        <span className="font-semibold text-[#44403C]">
                          {unreadCount} unread {unreadCount === 1 ? "alert" : "alerts"}
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={onMarkAllRead}
                            className="font-bold text-[#0F5C4D] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      {notifications.length === 0 ? (
                        <div className="rounded-2xl border border-[#E6E2DA] bg-white px-6 py-14 text-center">
                          <CoordinatorMascot size="lg" className="mx-auto" />
                          <p className="mt-3 text-sm font-semibold text-[#1C1917]">
                            You’re all caught up
                          </p>
                          <p className="mt-1 text-xs text-[#78716C]">
                            Upload your resume to get instant alerts when matching jobs or shortlist updates arrive.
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
                                if (fullScreen) setFullScreen(false);
                                onSelectJobId(notif.job_id);
                              }}
                              className={`card-warm cursor-pointer rounded-2xl border p-4 shadow-soft ${
                                !notif.is_read
                                  ? "border-[#C1DDD4] bg-[#EAF4F1]/45"
                                  : "border-[#E6E2DA] bg-white"
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <CompanyLogo
                                  name={notif.company_name}
                                  logoUrl={notif.logo_url}
                                  size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="truncate text-xs font-semibold text-[#78716C]">
                                      {notif.company_name} • {notif.opportunity_type}
                                    </span>
                                    {isShortlist ? (
                                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[10px] font-bold text-[#0F5C4D]">
                                        <Award className="h-3 w-3" />
                                        {notif.notification_type === "interview"
                                          ? "Interview"
                                          : "Shortlisted!"}
                                      </span>
                                    ) : (
                                      <span className="tabular-nums shrink-0 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-2 py-0.5 text-[11px] font-bold text-[#0F5C4D]">
                                        {Math.round(notif.match_score)}% Match
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-sm font-bold text-[#1C1917]">
                                    {isShortlist ? notif.title : notif.job_title}
                                  </p>
                                  {isShortlist && (
                                    <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                                      {notif.message}
                                    </p>
                                  )}
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FBF1EC] px-2 py-0.5 text-[11px] font-semibold text-[#B34E31]">
                                      <Clock className="h-3 w-3" />
                                      {formatDeadlineLabel(
                                        notif.deadline_date,
                                        notif.days_remaining
                                      )}
                                    </span>
                                  </div>

                                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                    {isShortlist ? (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (!notif.is_read) onMarkRead(notif.id);
                                          if (fullScreen) setFullScreen(false);
                                          onSelectJobId(notif.job_id);
                                        }}
                                        className="btn-press inline-flex items-center gap-1 rounded-lg bg-[#0F5C4D] px-3 py-1.5 text-[11px] font-semibold text-white"
                                      >
                                        View Role
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={notif.is_applied}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (!notif.is_read) onMarkRead(notif.id);
                                          if (fullScreen) setFullScreen(false);
                                          onStartApplyById(notif.job_id);
                                        }}
                                        className={`btn-press inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                                          notif.is_applied
                                            ? "bg-[#F3F0EA] text-[#78716C]"
                                            : "bg-[#0F5C4D] text-white"
                                        }`}
                                      >
                                        <Zap className="h-3 w-3" />
                                        {notif.is_applied ? "Applied" : "Review & Apply"}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!notif.is_read) onMarkRead(notif.id);
                                        onTabChange("chat");
                                        sendChatMessage(
                                          `Tell me about the recruiter who posted ${notif.job_title} at ${notif.company_name}`,
                                          notif.job_id
                                        );
                                      }}
                                      className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1C1917] hover:border-[#0F5C4D]"
                                    >
                                      <MessageCircle className="h-3 w-3 text-[#0F5C4D]" />
                                      Ask Bot
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCopy(notif.hr_contact_email, `al_${notif.id}`);
                                      }}
                                      className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#57534E] hover:border-[#0F5C4D]"
                                    >
                                      {copiedId === `al_${notif.id}` ? (
                                        <>
                                          <Check className="h-3 w-3 text-[#0F5C4D]" />
                                          Copied
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3" />
                                          Email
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
            </div>
          </div>
        </>
      )}
    </>
  );
}
