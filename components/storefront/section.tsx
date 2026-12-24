import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Section({
  title,
  sub,
  href,
  linkLabel = "View All",
  children,
  tint,
}: {
  title: string;
  sub?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  tint?: boolean;
}) {
  return (
    <section className={tint ? "bg-surface/80 py-10" : "py-9"}>
      <div className="container">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">{title}</h2>
            {sub && <p className="mt-1 text-sm text-ink/65">{sub}</p>}
          </div>
          {href && (
            <Link
              href={href}
              className="group flex min-h-[40px] items-center gap-1 whitespace-nowrap text-sm font-semibold text-secondary hover:text-primary"
            >
              {linkLabel}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
