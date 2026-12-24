"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { FormState } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

const Ctx = createContext<FormState>({});
function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{pending ? "Saving…" : label}</button>;
}
export function AdminForm({ action, children, submitLabel = "Save", hidden = {}, className }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: React.ReactNode; submitLabel?: string; hidden?: Record<string, string>; className?: string }) {
  const [s, formAction] = useFormState(action, {} as FormState);
  useEffect(() => { if (s.success) toast.success(s.success); }, [s]);
  return (
    <Ctx.Provider value={s}>
      <form action={formAction} className={cn("space-y-5", className)} noValidate>
        {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {s.error && <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{s.error}</p>}
        {children}
        <div className="flex items-center gap-3"><Submit label={submitLabel} /></div>
      </form>
    </Ctx.Provider>
  );
}

type Common = { name: string; label: string; hint?: string; className?: string };
const useErr = (name: string) => useContext(Ctx).fieldErrors?.[name]?.[0];
const base = "min-h-[44px] w-full rounded-xl border border-line bg-white px-3 text-sm outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25 aria-[invalid=true]:border-red-500";
function Wrap({ name, label, hint, err, className, children }: Common & { err?: string; children: React.ReactNode }) {
  return <div className={className}><label htmlFor={name} className="mb-1.5 block text-sm font-medium">{label}</label>{children}
    {err ? <p id={`${name}-err`} role="alert" className="mt-1 text-xs text-red-600">{err}</p> : hint ? <p className="mt-1 text-xs text-ink/60">{hint}</p> : null}</div>;
}
export function Input({ name, label, hint, className, ...p }: Common & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const err = useErr(name);
  return <Wrap {...{ name, label, hint, className, err }}><input id={name} name={name} aria-invalid={!!err} aria-describedby={err ? `${name}-err` : undefined} className={base} {...p} /></Wrap>;
}
export function Textarea({ name, label, hint, className, ...p }: Common & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const err = useErr(name);
  return <Wrap {...{ name, label, hint, className, err }}><textarea id={name} name={name} aria-invalid={!!err} className={cn(base, "py-2")} {...p} /></Wrap>;
}
export function Select({ name, label, hint, className, options, placeholder, ...p }: Common & { options: { value: string; label: string }[]; placeholder?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  const err = useErr(name);
  return <Wrap {...{ name, label, hint, className, err }}><select id={name} name={name} aria-invalid={!!err} className={base} {...p}>{placeholder != null && <option value="">{placeholder}</option>}{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Wrap>;
}
export function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return <label className="flex min-h-[44px] items-center gap-2.5 text-sm"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-[#078F91]" />{label}</label>;
}
/** Auto-fills the slug from the name until the admin edits the slug by hand. */
export function SlugInput({ defaultValue, nameField = "name" }: { defaultValue?: string; nameField?: string }) {
  const [touched, setTouched] = useState(!!defaultValue); const [v, setV] = useState(defaultValue ?? "");
  useEffect(() => {
    const el = document.getElementById(nameField) as HTMLInputElement | null; if (!el || touched) return;
    const on = () => setV(el.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    el.addEventListener("input", on); return () => el.removeEventListener("input", on);
  }, [touched, nameField]);
  return <Input name="slug" label="Slug" hint="Auto-generated from the name; editable." value={v} onChange={(e) => { setTouched(true); setV(e.target.value); }} />;
}
