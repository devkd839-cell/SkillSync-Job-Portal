// In dev mode, default to Vite's /api proxy so LAN smartphone testing works seamlessly.
// In production, set VITE_API_URL to your deployed FastAPI backend URL.
const RAW_API_URL = import.meta.env.VITE_API_URL;
const API_BASE = (RAW_API_URL && RAW_API_URL.trim()
  ? RAW_API_URL.trim()
  : import.meta.env.DEV
  ? ""
  : "http://localhost:8000"
).replace(/\/$/, "");

function getToken() {
  return localStorage.getItem("skillsync_token");
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.detail || data.message || "Request failed";
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }
  return data;
}

export const api = {
  baseUrl: API_BASE,

  register: (payload) => request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  demoLogin: (role) => request("/api/auth/demo-login", { method: "POST", body: JSON.stringify({ role }) }),
  verifyOtp: (otpCode) => request("/api/auth/verify-otp", { method: "POST", body: JSON.stringify({ otp_code: otpCode }) }),
  resendOtp: () => request("/api/auth/resend-otp", { method: "POST" }),
  updateHrProfile: (payload) => request("/api/auth/hr-profile", { method: "PATCH", body: JSON.stringify(payload) }),
  listDemoAccounts: () => request("/api/auth/demo-accounts"),
  me: () => request("/api/auth/me"),

  listJobs: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "" && val !== "All") {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return request(`/api/jobs${qs ? `?${qs}` : ""}`);
  },
  listHrJobs: () => request("/api/jobs/hr/mine"),
  listTrustSafetyJobs: () => request("/api/jobs/trust-safety/overview"),
  listSavedJobs: () => request("/api/jobs/saved/mine"),
  getJob: (id, blindMode = false) =>
    request(`/api/jobs/${id}${blindMode ? "?blind_mode=true" : ""}`),
  getInterviewPrep: (id) => request(`/api/jobs/${id}/interview-prep`),
  preflightJob: (payload) => request("/api/jobs/preflight", { method: "POST", body: JSON.stringify(payload) }),
  createJob: (payload) => request("/api/jobs", { method: "POST", body: JSON.stringify(payload) }),
  reportJob: (id, payload) => request(`/api/jobs/${id}/report`, { method: "POST", body: JSON.stringify(payload) }),
  deleteJob: (id) => request(`/api/jobs/${id}`, { method: "DELETE" }),
  toggleSaveJob: (id) => request(`/api/jobs/${id}/save`, { method: "POST" }),

  uploadResume: (file, blindMode = false) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(`/api/resumes/upload${blindMode ? "?blind_mode=true" : ""}`, {
      method: "POST",
      body: formData,
    });
  },
  reviseResume: (revisedText, blindMode = false) =>
    request("/api/resumes/revise", {
      method: "POST",
      body: JSON.stringify({ revised_text: revisedText, blind_mode: blindMode }),
    }),
  getMyResume: (blindMode = false) =>
    request(`/api/resumes/me${blindMode ? "?blind_mode=true" : ""}`),
  listSampleResumes: () => request("/api/resumes/samples"),
  downloadSampleUrl: (filename) => `${API_BASE}/api/resumes/samples/${encodeURIComponent(filename)}`,
  downloadResumeBlob: async (resumeId, fallbackName = "resume.pdf") => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/api/resumes/${resumeId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error("Could not download resume");
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fallbackName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  applyToJob: (payload) => request("/api/applications", { method: "POST", body: JSON.stringify(payload) }),
  listMyApplications: () => request("/api/applications/mine"),
  listHrApplications: (jobId) => request(`/api/applications/hr${jobId ? `?job_id=${jobId}` : ""}`),
  updateApplicationStatus: (appId, status) =>
    request(`/api/applications/${appId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),

  listNotifications: () => request("/api/notifications"),
  markNotificationRead: (id) => request(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () => request("/api/notifications/read-all", { method: "POST" }),
  askCoordinator: (message, jobId = null) =>
    request("/api/coordinator/chat", {
      method: "POST",
      body: JSON.stringify({ message, job_id: jobId }),
    }),
  submitContact: (payload) => request("/api/contact", { method: "POST", body: JSON.stringify(payload) }),

  adminOverview: () => request("/api/admin/overview"),
  adminListUsers: () => request("/api/admin/users"),
  adminGetUserProfile: (userId) => request(`/api/admin/users/${userId}`),
  adminUpdateUserTrust: (userId, payload) =>
    request(`/api/admin/users/${userId}/trust`, { method: "PATCH", body: JSON.stringify(payload) }),
  adminDeleteUser: (userId) => request(`/api/admin/users/${userId}`, { method: "DELETE" }),
  adminListJobs: () => request("/api/admin/jobs"),
  adminGetJobApplicants: (jobId) => request(`/api/admin/jobs/${jobId}/applicants`),
  adminUpdateJobVisibility: (jobId, payload) =>
    request(`/api/admin/jobs/${jobId}/visibility`, { method: "PATCH", body: JSON.stringify(payload) }),
  adminDeleteJob: (jobId) => request(`/api/admin/jobs/${jobId}`, { method: "DELETE" }),
  adminListApplications: () => request("/api/admin/applications"),
  adminDeleteApplication: (appId) => request(`/api/admin/applications/${appId}`, { method: "DELETE" }),
  adminListInquiries: () => request("/api/admin/inquiries"),
  adminDeleteInquiry: (id) => request(`/api/admin/inquiries/${id}`, { method: "DELETE" }),
};
