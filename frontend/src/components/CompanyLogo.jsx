import { useEffect, useState } from "react";

const TINTS = [
  "bg-slate-900 text-white",
  "bg-teal-700 text-white",
  "bg-amber-700 text-white",
  "bg-emerald-800 text-white",
  "bg-stone-800 text-white",
  "bg-cyan-800 text-white",
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getTint(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TINTS[Math.abs(hash) % TINTS.length];
}

function extractDomainFromUrl(logoUrl, companyDomain) {
  if (companyDomain && companyDomain.trim()) {
    return companyDomain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  }
  if (logoUrl && logoUrl.includes("logo.clearbit.com/")) {
    return logoUrl.split("logo.clearbit.com/")[1]?.split("/")[0] || "";
  }
  return "";
}

export default function CompanyLogo({ name, logoUrl, companyDomain, size = "md" }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    setStage(0);
  }, [logoUrl, companyDomain]);

  const dims =
    size === "sm"
      ? "h-9 w-9 text-xs rounded-lg"
      : size === "lg"
      ? "h-12 w-12 text-sm rounded-xl"
      : "h-10 w-10 text-xs rounded-lg";

  const domain = extractDomainFromUrl(logoUrl, companyDomain);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : "";

  const activeSrc = stage === 0 ? (logoUrl || faviconUrl) : stage === 1 ? faviconUrl : "";

  if (!activeSrc || stage >= 2) {
    return (
      <div
        className={`${dims} ${getTint(name)} flex shrink-0 items-center justify-center font-semibold tracking-tight border border-slate-200/60`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center overflow-hidden bg-white border border-slate-200 p-1`}
    >
      <img
        src={activeSrc}
        alt={`${name} logo`}
        className="h-full w-full object-contain"
        onError={() => {
          if (stage === 0 && faviconUrl && activeSrc !== faviconUrl) {
            setStage(1);
          } else {
            setStage(2);
          }
        }}
      />
    </div>
  );
}
