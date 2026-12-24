import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Link2, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import { getSettings, parseLinks } from "@/lib/services/settings";

const col = (title: string, links: { label: string; href: string }[]) => (
  <div>
    <h3 className="mb-3.5 text-sm font-bold uppercase tracking-wider !text-white">{title}</h3>
    <ul className="space-y-2 text-sm text-white/75">
      {links.map((l) => (
        <li key={l.href + l.label}>
          <Link href={l.href} className="inline-flex min-h-[28px] items-center transition hover:text-accent">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const SOCIAL = [
  ["social.facebook", "Facebook", Facebook],
  ["social.instagram", "Instagram", Instagram],
  ["social.whatsapp", "WhatsApp", MessageCircle],
  ["social.youtube", "YouTube", Youtube],
  ["social.other", "Website", Link2],
] as const;

export async function Footer() {
  const s = await getSettings();
  return (
    <footer className="mt-14 bg-primary pb-20 text-white md:pb-0">
      <div className="container grid gap-8 py-12 md:grid-cols-4">
        <div>
          <Image
            src={s["site.logo"] || "/logo/kryohealth-logo-trim.png"}
            alt={s["site.name"]}
            width={150}
            height={117}
            className="h-auto w-[150px] rounded-xl bg-white p-2.5 shadow-sm"
          />
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            {s["footer.about"] || `${s["site.tagline"]}. Your trusted partner for quality healthcare products.`}
          </p>
        </div>
        {col("Quick Links", parseLinks(s["footer.quickLinks"]))}
        {col("Customer Care", parseLinks(s["footer.careLinks"]))}
        <div>
          <h3 className="mb-3.5 text-sm font-bold uppercase tracking-wider !text-white">Contact Us</h3>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              <span>{s["contact.phone"]}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              <span>{s["contact.email"]}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              <span>{s["contact.address"]}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-3 py-4 text-xs text-white/65 sm:flex-row">
          <p>{s["footer.copyright"] || `© ${new Date().getFullYear()} ${s["site.name"]}. All rights reserved.`}</p>
          <ul className="flex gap-2">
            {SOCIAL.filter(([k]) => s[k]).map(([k, l, I]) => (
              <li key={k}>
                <a
                  href={s[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l}
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-white"
                >
                  <I className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
