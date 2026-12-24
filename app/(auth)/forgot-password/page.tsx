import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { forgotPasswordAction } from "@/app/actions/auth";
export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <AuthShell title="Forgot password" subtitle="Enter your email and we'll send a reset link. Staff accounts use the same form."
      footer={<Link href="/login" className="font-semibold text-secondary">Back to log in</Link>}>
      <AuthForm action={forgotPasswordAction} submitLabel="Send reset link"
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]} />
    </AuthShell>
  );
}
