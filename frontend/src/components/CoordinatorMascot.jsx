import { useId } from "react";

export default function CoordinatorMascot({ size = "md", waving = false, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const dims =
    size === "xs"
      ? "h-6 w-6"
      : size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-12 w-12"
      : size === "xl"
      ? "h-16 w-16"
      : "h-10 w-10";

  const helmetId = `ss-helmet-${uid}`;
  const suitId = `ss-suit-${uid}`;
  const rimId = `ss-rim-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${dims} shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={helmetId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#F5F2EB" />
          <stop offset="100%" stopColor="#E6E1D6" />
        </linearGradient>
        <linearGradient id={suitId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F5C4D" />
          <stop offset="100%" stopColor="#0B4A3E" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D97A5C" />
          <stop offset="100%" stopColor="#C2593B" />
        </linearGradient>
      </defs>

      {/* Waving left arm */}
      <g className={waving ? "animate-bot-wave" : ""}>
        <path
          d="M 35 76 C 24 72, 16 62, 14 53"
          fill="none"
          stroke={`url(#${suitId})`}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="13" cy="51" r="6.5" fill="#FBF1EC" stroke="#C2593B" strokeWidth="1.5" />
      </g>

      {/* Right arm */}
      <path
        d="M 85 76 C 95 79, 100 88, 99 96"
        fill="none"
        stroke={`url(#${suitId})`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="99" cy="97" r="6" fill="#FBF1EC" stroke="#C2593B" strokeWidth="1.5" />

      {/* Boots */}
      <rect x="42" y="99" width="14" height="13" rx="5" fill="#1C1917" />
      <rect x="64" y="99" width="14" height="13" rx="5" fill="#1C1917" />

      {/* Torso */}
      <rect x="36" y="68" width="48" height="35" rx="12" fill={`url(#${suitId})`} />
      <rect x="47" y="76" width="26" height="18" rx="5" fill="#FAF9F6" />
      <rect x="52" y="81" width="10" height="2.8" rx="1.4" fill="#C1DDD4" />
      <rect x="52" y="86.5" width="7" height="2.8" rx="1.4" fill="#E6E2DA" />
      <circle cx="67.5" cy="83.5" r="2.6" fill="#C2593B" />

      {/* Warm headset */}
      <rect x="20" y="31" width="9" height="22" rx="4.5" fill="#0F5C4D" stroke="#FAF9F6" strokeWidth="1.6" />
      <rect x="91" y="31" width="9" height="22" rx="4.5" fill="#0F5C4D" stroke="#FAF9F6" strokeWidth="1.6" />

      {/* Head */}
      <rect x="25" y="10" width="70" height="60" rx="26" fill={`url(#${helmetId})`} stroke="#D6D1C7" strokeWidth="1.8" />
      <rect x="52" y="14" width="16" height="3.2" rx="1.6" fill="#D6D1C7" />

      {/* Friendly screen face */}
      <rect
        x="33"
        y="19"
        width="54"
        height="43"
        rx="18"
        fill="#1C1917"
        stroke={`url(#${rimId})`}
        strokeWidth="3.2"
      />

      {/* Blinking happy eyes */}
      <g className="animate-bot-blink">
        <path
          d="M 43 40 Q 48 34 53 40"
          fill="none"
          stroke="#FAF9F6"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 67 40 Q 72 34 77 40"
          fill="none"
          stroke="#FAF9F6"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Subtle rosy cheeks */}
      <circle cx="42" cy="46" r="2.6" fill="#D97A5C" opacity="0.55" />
      <circle cx="78" cy="46" r="2.6" fill="#D97A5C" opacity="0.55" />

      {/* Warm smile */}
      <path
        d="M 53 47 Q 60 54 67 47"
        fill="none"
        stroke="#FAF9F6"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
