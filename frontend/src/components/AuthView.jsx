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
  Sparkles,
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

  const [pendingAuth, setPendingAuth] = useState(null);
  const [otpInput, setOtpInput] = useState("");
  const [demoOtpHint, setDemoOtpHint] = useState("");
  const [otpMessage, setOtpMessage] = useState("");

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

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                <Sparkles className="h-4 w-4 text-teal-400" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#0F172A]">SkillSync</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
            <span className="hidden sm:inline">MX & OTP Verified Recruiters • Domain-Locked Matching</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/70 px-3 py-1 text-xs font-semibold text-teal-800">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
            30+ Verified Tech, Core, Science, Commerce, Arts & Campus Roles
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[40px] lg:leading-[1.14]">
            Verified opportunities matched to your craft, resume, and domain.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Upload or refine your resume with our interactive ATS editor, apply through structured candidate forms, and trust every listing backed by corporate MX checks, college domain enforcement, and 6-digit OTP verification.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                title: "Verified HR & College Engine",
                desc: "Free email domains blocked, MX mail servers checked, and .edu/.ac.in enforced for college hackathons.",
              },
              {
                title: "Interactive Fix Resume Editor",
                desc: "Check your 100-point ATS score and fix weak bullets, missing tools, and links in real time.",
              },
              {
                title: "Guided Application Flow",
                desc: "Inspect full Company Overview, JD & CTC, auto-fill from resume or enter manually, and confirm submission.",
              },
              {
                title: "All Disciplines Covered",
                desc: "Engineering, AI, Science, Finance/Commerce, Management, Arts, Internships & College Hackathons.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#0D9488] shrink-0" />
                  {item.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 lg:pl-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                      setNotRegisteredPrompt(false);
                    }}
                    className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
                      mode === "login"
                        ? "bg-white text-[#0F172A] shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Login Page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                      setNotRegisteredPrompt(false);
                    }}
                    className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
                      mode === "register"
                        ? "bg-white text-[#0F172A] shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Register User
                  </button>
                </div>

                {error && (
                  <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 space-y-2">
                    <p>{error}</p>
                    {notRegisteredPrompt && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("register");
                          setError("");
                          setNotRegisteredPrompt(false);
                        }}
                        className="inline-flex items-center gap-1 font-bold text-[#0D9488] underline"
                      >
                        Not registered yet? Create an account now →
                      </button>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {mode === "register" && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Account Type
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: "student", label: "Student", icon: GraduationCap },
                            { id: "employee", label: "Working Employee", icon: UserCheck },
                            { id: "hr_corporate", label: "Corporate HR", icon: Briefcase },
                            { id: "hr_college", label: "College Organizer", icon: Building2 },
                          ].map((opt) => {
                            const Icon = opt.icon;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setAccountType(opt.id)}
                                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                                  accountType === opt.id
                                    ? "border-[#0D9488] bg-teal-50/60 text-teal-900"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Siddharth Menon"
                          className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#0D9488]"
                        />
                      </div>

                      {isRecruiter && (
                        <>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                {orgType === "college" ? "College / University Name *" : "Company Name *"}
                              </label>
                              <input
                                type="text"
                                required
                                value={companyName}
                                onChange={(e) => setCompanyName(e.target.value)}
                                placeholder={orgType === "college" ? "e.g., IIT Delhi" : "e.g., Razorpay"}
                                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#0D9488]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Official Website Domain *
                              </label>
                              <input
                                type="text"
                                required
                                value={companyWebsite}
                                onChange={(e) => setCompanyWebsite(e.target.value)}
                                placeholder={orgType === "college" ? "e.g., iitd.ac.in" : "e.g., razorpay.com"}
                                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#0D9488]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Corporate CIN or LinkedIn Company/College URL (Optional)
                            </label>
                            <input
                              type="text"
                              value={linkedinOrCin}
                              onChange={(e) => setLinkedinOrCin(e.target.value)}
                              placeholder="https://www.linkedin.com/company/..."
                              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#0D9488]"
                            />
                          </div>
                        </>
                      )}
                    </>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {mode === "register" && isRecruiter
                        ? orgType === "college"
                          ? "Official College Email (.edu / .ac.in / .edu.in) *"
                          : "Official Corporate Email (No Gmail/Yahoo) *"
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
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#0D9488]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2 pr-10 text-sm outline-none focus:border-[#0D9488]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                  >
                    <span>
                      {loading
                        ? "Running AI Verification..."
                        : mode === "login"
                        ? "Sign In to SkillSync"
                        : isRecruiter
                        ? "Verify Organization with Inbuilt AI"
                        : "Register Account"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-4 text-center text-xs text-slate-600">
                  {mode === "login" ? (
                    <>
                      New to SkillSync?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("register");
                          setError("");
                        }}
                        className="font-bold text-[#0D9488] hover:underline"
                      >
                        Register a new account
                      </button>
                    </>
                  ) : (
                    <>
                      Already registered?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("login");
                          setError("");
                        }}
                        className="font-bold text-[#0D9488] hover:underline"
                      >
                        Sign in here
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
