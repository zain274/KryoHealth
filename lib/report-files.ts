import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Report } from "@/lib/services/reports";

export async function toXlsx(r: Report) {
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(r.title.slice(0, 30)); ws.addRow(r.columns).font = { bold: true };
  for (const row of r.rows) ws.addRow(row.map((c) => (typeof c === "string" && /^[=+\-@]/.test(c) ? `'${c}` : c))); // never let a cell be read as a formula
  ws.columns.forEach((c) => { c.width = 18; }); return Buffer.from(await wb.xlsx.writeBuffer());
}
const t = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");
export async function toPdf(r: Report, subtitle: string) {
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 842, H = 595, L = 36, colW = (W - 2 * L) / r.columns.length; let page = pdf.addPage([W, H]), y = H - 40;
  const head = () => { page.drawText(t(r.title), { x: L, y, size: 15, font: bold, color: rgb(0.03, 0.23, 0.4) }); y -= 14; page.drawText(t(subtitle), { x: L, y, size: 8, font, color: rgb(0.4, 0.45, 0.5) }); y -= 20;
    r.columns.forEach((c, i) => page.drawText(t(c).slice(0, Math.floor(colW / 5)), { x: L + i * colW, y, size: 8, font: bold })); y -= 14; };
  head();
  for (const row of r.rows) {
    if (y < 40) { page = pdf.addPage([W, H]); y = H - 40; head(); }
    row.forEach((c, i) => page.drawText(t(String(c)).slice(0, Math.floor(colW / 4.4)), { x: L + i * colW, y, size: 8, font })); y -= 12;
  }
  if (!r.rows.length) page.drawText("No data for this period.", { x: L, y, size: 10, font });
  return pdf.save();
}
