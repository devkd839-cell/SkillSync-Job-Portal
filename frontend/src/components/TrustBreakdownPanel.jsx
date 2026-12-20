import { AlertTriangle, CheckCircle2, Globe, ShieldAlert, ShieldCheck } from "lucide-react";

export default function TrustBreakdownPanel({
  trustBreakdown,
  title = "Employer Trust & Domain Verification",
}) {
  if (!trustBreakdown) return null;

  const net = trustBreakdown.network_features || {};
  const trustScore = trustBreakdown.overall_trust_score ?? 90;
  const textRisk = trustBreakdown.text_risk_score ?? 0;
  const netRisk = trustBreakdown.network_risk_score ?? 0;
  const isRisky = trustBreakdown.impersonation_flag || trustScore < 65;

  const dnsBadges = [
    { label: "MX Record", ok: Boolean(net.has_mx_record), detail: net.mx_detail },
    { label: "SPF (v=spf1)", ok: Boolean(net.has_spf_record), detail: net.spf_detail },
    { label: "DMARC Policy", ok: Boolean(net.has_dmarc_record), detail: net.dmarc_detail },
    { label: "Official Domain", ok: !net.is_free_email },
  ];

  return (
    <div className="rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 space-y-3.5 text-xs text-[#44403C]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2DA] pb-2.5">
        <div className="flex items-center gap-2">
          {isRisky ? (
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-[#0F5C4D]" />
          )}
          <span className="font-bold text-[#1C1917]">{title}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-[#E6E2DA] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#78716C]">
            {trustBreakdown.model_source || "calibrated_fallback"}
          </span>
          <span
            className={`tabular-nums rounded-full border px-2.5 py-0.5 font-bold ${
              isRisky
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
            }`}
          >
            Trust: {trustScore}/100
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E6E2DA] bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#78716C]">
            <span>Text Risk</span>
            <span className="tabular-nums font-bold text-[#1C1917]">{textRisk}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
            <div
              className={`h-full rounded-full ${textRisk >= 50 ? "bg-rose-500" : "bg-[#0F5C4D]"}`}
              style={{ width: `${Math.min(100, Math.max(4, textRisk))}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E6E2DA] bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#78716C]">
            <span>Domain Risk</span>
            <span className="tabular-nums font-bold text-[#1C1917]">{netRisk}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
            <div
              className={`h-full rounded-full ${netRisk >= 50 ? "bg-rose-500" : "bg-[#0F5C4D]"}`}
              style={{ width: `${Math.min(100, Math.max(4, netRisk))}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E6E2DA] bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#78716C]">
            <span>Brand Spoof Check</span>
            <span
              className={`tabular-nums font-bold ${
                trustBreakdown.impersonation_flag ? "text-rose-600" : "text-[#0F5C4D]"
              }`}
            >
              {Number(net.homoglyph_similarity_score || 0).toFixed(2)}
            </span>
          </div>
          <p className="mt-1 text-[10px] font-medium text-[#78716C]">
            {trustBreakdown.impersonation_flag
              ? `Flagged (${net.matched_protected_brand || "brand"})`
              : "No impersonation detected"}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
          <Globe className="h-3.5 w-3.5 text-[#0F5C4D]" />
          Live DNS Check ({net.domain || "domain"})
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {dnsBadges.map((item) => (
            <div
              key={item.label}
              title={item.detail || ""}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${
                item.ok
                  ? "border-[#C1DDD4] bg-[#EAF4F1] text-[#0F5C4D]"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>
        {net.is_academic_domain && (
          <p className="text-[11px] font-semibold text-[#0F5C4D]">
            Recognized Academic Institution Domain (.edu / .ac.in)
          </p>
        )}
      </div>

      {trustBreakdown.top_risk_factors && trustBreakdown.top_risk_factors.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
            Risk Notes
          </p>
          <ul className="space-y-1">
            {trustBreakdown.top_risk_factors.map((factor, idx) => (
              <li
                key={idx}
                className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F5C4D]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          All text and domain safety checks passed cleanly.
        </p>
      )}
    </div>
  );
}
