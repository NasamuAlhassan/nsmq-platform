"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type StudentRow = {
  id: string;
  name: string;
  username: string;
  created_at: string;
};

export function StudentsClient() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    username: string;
    password: string;
  } | null>(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/admin/students");
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Unable to load students.");
      return;
    }

    setStudents(data.students ?? []);
    setError(null);
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setCreatedCredentials(null);
    setCreating(true);

    const response = await fetch("/api/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, username, password }),
    });

    const data = await response.json();
    setCreating(false);

    if (!response.ok) {
      setError(data.error ?? "Unable to create student.");
      return;
    }

    setCreatedCredentials({ username, password });
    setName("");
    setUsername("");
    setPassword("");
    await loadStudents();
  }

  async function handleDelete(studentId: string, studentName: string) {
    if (!confirm(`Remove login for ${studentName}?`)) {
      return;
    }

    const response = await fetch(`/api/admin/students/${studentId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Unable to delete student.");
      return;
    }

    await loadStudents();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-nsmq-navy">Students</h1>
        <p className="mt-2 text-sm text-slate-600">
          Create usernames and passwords for students. They sign in at{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/contest</code>{" "}
          with those credentials, then enter the session code for a published contest.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
            New student login
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="student-name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="student-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none ring-nsmq-gold focus:ring-2"
                placeholder="Kwame Mensah"
              />
            </div>

            <div>
              <label
                htmlFor="student-username"
                className="block text-sm font-medium text-slate-700"
              >
                Username
              </label>
              <input
                id="student-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none ring-nsmq-gold focus:ring-2"
                placeholder="kwame.mensah"
                autoComplete="off"
              />
            </div>

            <div>
              <label
                htmlFor="student-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="student-password"
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono outline-none ring-nsmq-gold focus:ring-2"
                placeholder="Share this with the student"
                autoComplete="new-password"
              />
            </div>
          </div>

          {createdCredentials && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <p className="font-medium">Login created — share with the student:</p>
              <p className="mt-1 font-mono">
                Username: {createdCredentials.username}
                <br />
                Password: {createdCredentials.password}
              </p>
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-nsmq-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="mt-5 w-full rounded-lg bg-nsmq-navy px-4 py-3 font-medium text-white transition hover:bg-nsmq-navy/90 disabled:opacity-60"
          >
            {creating ? "Creating…" : "Create student login"}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
            Student accounts
          </h2>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          ) : students.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No student logins yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {students.map((student) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0"
                >
                  <div>
                    <p className="font-medium text-nsmq-navy">{student.name}</p>
                    <p className="font-mono text-sm text-slate-500">@{student.username}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(student.id, student.name)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}