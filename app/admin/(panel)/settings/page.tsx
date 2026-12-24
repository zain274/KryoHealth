import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/services/settings";
import { GROUPS } from "@/lib/settings-schema";
import { sendTestEmailAction } from "@/app/actions/admin-content";
import { SettingsForm } from "@/components/admin/settings-form";
import { Banner, PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";
export default async function Settings({ searchParams: sp }: { searchParams: { tab?: string; msg?: string; kind?: string } }) {
  await requirePermission("settings.manage"); const tab = sp.tab && GROUPS[sp.tab] ? sp.tab : "general";
  const s = await getSettings(); const safe = { ...s }; if (safe["smtp.password"]) safe["smtp.password"] = "set"; // the encrypted password never reaches the browser
  return (
    <div className="max-w-4xl"><PageHeader title="Website settings" sub="Everything here is stored in the database and applies immediately." /><Banner msg={sp.msg} kind={sp.kind} />
      <div role="tablist" className="mb-5 flex flex-wrap gap-x-5 border-b border-line">{Object.entries(GROUPS).map(([k, g]) => (
        <Link key={k} role="tab" aria-selected={tab === k} href={`/admin/settings?tab=${k}`} className={`-mb-px flex min-h-[44px] items-center border-b-2 text-sm font-semibold ${tab === k ? "border-secondary text-secondary" : "border-transparent text-ink/60"}`}>{g.title}</Link>))}</div>
      <SettingsForm key={tab} group={tab} values={safe} />
      {tab === "email" && <form action={sendTestEmailAction} className="card mt-5 flex flex-wrap items-center gap-3 p-4 text-sm"><p className="flex-1">Save first, then send a test message to your own address.</p><button className="btn-outline">Send test email</button></form>}</div>
  );
}
