import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { SocialButtons } from "@/components/auth/social-buttons";
import { registerAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth/redirect";
export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeNext(searchParams.next);
  if (await getCurrentUser()) redirect(next ?? "/account");
  return (
    <AuthShell title="Create your account" subtitle="Order, track and manage everything in one place."
      footer={<>Already registered? <Link href="/login" className="font-semibold text-secondary">Log in</Link></>}>
      <AuthForm action={registerAction} submitLabel="Create account" hidden={next ? { next } : {}}
        fields={[
          { name: "name", label: "Full name", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", optional: true },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password", hint: "10+ characters with upper, lower case and a number." },
          { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
        ]} />
      <SocialButtons next={next} />
    </AuthShell>
  );
}
