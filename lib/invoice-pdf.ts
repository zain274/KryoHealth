import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
type Inv = { orderNumber: string; createdAt: Date; store: string; contact: string; billTo: string[]; payment: string; items: { name: string; qty: number; price: number; total: number }[]; subtotal: number; discount: number; shipping: number; tax: number; total: number };
// Standard PDF fonts only cover Latin-1; anything else is replaced so rendering never throws.
const t = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");
const rs = (n: number) => `Rs. ${n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function buildInvoicePdf(inv: Inv) {
  const pdf = await PDFDocument.create(); const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]); let y = 800; const L = 48, R = 547;
  const text = (s: string, x: number, size = 10, f = font, color = rgb(0.06, 0.17, 0.29)) => page.drawText(t(s), { x, y, size, font: f, color });
  const right = (s: string, x: number, size = 10, f = font) => { const w = f.widthOfTextAtSize(t(s), size); page.drawText(t(s), { x: x - w, y, size, font: f, color: rgb(0.06, 0.17, 0.29) }); };
  text(inv.store, L, 20, bold, rgb(0.03, 0.23, 0.4)); y -= 16; text(inv.contact, L, 9); y -= 30;
  text("INVOICE", L, 14, bold); right(`#${inv.orderNumber}`, R, 12, bold); y -= 16; text(`Date: ${inv.createdAt.toISOString().slice(0, 10)}`, L); right(`Payment: ${inv.payment}`, R); y -= 24;
  text("Bill to", L, 9, bold); y -= 13; for (const l of inv.billTo) { text(l, L); y -= 13; } y -= 12;
  page.drawRectangle({ x: L - 4, y: y - 5, width: R - L + 8, height: 20, color: rgb(0.96, 0.98, 0.98) });
  text("Item", L, 9, bold); right("Qty", 360, 9, bold); right("Price", 450, 9, bold); right("Total", R, 9, bold); y -= 22;
  for (const i of inv.items) {
    if (y < 140) { page = pdf.addPage([595, 842]); y = 800; }
    text(i.name.length > 55 ? `${i.name.slice(0, 54)}...` : i.name, L); right(String(i.qty), 360); right(rs(i.price), 450); right(rs(i.total), R); y -= 16;
  }
  y -= 8; page.drawLine({ start: { x: 330, y }, end: { x: R, y }, thickness: 0.5, color: rgb(0.8, 0.85, 0.9) }); y -= 16;
  for (const [l, v] of [["Subtotal", inv.subtotal], ["Discount", -inv.discount], ["Shipping", inv.shipping], ["Tax", inv.tax]] as const) { text(l, 340); right(v < 0 ? `- ${rs(-v)}` : rs(v), R); y -= 15; }
  text("Total", 340, 12, bold); right(rs(inv.total), R, 12, bold);
  return pdf.save();
}
