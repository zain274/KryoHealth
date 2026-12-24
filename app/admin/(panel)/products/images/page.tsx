import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { BulkImages } from "@/components/admin/bulk-images";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Bulk product photos" };
export default async function Page() {
  await requirePermission("products.update");
  return <div className="max-w-3xl"><PageHeader title="Bulk product photos" sub="Upload real product photos by SKU."><Link href="/admin/products" className="btn-outline">Back</Link></PageHeader><BulkImages /></div>;
}
