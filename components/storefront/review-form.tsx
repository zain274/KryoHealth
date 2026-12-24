"use client";
import { useFormState, useFormStatus } from "react-dom";
import { submitReview } from "@/app/actions/store";
function Btn() { const { pending } = useFormStatus(); return <button disabled={pending} className="btn-primary">{pending ? "Submitting…" : "Submit review"}</button>; }
export function ReviewForm({ productId }: { productId: string }) {
  const [s, action] = useFormState(submitReview, {});
  return (
    <form action={action} className="card mt-6 space-y-3 p-5">
      <h3 className="text-base">Write a review</h3><input type="hidden" name="productId" value={productId} />
      <label className="block text-sm">Rating<select name="rating" defaultValue="5" className="mt-1 block min-h-[44px] w-full rounded-lg border border-line px-2">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 && "s"}</option>)}</select></label>
      <label className="block text-sm">Title (optional)<input name="title" maxLength={120} className="mt-1 block min-h-[44px] w-full rounded-lg border border-line px-3" /></label>
      <label className="block text-sm">Your review<textarea name="body" rows={4} required maxLength={2000} className="mt-1 block w-full rounded-lg border border-line p-3" /></label>
      {(s.error || s.fieldErrors?.body) && <p role="alert" className="text-sm text-red-600">{s.error ?? s.fieldErrors?.body?.[0]}</p>}
      {s.success && <p role="status" className="text-sm text-accent">{s.success}</p>}<Btn />
    </form>
  );
}
