import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { resetPasswordAction } from "@/app/actions/auth";
export const metadata = { title: "Reset password" };

export default function ResetPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token ?? "";
  return (
    <AuthShell title="Set a new password" footer={<Link href="/login" className="font-semibold text-secondary">Back to log in</Link>}>
      {token.length < 32 ? (
        <p role="alert" className="text-sm text-red-700">This reset link is invalid. <Link href="/forgot-password" className="font-semibold underline">Request a new one</Link>.</p>
      ) : (
        <AuthForm action={resetPasswordAction} submitLabel="Update password" hidden={{ token }}
          fields={[
            { name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: "10+ characters with upper, lower case and a number." },
            { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
          ]} />
      )}
    </AuthShell>
  );
}
