export function formatDeadlineLabel(deadlineIso, daysRemaining) {
  const date = new Date(deadlineIso);
  const formatted = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (daysRemaining === 0) {
    return `Closes today • ${formatted}`;
  }
  if (daysRemaining === 1) {
    return `Closes in 1 day • ${formatted}`;
  }
  return `Closes in ${daysRemaining} days • ${formatted}`;
}

export function getMatchBadgeStyle(score) {
  if (score === null || score === undefined) return null;
  if (score >= 75) {
    return "bg-teal-50 text-teal-800 border-teal-200";
  }
  if (score >= 60) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case "Shortlisted":
      return "bg-teal-50 text-teal-800 border-teal-200";
    case "Interview":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "Under Review":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Rejected":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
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
