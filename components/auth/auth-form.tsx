"use client";
import { useFormState, useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { FormState } from "@/lib/auth/types";

type Field = { name: string; label: string; type?: string; autoComplete?: string; hint?: string; optional?: boolean };

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full">
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending ? "Please wait…" : label}
    </button>
  );
}

export function AuthForm({ action, fields, submitLabel, hidden = {}, defaults = {} }: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  fields: Field[]; submitLabel: string; hidden?: Record<string, string>; defaults?: Record<string, string>;
}) {
  const [state, formAction] = useFormState(action, {} as FormState);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{state.success}
        </p>
      )}
      {fields.map((f) => {
        const err = state.fieldErrors?.[f.name]?.[0];
        return (
          <div key={f.name}>
            <label htmlFor={f.name} className="mb-1.5 block text-sm font-medium text-ink">
              {f.label}{f.optional && <span className="text-ink/50"> (optional)</span>}
            </label>
            <input id={f.name} name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} defaultValue={defaults[f.name]}
              aria-invalid={!!err} aria-describedby={err ? `${f.name}-err` : f.hint ? `${f.name}-hint` : undefined}
              className="min-h-[44px] w-full rounded-xl border border-line bg-white px-3.5 text-sm outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25 aria-[invalid=true]:border-red-500" />
            {err ? <p id={`${f.name}-err`} className="mt-1 text-xs text-red-600">{err}</p>
              : f.hint ? <p id={`${f.name}-hint`} className="mt-1 text-xs text-ink/60">{f.hint}</p> : null}
          </div>
        );
      })}
      <Submit label={submitLabel} />
    </form>
  );
}
