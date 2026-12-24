import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { deleteAddress, saveAddress, setDefaultAddress } from "@/app/actions/store";
export const metadata = { title: "Addresses" };
export const dynamic = "force-dynamic";
export default async function Addresses() {
  const u = await requireUser("/account/addresses");
  const list = await prisma.address.findMany({ where: { userId: u.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return (
    <div className="space-y-5"><h1 className="text-2xl">Addresses</h1>
      <ul className="grid gap-3 sm:grid-cols-2">{list.map((a) => (
        <li key={a.id} className="card p-4 text-sm"><p className="font-semibold text-primary">{a.firstName} {a.lastName} {a.isDefault && <span className="ml-1 rounded bg-accent/15 px-1.5 text-xs text-accent">Default</span>}</p>
          <p>{a.line1}, {a.city}, {a.province} {a.postalCode}</p><p className="text-ink/60">{a.phone}</p>
          <div className="mt-2 flex gap-2">{!a.isDefault && <form action={setDefaultAddress.bind(null, a.id)}><button className="min-h-[44px] text-secondary">Make default</button></form>}
            <form action={deleteAddress.bind(null, a.id)}><button className="min-h-[44px] text-red-600">Delete</button></form></div></li>))}</ul>
      <div className="card max-w-xl p-5"><h2 className="mb-3 text-lg">Add address</h2>
        <AuthForm action={saveAddress} submitLabel="Save address" fields={[{ name: "label", label: "Label", optional: true }, { name: "firstName", label: "First name", autoComplete: "given-name" }, { name: "lastName", label: "Last name", autoComplete: "family-name" }, { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" }, { name: "line1", label: "Address", autoComplete: "street-address" }, { name: "city", label: "City" }, { name: "province", label: "Province" }, { name: "postalCode", label: "Postal code", optional: true }]} /></div></div>
  );
}
