"use client";
import { useFormState, useFormStatus } from "react-dom";
import { subscribeNewsletter } from "@/app/actions/store";
function Btn() { const { pending } = useFormStatus(); return <button disabled={pending} className="btn bg-primary text-white hover:bg-primary/90">{pending ? "Subscribing…" : "Subscribe"}</button>; }
export function NewsletterForm() {
  const [s, action] = useFormState(subscribeNewsletter, {});
  return (
    <form action={action} className="w-full max-w-md" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nl-email" className="sr-only">Email address</label>
        <input id="nl-email" name="email" type="email" autoComplete="email" placeholder="Your email address" className="min-h-[44px] flex-1 rounded-xl border border-line bg-white px-4 text-sm" />
        <Btn />
      </div>
      {(s.fieldErrors?.email?.[0] || s.error) && <p role="alert" className="mt-1 text-xs text-red-600">{s.fieldErrors?.email?.[0] ?? s.error}</p>}
      {s.success && <p role="status" className="mt-1 text-xs text-accent">{s.success}</p>}
    </form>
  );
}
