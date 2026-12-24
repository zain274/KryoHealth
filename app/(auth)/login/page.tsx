import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { SocialButtons } from "@/components/auth/social-buttons";
import { loginAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth/redirect";
export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string; reset?: string; oauthError?: string } }) {
  const next = safeNext(searchParams.next);
  if (await getCurrentUser()) redirect(next ?? "/account");
  return (
    <AuthShell title="Welcome back" subtitle={searchParams.reset ? "Password updated. Please log in." : "Log in to your KryoHealth account."}
      footer={<>New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-secondary">Create an account</Link></>}>
      {searchParams.oauthError && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {searchParams.oauthError}
        </p>
      )}
      <AuthForm action={loginAction} submitLabel="Log in" hidden={next ? { next } : {}}
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]} />
      <SocialButtons next={next} />
      <p className="mt-4 text-center text-sm"><Link href="/forgot-password" className="text-secondary">Forgot your password?</Link></p>
    </AuthShell>
  );
}
