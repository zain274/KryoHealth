import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add coupon" };
export default async function NewCoupon() { await requirePermission("coupons.manage"); return <div className="max-w-3xl"><PageHeader title="Add coupon"><Link href="/admin/coupons" className="btn-outline">Back</Link></PageHeader><CouponForm /></div>; }
