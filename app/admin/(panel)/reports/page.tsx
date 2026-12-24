import { requirePermission } from "@/lib/auth";
import { REPORTS, buildReport } from "@/lib/services/reports";
import { resolveRange } from "@/lib/services/analytics";
import { getSettings } from "@/lib/services/settings";
import { PageHeader, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";
const RANGES = [["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["3m", "Last 3 months"], ["year", "This year"], ["custom", "Custom range"]];
export default async function Reports({ searchParams: sp }: { searchParams: { type?: string; range?: string; from?: string; to?: string } }) {
  await requirePermission("reports.read"); const type = sp.type && REPORTS[sp.type] ? sp.type : "sales"; const tz = (await getSettings())["site.timezone"];
  const r = resolveRange(sp.range, sp.from, sp.to, tz); const rep = await buildReport(type, { start: r.start, end: r.end, tz });
  const qs = new URLSearchParams({ range: r.range, ...(sp.from ? { from: sp.from } : {}), ...(sp.to ? { to: sp.to } : {}) }).toString(); const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <div><PageHeader title="Reports" sub={`${r.start.toLocaleDateString("en-GB")} to ${r.end.toLocaleDateString("en-GB")} · times in ${tz}${type === "annual-revenue" ? " · all years" : type === "inventory" ? " · current stock" : ""}`} />
      <form className="mb-4 flex flex-wrap items-end gap-2"><select name="type" defaultValue={type} aria-label="Report" className={sel}>{Object.entries(REPORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select name="range" defaultValue={r.range} aria-label="Range" className={sel}>{RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="From" className={sel} /><input type="date" name="to" defaultValue={sp.to} aria-label="To" className={sel} /><button className="btn-primary">Run</button></form>
      <div className="mb-3 flex flex-wrap gap-2">{(["csv", "xlsx", "pdf"] as const).map((f) => <a key={f} href={`/api/admin/reports/${type}?${qs}&format=${f}`} className="btn-outline">Export {f === "xlsx" ? "Excel" : f.toUpperCase()}</a>)}</div>
      {rep && <Table><thead><tr>{rep.columns.map((c) => <th key={c} className={th}>{c}</th>)}</tr></thead><tbody className="divide-y divide-line">{rep.rows.slice(0, 200).map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} className={td}>{typeof c === "number" ? c.toLocaleString("en-PK") : c}</td>)}</tr>)}{!rep.rows.length && <tr><td className={td} colSpan={rep.columns.length}>No data for this period.</td></tr>}</tbody></Table>}
      {rep && rep.rows.length > 200 && <p className="mt-2 text-xs text-ink/60">Showing the first 200 of {rep.rows.length} rows. Export for the full report.</p>}</div>
  );
}
