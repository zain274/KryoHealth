import { NextResponse } from "next/server";
import { guardApi } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { toCsv } from "@/lib/csv";
import { toPdf, toXlsx } from "@/lib/report-files";
import { buildReport } from "@/lib/services/reports";
import { resolveRange } from "@/lib/services/analytics";
import { getSettings } from "@/lib/services/settings";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { type: string } }) {
  const g = await guardApi("reports.read"); if ("error" in g) return g.error;
  const q = new URL(req.url).searchParams; const tz = (await getSettings())["site.timezone"]; const range = resolveRange(q.get("range") ?? undefined, q.get("from") ?? undefined, q.get("to") ?? undefined, tz);
  const rep = await buildReport(params.type, { start: range.start, end: range.end, tz }); if (!rep) return NextResponse.json({ error: "Unknown report" }, { status: 404 });
  const format = q.get("format") ?? "csv", name = `${params.type}-${new Date().toISOString().slice(0, 10)}`;
  await audit({ userId: g.user.id, action: "report.export", entity: "Report", entityId: params.type, meta: { format } });
  const h = (type: string, ext: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="${name}.${ext}"`, "Cache-Control": "no-store" });
  if (format === "xlsx") return new NextResponse(new Uint8Array(await toXlsx(rep)), { headers: h("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx") });
  if (format === "pdf") return new NextResponse(new Uint8Array(await toPdf(rep, `${range.start.toISOString().slice(0, 10)} to ${range.end.toISOString().slice(0, 10)} (${tz})`)), { headers: h("application/pdf", "pdf") });
  return new NextResponse(toCsv([rep.columns, ...rep.rows]), { headers: h("text/csv; charset=utf-8", "csv") });
}
