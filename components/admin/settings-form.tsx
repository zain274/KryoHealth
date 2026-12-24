import { saveSettingsAction } from "@/app/actions/admin-content";
import { GROUPS } from "@/lib/settings-schema";
import { AdminForm, Check, Input, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";

export function SettingsForm({ group, values }: { group: string; values: Record<string, string> }) {
  const g = GROUPS[group];
  return (
    <div className="card p-5"><AdminForm action={saveSettingsAction} hidden={{ group }} submitLabel={`Save ${g.title.toLowerCase()} settings`} className="max-w-2xl">
      {g.fields.map((f) => {
        const v = values[f.key] ?? "";
        if (f.type === "checkbox") return <div key={f.key}><Check name={f.key} label={f.label} defaultChecked={v === "1"} />{f.hint && <p className="text-xs text-ink/60">{f.hint}</p>}</div>;
        if (f.type === "image") return <ImageUploader key={f.key} name={f.key} label={f.label} initial={v ? [v] : []} />;
        if (f.type === "textarea") return <Textarea key={f.key} name={f.key} label={f.label} hint={f.hint} rows={f.key.startsWith("footer.") ? 5 : 3} defaultValue={v} />;
        if (f.type === "secret") return <Input key={f.key} name={f.key} label={f.label} hint={f.hint} type="password" autoComplete="new-password" placeholder={v ? "•••••••• (saved)" : ""} />;
        return <Input key={f.key} name={f.key} label={f.label} hint={f.hint} type={f.type === "email" ? "email" : f.type === "number" ? "number" : "text"} defaultValue={v} list={f.type === "timezone" ? "tzlist" : undefined} />;
      })}
      {group === "general" && <datalist id="tzlist">{(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []).map((z) => <option key={z} value={z} />)}</datalist>}
    </AdminForm></div>
  );
}
