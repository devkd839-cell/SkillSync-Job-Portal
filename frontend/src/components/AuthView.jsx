import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { api } from "../api";
import SiteFooter from "./SiteFooter";

export default function AuthView({ onAuthSuccess, initialMode = "login", onBackToHome }) {
  const [mode, setMode] = useState(initialMode);
  const [accountType, setAccountType] = useState("student");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [linkedinOrCin, setLinkedinOrCin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notRegisteredPrompt, setNotRegisteredPrompt] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const isRecruiter = accountType === "hr_corporate" || accountType === "hr_college";
  const orgType = accountType === "hr_college" ? "college" : "corporate";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotRegisteredPrompt(false);
    setLoading(true);
    try {
      if (mode === "login") {
        const res = await api.login({ email, password });
        onAuthSuccess(res);
      } else {
        const payload = {
          email,
          password,
          full_name: fullName,
          role: isRecruiter ? "hr" : "candidate",
          candidate_type: isRecruiter ? null : accountType,
          org_type: isRecruiter ? orgType : null,
          company_name: isRecruiter ? companyName : null,
          company_website: isRecruiter ? companyWebsite : null,
          linkedin_or_cin_url: isRecruiter && linkedinOrCin.trim() ? linkedinOrCin.trim() : null,
        };
        const res = await api.register(payload);
        onAuthSuccess(res);
      }
    } catch (err) {
      const msg = err.message || "Authentication failed";
      setError(msg);
      if (mode === "login" && msg.toLowerCase().includes("not found")) {
        setNotRegisteredPrompt(true);
      }
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition focus:border-[#0F5C4D] focus:bg-white focus:ring-2 focus:ring-[#EAF4F1]";

  return (
    <div className="inner-human paper-bg min-h-screen text-[#1C1917] flex flex-col justify-between">
      <header className="border-b border-[#E6E2DA] bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#44403C] transition hover:border-[#0F5C4D] hover:text-[#0F5C4D]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F5C4D] text-white">
                <Briefcase className="h-4 w-4" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border-2 border-[#FAF9F6] bg-[#C2593B]" />
              </div>
              <span className="brand-wordmark font-display text-lg font-bold tracking-tight text-[#1C1917]">
                SkillSync
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
            <ShieldCheck className="h-4 w-4 text-[#0F5C4D]" />
            <span className="hidden sm:inline">Verified Employers • Free for Candidates</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-12">
        <div className="space-y-6 lg:col-span-6 animate-fade-up order-2 lg:order-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C1DDD4] bg-[#EAF4F1] px-3 py-1 text-xs font-semibold text-[#0F5C4D]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0F5C4D]" />
            30+ Verified Tech, Core, Science, Commerce, Arts & Campus Roles
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl lg:leading-[1.18]">
            Your next opportunity,{" "}
            <span className="italic text-[#0F5C4D]">without the guesswork.</span>
          </h1>
          <p className="font-hand text-2xl font-semibold text-[#C2593B] -rotate-1">
            Built with care for real careers ✨
          </p>
          <p className="max-w-xl text-sm leading-relaxed text-[#57534E] sm:text-base">
            Upload your resume once to get clear ATS feedback, honest match percentages, mock interview prep, and a personal Placement Coordinator who helps verify every recruiter.
          </p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {[
              {
                title: "Verified recruiters only",
                desc: "Free email domains are blocked; official company & college mail servers are checked automatically.",
              },
              {
                title: "Resume review & editor",
                desc: "See your 100-point ATS score and polish weak sections with live re-scoring.",
              },
              {
                title: "Mock interview prep",
                desc: "Generate role-specific questions and a focused 7-day learning plan for any job.",
              },
              {
                title: "Every field welcome",
                desc: "Software, AI, Civil, Mechanical, Finance, Research, Design, Internships & Hackathons.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-soft"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                  <CheckCircle2 className="h-4 w-4 text-[#0F5C4D] shrink-0" />
                  {item.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 lg:pl-4 order-1 lg:order-2 animate-fade-up">
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-lift sm:p-8">
            <div className="mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                {mode === "login" ? "Welcome back" : "Create your free account"}
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                {mode === "login"
                  ? "Sign in to explore matches and check your updates."
                  : "Join as a candidate, corporate recruiter, or college organizer."}
              </p>
            </div>

            <div className="mb-5 flex rounded-xl border border-[#E6E2DA] bg-[#F3F0EA] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                  setNotRegisteredPrompt(false);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                  setNotRegisteredPrompt(false);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 space-y-2">
                <p>{error}</p>
                {notRegisteredPrompt && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                      setNotRegisteredPrompt(false);
                    }}
                    className="inline-flex items-center gap-1 font-bold text-[#0F5C4D] underline"
                  >
                    New here? Create an account now →
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                      I am joining as
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "student", label: "Student", icon: GraduationCap },
                        { id: "employee", label: "Professional", icon: UserCheck },
                        { id: "hr_corporate", label: "Corporate HR", icon: Briefcase },
                        { id: "hr_college", label: "College Cell", icon: Building2 },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = accountType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAccountType(opt.id)}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                              active
                                ? "border-[#0F5C4D] bg-[#EAF4F1] text-[#0F5C4D]"
                                : "border-[#E6E2DA] bg-[#FAF9F6] text-[#57534E] hover:border-[#C1DDD4]"
                            }`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#0F5C4D]" : "text-[#78716C]"}`} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Siddharth Menon"
                      className={inputCls}
                    />
                  </div>

                  {isRecruiter && (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                            {orgType === "college" ? "College / University *" : "Company Name *"}
                          </label>
                          <input
                            type="text"
                            required
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder={orgType === "college" ? "e.g., IIT Delhi" : "e.g., Razorpay"}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                            Official Website *
                          </label>
                          <input
                            type="text"
                            required
                            value={companyWebsite}
                            onChange={(e) => setCompanyWebsite(e.target.value)}
                            placeholder={orgType === "college" ? "e.g., iitd.ac.in" : "e.g., razorpay.com"}
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                          LinkedIn Page or CIN (Optional)
                        </label>
                        <input
                          type="text"
                          value={linkedinOrCin}
                          onChange={(e) => setLinkedinOrCin(e.target.value)}
                          placeholder="https://www.linkedin.com/company/..."
                          className={inputCls}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                  {mode === "register" && isRecruiter
                    ? orgType === "college"
                      ? "Official College Email (.edu / .ac.in) *"
                      : "Official Work Email (No Gmail/Yahoo) *"
                    : "Email Address *"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === "register" && isRecruiter
                      ? orgType === "college"
                        ? "placement@iitd.ac.in"
                        : "recruiter@company.com"
                      : "you@domain.com"
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#78716C] hover:bg-[#F3F0EA] hover:text-[#1C1917]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-3 text-sm font-semibold text-white shadow-soft hover:bg-[#0B4A3E] disabled:opacity-60"
              >
                <span>
                  {loading
                    ? mode === "register" && isRecruiter
                      ? "Verifying organization..."
                      : "Signing you in..."
                    : mode === "login"
                    ? "Sign In"
                    : isRecruiter
                    ? "Verify & Create Account"
                    : "Create Free Account"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-[#78716C]">
              {mode === "login" ? (
                <>
                  Don’t have an account yet?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                    }}
                    className="font-bold text-[#0F5C4D] hover:underline"
                  >
                    Join free
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                    }}
                    className="font-bold text-[#0F5C4D] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter onNavigateAuth={(m) => setMode(m)} />
    </div>
  );
}
