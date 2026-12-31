import { BAND_FOOTNOTE, FEE_FOOTNOTE, FEE_FOOTNOTE_OFFICIAL } from "@/lib/chance";
import { money, type CollegeSummary } from "@/lib/collegeSnippet";

/**
 * The summary box under a college's H1: the numbers its search snippet quotes,
 * and nothing the data does not hold — a tile with no figure is left out
 * rather than shown as a dash. Sits in the (light, since 2026-10-21) header of both templates.
 */
export default function CollegeGlance({ s }: { s: CollegeSummary }) {
  const n = (v: number) => v.toLocaleString("en-IN");
  const tiles: { label: string; value: string; sub?: string }[] = [];
  if (s.band)
    tiles.push({
      label: `General cutoff${s.band.year ? ` ${s.band.year}` : ""}*`,
      value: s.band.text,
      sub: s.kind === "ug" ? (/quota|\baiq\b/i.test(s.band.quota) ? s.band.quota : `${s.band.quota} quota`) : `${s.band.course} · ${s.band.quota}`,
    });
  if (s.fee && s.feeOfficial) {
    // Exact figures from 2026-27 notices: both ends name their seat, so the low fee is never read against another seat.
    const { lo, hi, tuition } = s.feeOfficial;
    const seat = (e: { quota: string; course: string }) => `${e.quota}, ${e.course}`;
    tiles.push({
      label: `${tuition ? "Tuition" : "Fee"} / year, 2026-27`,
      value: s.fee,
      sub: s.fee.includes("–") ? `From ${seat(lo)} to ${seat(hi)}` : seat(lo),
    });
  } else if (s.fee) tiles.push({ label: "Tuition / year*", value: s.fee });
  else if (s.feeOther) tiles.push({ label: `${s.feeOther.tuition ? "Tuition" : "Fee"}, 2026-27`, value: s.feeOther.text, sub: s.feeOther.quota });
  if (s.seats)
    tiles.push({
      label: s.kind === "ug" ? `${s.course} seats` : s.kind === "dnb" ? "DNB seats" : "PG seats",
      value: n(s.seats),
      sub: s.branches
        ? `${s.branches} ${s.kind === "dnb" ? (s.branches === 1 ? "speciality" : "specialities") : "branches"}${s.fromNmc ? " · NMC" : ""}`
        : s.fromNmc
          ? "Approved by NMC"
          : undefined,
    });
  if (s.stipend)
    tiles.push({
      label: "Stipend / month",
      value: money(s.stipend),
      sub: s.stipendSource === "official" ? "First year, official" : s.stipendSource === "reported" ? "First year, reported" : "First year, as listed",
    });
  if (s.type) tiles.push({ label: "Type", value: s.type, sub: s.established ? `Est. ${s.established}` : undefined });
  else if (s.established) tiles.push({ label: "Established", value: String(s.established) });

  if (!tiles.length) return null;
  return (
    <div className="mt-8">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm">
            <dt className="order-2 mt-1 text-[13px] font-semibold leading-snug text-muted-foreground">{t.label}</dt>
            <dd className="tnum font-heading order-1 text-[19px] font-extrabold leading-tight text-foreground [overflow-wrap:anywhere] md:text-[21px]">{t.value}</dd>
            {t.sub && <dd className="order-3 mt-0.5 text-[12px] leading-snug text-muted-foreground">{t.sub}</dd>}
          </div>
        ))}
      </dl>
      {(s.band || s.fee || s.feeOther) && (
        <p className="mt-3 max-w-[90ch] text-[12px] leading-relaxed text-muted-foreground">
          {s.band ? BAND_FOOTNOTE : ""}{" "}
          {s.feeOther ? FEE_FOOTNOTE_OFFICIAL : s.fee ? (s.feeOfficial ? FEE_FOOTNOTE_OFFICIAL : FEE_FOOTNOTE.replace(/^\*/, "")) : ""}
        </p>
      )}
    </div>
  );
}
