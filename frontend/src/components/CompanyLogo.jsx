import { useEffect, useState } from "react";

const TINTS = [
  "bg-[#EAF4F1] text-[#0F5C4D] border-[#C1DDD4]",
  "bg-[#FBF1EC] text-[#B34E31] border-[#F0CFC2]",
  "bg-indigo-50 text-indigo-700 border-indigo-200",
  "bg-amber-50 text-amber-800 border-amber-200",
  "bg-stone-100 text-stone-700 border-stone-200",
  "bg-sky-50 text-sky-800 border-sky-200",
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
      ? "h-9 w-9 text-xs rounded-xl"
      : size === "lg"
      ? "h-12 w-12 text-sm rounded-2xl"
      : "h-11 w-11 text-xs rounded-xl";

  const domain = extractDomainFromUrl(logoUrl, companyDomain);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : "";

  const activeSrc = stage === 0 ? (logoUrl || faviconUrl) : stage === 1 ? faviconUrl : "";

  if (!activeSrc || stage >= 2) {
    return (
      <div
        className={`${dims} ${getTint(name)} flex shrink-0 items-center justify-center font-bold tracking-tight border`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center overflow-hidden bg-white border border-[#E6E2DA] p-1.5 shadow-xs`}
    >
      <img
        src={activeSrc}
        alt={`${name} logo`}
        loading="lazy"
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
