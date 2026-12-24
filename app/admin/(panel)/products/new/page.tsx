import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add product" };
export default async function NewProduct() {
  await requirePermission("products.create");
  return <div className="max-w-4xl"><PageHeader title="Add product"><Link href="/admin/products" className="btn-outline">Back</Link></PageHeader><ProductForm /></div>;
}
