import { z } from "zod";
import { IMAGE_URL } from "@/lib/storage";
export type FieldDef = { key: string; label: string; type: "text" | "textarea" | "email" | "url" | "checkbox" | "image" | "number" | "secret" | "timezone"; hint?: string };
export const GROUPS: Record<string, { title: string; fields: FieldDef[] }> = {
  general: { title: "General", fields: [
    { key: "site.name", label: "Website name", type: "text" }, { key: "site.tagline", label: "Tagline", type: "text" }, { key: "site.description", label: "Website description", type: "textarea" },
    { key: "site.logo", label: "Logo", type: "image", hint: "Shown in the storefront header. Leave empty for the default KryoHealth logo." }, { key: "site.favicon", label: "Favicon", type: "image" },
    { key: "contact.email", label: "Contact email", type: "email" }, { key: "contact.phone", label: "Phone number", type: "text" }, { key: "contact.address", label: "Address", type: "textarea" },
    { key: "site.currency", label: "Currency code", type: "text", hint: "e.g. PKR. Used in product structured data. Prices display as Rs." }, { key: "site.timezone", label: "Time zone", type: "timezone", hint: "Used for dashboard and report dates." },
    { key: "payment.bankDetails", label: "Bank transfer instructions", type: "textarea", hint: "Shown to customers who choose bank transfer." } ] },
  social: { title: "Social media", fields: [
    { key: "social.facebook", label: "Facebook", type: "url" }, { key: "social.instagram", label: "Instagram", type: "url" }, { key: "social.whatsapp", label: "WhatsApp link", type: "url", hint: "e.g. https://wa.me/923001234567" },
    { key: "social.youtube", label: "YouTube", type: "url" }, { key: "social.other", label: "Other link", type: "url" } ] },
  seo: { title: "SEO", fields: [
    { key: "seo.title", label: "Homepage SEO title", type: "text" }, { key: "seo.description", label: "Meta description", type: "textarea" }, { key: "seo.keywords", label: "Keywords", type: "text", hint: "Comma separated" },
    { key: "seo.ogImage", label: "Open Graph image", type: "image" }, { key: "seo.robotsIndex", label: "Allow search engines to index the site", type: "checkbox", hint: "Sitemap: /sitemap.xml · Robots: /robots.txt (both generated automatically)." } ] },
  email: { title: "Email", fields: [
    { key: "smtp.host", label: "SMTP host", type: "text" }, { key: "smtp.port", label: "SMTP port", type: "number" }, { key: "smtp.secure", label: "Use SSL/TLS (port 465)", type: "checkbox" },
    { key: "smtp.user", label: "SMTP username", type: "text" }, { key: "smtp.password", label: "SMTP password", type: "secret", hint: "Stored encrypted. Leave blank to keep the current password." },
    { key: "email.fromName", label: "Sender name", type: "text" }, { key: "email.fromEmail", label: "Sender email", type: "email" },
    { key: "email.orderConfirmation", label: "Send order confirmation emails", type: "checkbox" }, { key: "email.notifications", label: "Send customer notification emails", type: "checkbox" } ] },
  footer: { title: "Footer", fields: [
    { key: "footer.about", label: "About text", type: "textarea" }, { key: "footer.quickLinks", label: "Quick links", type: "textarea", hint: "One per line: Label|/path" }, { key: "footer.careLinks", label: "Customer care links", type: "textarea", hint: "One per line: Label|/path" },
    { key: "footer.copyright", label: "Copyright text", type: "text" } ] },
};
export function parseGroup(group: string, f: FormData): { values: Record<string, string>; errors: Record<string, string[]> } {
  const g = GROUPS[group]; const values: Record<string, string> = {}; const errors: Record<string, string[]> = {};
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  for (const d of g?.fields ?? []) {
    const raw = f.get(d.key); const v = typeof raw === "string" ? raw.trim() : ""; const bad = (m: string) => { errors[d.key] = [m]; };
    if (d.type === "checkbox") { values[d.key] = raw === "on" ? "1" : "0"; continue; }
    if (d.type === "secret") { if (v) values[d.key] = v; continue; }
    if (v.length > (d.type === "textarea" ? 3000 : 500)) { bad("Too long"); continue; }
    if (v && d.type === "email" && !z.string().email().safeParse(v).success) bad("Enter a valid email");
    else if (v && d.type === "url" && !/^https:\/\/[^\s]+$/.test(v)) bad("Must start with https://");
    else if (v && d.type === "image" && !IMAGE_URL.test(v)) bad("Invalid image");
    else if (v && d.type === "number" && !(Number.isInteger(Number(v)) && Number(v) > 0 && Number(v) < 65536)) bad("Enter a valid port");
    else if (v && d.type === "timezone" && zones.length && !zones.includes(v)) bad("Unknown time zone");
    values[d.key] = v;
  }
  return { values, errors };
}
