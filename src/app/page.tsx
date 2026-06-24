import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-nsmq-admin-bg">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-nsmq-gold">
          NSMQ Team Selection
        </p>
        <h1 className="mt-3 font-heading text-4xl font-bold text-nsmq-navy">
          Practice contests. Data-driven selection.
        </h1>
        <p className="mt-4 max-w-xl text-slate-600">
          Coaches run synchronized NSMQ-format sessions. Students compete from
          their phones. Analytics reveal who belongs on the team.
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Link
            href="/admin/login"
            className="rounded-xl bg-nsmq-navy px-8 py-3 font-medium text-white transition hover:bg-nsmq-navy/90"
          >
            Coach login
          </Link>
          <Link
            href="/contest"
            className="rounded-xl border border-nsmq-navy/20 bg-white px-8 py-3 font-medium text-nsmq-navy transition hover:bg-white/80"
          >
            Student entry
          </Link>
        </div>
      </div>
    </main>
  );
}