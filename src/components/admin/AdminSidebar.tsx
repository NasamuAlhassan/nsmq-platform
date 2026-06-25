"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/questions", label: "Question bank" },
  { href: "/admin/contests", label: "Contests" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/export", label: "Export" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-nsmq-navy text-white lg:w-64">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/admin" className="block">
          <p className="font-heading text-base font-semibold">Coach console</p>
          <p className="mt-0.5 text-xs text-slate-400">NSMQ team selection</p>
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {navItems.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-white/10 text-nsmq-gold"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <Link
          href="/"
          className="text-xs text-slate-400 hover:text-slate-200"
        >
          ← Back to home
        </Link>
      </div>
    </aside>
  );
}