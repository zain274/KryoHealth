import nodemailer from "nodemailer";
import { getSettings } from "@/lib/services/settings";
import { decrypt } from "@/lib/crypto";

export type Mail = { to: string; subject: string; text: string; kind?: "order" | "notification" };
async function config() {
  const s = await getSettings();
  const host = s["smtp.host"] || process.env.SMTP_HOST; if (!host) return null;
  const pass = s["smtp.password"] ? decrypt(s["smtp.password"]) : process.env.SMTP_PASSWORD ?? null;
  const port = Number(s["smtp.port"] || process.env.SMTP_PORT || 587), user = s["smtp.user"] || process.env.SMTP_USER;
  return { s, transport: nodemailer.createTransport({ host, port, secure: s["smtp.secure"] === "1" || port === 465, auth: user && pass ? { user, pass } : undefined, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 }),
    from: `"${(s["email.fromName"] || s["site.name"]).replace(/["\r\n]/g, "")}" <${(s["email.fromEmail"] || user || s["contact.email"]).replace(/[\r\n<>]/g, "")}>` };
}
/** Never throws: a mail failure must not break checkout or an order update. Returns an error message or null. */
export async function sendMail(m: Mail): Promise<string | null> {
  try {
    const c = await config();
    if (c && m.kind === "order" && c.s["email.orderConfirmation"] === "0") return null;
    if (c && m.kind === "notification" && c.s["email.notifications"] === "0") return null;
    if (!c) { if (process.env.NODE_ENV !== "production") console.info(`[mail:dev] to=${m.to} subject=${m.subject}\n${m.text}`); else console.warn("[mail] SMTP not configured; skipped:", m.subject); return "SMTP is not configured."; }
    await c.transport.sendMail({ from: c.from, to: m.to, subject: m.subject.replace(/[\r\n]+/g, " ").slice(0, 200), text: m.text });
    return null;
  } catch (e) { console.error("[mail] send failed", (e as Error).message); return (e as Error).message; }
}
