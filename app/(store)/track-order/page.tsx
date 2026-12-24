import { TrackForm } from "@/components/storefront/track-form";
export const metadata = { title: "Track your order" };
export default function TrackOrder() {
  return <main className="container max-w-xl py-8"><h1 className="text-2xl">Track your order</h1><p className="mb-5 text-sm text-ink/70">Enter your order number and the email or phone you ordered with.</p><TrackForm /></main>;
}
