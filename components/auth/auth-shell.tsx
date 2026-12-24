import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthShell({ title, subtitle, children, footer, admin }: {
  title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; admin?: boolean;
}) {
  return (
    <main className={cn("grid min-h-screen place-items-center p-4", admin ? "bg-primary" : "bg-surface")}>
      <div className="w-full max-w-md">
        <Link href={admin ? "/admin/login" : "/"} className="mb-5 block">
          <Image src="/logo/kryohealth-logo.png" alt="KryoHealth Medical Store" width={140} height={140} priority
            className={cn("mx-auto h-auto", admin && "rounded-2xl bg-white p-2")} />
        </Link>
        <div className="card p-6 sm:p-8">
          {admin && <span className="mb-3 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Staff access</span>}
          <h1 className="text-2xl">{title}</h1>
          {subtitle && <p className="mb-6 mt-1 text-sm text-ink/70">{subtitle}</p>}
          {children}
        </div>
        {footer && <div className={cn("mt-4 text-center text-sm", admin ? "text-white/80" : "text-ink/70")}>{footer}</div>}
      </div>
    </main>
  );
}
