export function formatDeadlineLabel(deadlineIso, daysRemaining) {
  const date = new Date(deadlineIso);
  const formatted = date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
  if (daysRemaining === undefined || daysRemaining === null) {
    return `Closes ${formatted}`;
  }
  if (daysRemaining < 0) {
    return `Closed ${formatted}`;
  }
  if (daysRemaining === 0) {
    return `Closes today • ${formatted}`;
  }
  if (daysRemaining === 1) {
    return `1 day left • ${formatted}`;
  }
  return `${daysRemaining} days left • ${formatted}`;
}

export function getMatchBadgeStyle(score) {
  if (score === null || score === undefined) return "";
  if (score >= 75) {
    return "bg-[#EAF4F1] text-[#0F5C4D] border-[#B7DBD0]";
  }
  if (score >= 60) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  return "bg-[#F3F0EA] text-[#57534E] border-[#E6E2DA]";
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case "Shortlisted":
      return "bg-[#EAF4F1] text-[#0F5C4D] border-[#B7DBD0]";
    case "Interview":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Under Review":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Rejected":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-[#F3F0EA] text-[#44403C] border-[#E6E2DA]";
  }
}

export function getGreeting(name = "") {
  const hr = new Date().getHours();
  const prefix = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const first = name.trim().split(/\s+/)[0];
  return first ? `${prefix}, ${first}` : prefix;
}

export const DOMAIN_OPTIONS = [
  "Software/IT",
  "Data/AI",
  "Civil Engineering",
  "Mechanical Engineering",
  "Electrical",
  "Core Operations",
  "Finance & Commerce",
  "Management & Non-Tech",
  "Science & Research",
  "Arts & Design",
];

export const OPPORTUNITY_TYPES = [
  "Full-Time",
  "Part-Time/Half-Time",
  "Internship",
  "Hackathon",
];

export const WORK_MODES = ["Remote", "Hybrid", "On-Site"];
export const EXPERIENCE_LEVELS = ["Fresher / 0-1 yrs", "1-3 yrs", "3+ yrs"];
export const APPLICATION_STATUSES = ["Applied", "Under Review", "Shortlisted", "Interview", "Rejected"];

export const REPORT_REASONS = [
  "Asking for registration or security fees",
  "Requesting personal ID/bank documents upfront",
  "Suspicious impersonation or fake company",
  "Misleading compensation or scam links",
];
