"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { clearWishlist } from "@/app/actions/store";
export function ClearWishlist() {
  const [p, start] = useTransition();
  return <button disabled={p} onClick={() => start(async () => { const r = await clearWishlist(); if (r.ok) toast.success(r.message!); })} className="btn-outline">Clear Wishlist</button>;
}
