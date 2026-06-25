import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: "light" | "dark";
};

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  variant = "light",
}: AuthShellProps) {
  const isDark = variant === "dark";

  return (
    <main
      className={`flex min-h-screen flex-col ${
        isDark ? "bg-nsmq-contest-bg text-white" : "bg-nsmq-admin-bg"
      }`}
    >
      <header
        className={`border-b px-6 py-4 ${
          isDark ? "border-white/10" : "border-slate-200 bg-white"
        }`}
      >
        <Link
          href="/"
          className={`font-heading text-sm font-semibold ${
            isDark ? "text-nsmq-gold hover:text-nsmq-gold/90" : "text-nsmq-navy hover:text-nsmq-navy/80"
          }`}
        >
          NSMQ Team Selection
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div
            className={`rounded-2xl border p-8 shadow-sm ${
              isDark
                ? "border-white/10 bg-white/5"
                : "border-slate-200 bg-white"
            }`}
          >
            <h1
              className={`font-heading text-2xl font-bold ${
                isDark ? "text-white" : "text-nsmq-navy"
              }`}
            >
              {title}
            </h1>
            <p
              className={`mt-2 text-sm ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}
            >
              {subtitle}
            </p>
            <div className="mt-8">{children}</div>
          </div>
          {footer && (
            <p
              className={`mt-6 text-center text-sm ${
                isDark ? "text-slate-500" : "text-slate-600"
              }`}
            >
              {footer}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}