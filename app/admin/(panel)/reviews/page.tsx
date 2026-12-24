import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { moderateReviewAction, replyReviewAction } from "@/app/actions/admin-commerce";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pager, Pill } from "@/components/admin/ui";
import { Stars } from "@/components/storefront/stars";
export const metadata = { title: "Reviews" };
export const dynamic = "force-dynamic";
export default async function Reviews({ searchParams: sp }: { searchParams: Record<string, string | undefined> }) {
  await requirePermission("reviews.moderate"); const page = Math.max(1, Number(sp.page) || 1), per = 15;
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(sp.status ?? "") ? (sp.status as "PENDING") : undefined;
  const where: Prisma.ReviewWhereInput = { ...(status ? { status } : {}), ...(sp.reported ? { reported: true } : {}) };
  const [total, rows] = await Promise.all([prisma.review.count({ where }), prisma.review.findMany({ where, orderBy: [{ reported: "desc" }, { createdAt: "desc" }], skip: (page - 1) * per, take: per, include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } } })]);
  const btn = "btn-outline !min-h-[44px] !px-3";
  return (
    <div><PageHeader title="Reviews & ratings" sub="Approving or rejecting recalculates the product's rating." /><Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex flex-wrap items-center gap-2"><select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="min-h-[44px] rounded-xl border border-line px-2 text-sm"><option value="">All</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" name="reported" value="1" defaultChecked={!!sp.reported} className="h-5 w-5 accent-[#078F91]" />Reported only</label><button className="btn-primary">Filter</button></form>
      <ul className="space-y-3">{rows.map((r) => (
        <li key={r.id} className="card space-y-2 p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/product/${r.product.slug}`} className="font-semibold text-primary">{r.product.name}</Link>
          <span className="flex gap-2"><Pill tone={r.status === "APPROVED" ? "green" : r.status === "PENDING" ? "amber" : "red"}>{r.status.toLowerCase()}</Pill>{r.reported && <Pill tone="red">reported</Pill>}</span></div>
          <Stars value={r.rating} /><p>{r.title && <strong>{r.title}. </strong>}{r.body}</p><p className="text-xs text-ink/60">{r.user.name} · {r.createdAt.toLocaleDateString("en-GB")}</p>
          <form action={moderateReviewAction} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id} />
            {r.status !== "APPROVED" && <button name="intent" value="approve" className={btn}>Approve</button>}{r.status !== "REJECTED" && <button name="intent" value="reject" className={btn}>Reject</button>}<button name="intent" value="flag" className={btn}>{r.reported ? "Clear report" : "Flag as inappropriate"}</button>
            <ConfirmButton name="intent" value="delete" message="Delete this review permanently?" className="btn !min-h-[44px] bg-red-600 !px-3 text-white">Delete</ConfirmButton></form>
          <form action={replyReviewAction} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id} /><label className="sr-only" htmlFor={`rp-${r.id}`}>Reply</label><input id={`rp-${r.id}`} name="reply" defaultValue={r.reply ?? ""} maxLength={1000} placeholder="Public reply from the store" className="min-h-[44px] min-w-[200px] flex-1 rounded-xl border border-line px-3" /><button className={btn}>Save reply</button></form></li>))}
        {!rows.length && <li className="card p-6 text-sm">No reviews match.</li>}</ul>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={(n) => `/admin/reviews?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), ...(sp.reported ? { reported: "1" } : {}), page: String(n) })}`} /></div>
  );
}
