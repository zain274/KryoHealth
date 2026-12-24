import { requireUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { changePassword, updateProfile } from "@/app/actions/store";
export const metadata = { title: "Account details" };
export default async function Details() {
  const u = await requireUser("/account/details");
  return (
    <div className="grid max-w-xl gap-5"><h1 className="text-2xl">Account Details</h1>
      <div className="card p-5"><h2 className="mb-3 text-lg">Profile</h2><p className="mb-3 text-xs text-ink/60">Email: {u.email}</p>
        <AuthForm action={updateProfile} submitLabel="Save changes" defaults={{ name: u.name, phone: u.phone ?? "" }} fields={[{ name: "name", label: "Full name", autoComplete: "name" }, { name: "phone", label: "Phone", type: "tel", optional: true }]} /></div>
      <div className="card p-5"><h2 className="mb-3 text-lg">Change password</h2>
        <AuthForm action={changePassword} submitLabel="Change password" fields={[{ name: "current", label: "Current password", type: "password", autoComplete: "current-password" }, { name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: "10+ characters with upper, lower case and a number." }, { name: "confirmPassword", label: "Confirm new password", type: "password", autoComplete: "new-password" }]} /></div></div>
  );
}
