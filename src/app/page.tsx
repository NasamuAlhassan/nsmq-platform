import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-nsmq-admin-bg">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <p className="font-heading text-base font-semibold text-nsmq-navy">
            NSMQ Team Selection
          </p>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin/login" className="text-slate-600 hover:text-nsmq-navy">
              Coach sign in
            </Link>
            <Link
              href="/contest"
              className="font-medium text-nsmq-navy hover:underline"
            >
              Student entry
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <h1 className="font-heading text-4xl font-bold leading-tight text-nsmq-navy sm:text-5xl">
            Run practice contests. Pick your team with evidence.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            Coaches build NSMQ-format sessions, publish a code, and monitor the
            room live. Students answer from their phones. Scores and analytics
            show who is ready for selection.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <section className="card p-6">
            <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
              For coaches
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Manage students, import questions, run five-round contests, mark
              Problem of the Day, and export reports.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/admin/signup" className="btn-primary">
                Create account
              </Link>
              <Link href="/admin/login" className="btn-outline">
                Sign in
              </Link>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
              For students
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Your coach will give you a username, password, and session code.
              Sign in when the contest is published.
            </p>
            <Link href="/contest" className="btn-gold mt-6">
              Go to student entry
            </Link>
          </section>
        </div>

        <ul className="mt-14 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
          <li className="card px-4 py-3">
            <span className="font-medium text-nsmq-navy">5 rounds</span>
            <span className="mt-1 block">Fundamentals through Riddles</span>
          </li>
          <li className="card px-4 py-3">
            <span className="font-medium text-nsmq-navy">Live monitor</span>
            <span className="mt-1 block">Start and end from the coach desk</span>
          </li>
          <li className="card px-4 py-3">
            <span className="font-medium text-nsmq-navy">Exports</span>
            <span className="mt-1 block">CSV and PDF for coordinators</span>
          </li>
        </ul>
      </div>
    </main>
  );
}