import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { adminLoginAction } from "@/app/actions/auth";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { safeNext } from "@/lib/auth/redirect";
export const metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default async function AdminLogin({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeNext(searchParams.next);
  if (isAdmin(await getCurrentUser())) redirect(next?.startsWith("/admin") ? next : "/admin");
  return (
    <AuthShell admin title="Admin sign in" subtitle="KryoHealth staff only."
      footer={<Link href="/forgot-password" className="underline">Forgot password?</Link>}>
      <AuthForm action={adminLoginAction} submitLabel="Sign in" hidden={next ? { next } : {}}
        fields={[{ name: "email", label: "Work email", type: "email", autoComplete: "username" }, { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]} />
    </AuthShell>
  );
}
