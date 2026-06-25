"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { FormEvent, useCallback, useEffect, useState } from "react";

type StudentRow = {
  id: string;
  name: string;
  username: string;
  created_at: string;
};

function generatePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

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
      setError(data.error ?? "Could not load students.");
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
      setError(data.error ?? "Could not create student login.");
      return;
    }

    setCreatedCredentials({ username, password });
    setName("");
    setUsername("");
    setPassword("");
    await loadStudents();
  }

  async function handleDelete(studentId: string, studentName: string) {
    if (!confirm(`Remove ${studentName}'s login? They will not be able to sign in.`)) {
      return;
    }

    const response = await fetch(`/api/admin/students/${studentId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Could not remove student.");
      return;
    }

    await loadStudents();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-nsmq-navy sm:text-3xl">
          Students
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Create logins for your team. Students use these at student entry along
          with the session code you publish.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreate} className="card p-6">
          <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
            New login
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
                className="input-field mt-1"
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
                className="input-field mt-1"
                autoComplete="off"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="student-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  className="text-xs font-medium text-nsmq-navy hover:underline"
                >
                  Generate
                </button>
              </div>
              <input
                id="student-password"
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1 font-mono"
                autoComplete="new-password"
              />
              <p className="mt-1 text-xs text-slate-500">
                Share this with the student. Minimum 6 characters.
              </p>
            </div>
          </div>

          {createdCredentials && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <p className="font-medium">Login ready — give these to the student:</p>
              <p className="mt-2 font-mono text-xs leading-relaxed">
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
            className="btn-primary mt-5 w-full"
          >
            {creating ? "Creating…" : "Create login"}
          </button>
        </form>

        <div className="card p-6">
          <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
            Registered students
          </h2>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading…</p>
          ) : students.length === 0 ? (
            <EmptyState
              title="No students yet"
              description="Create a login above before publishing a contest."
            />
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {students.map((student) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0"
                >
                  <div>
                    <p className="font-medium text-nsmq-navy">{student.name}</p>
                    <p className="font-mono text-sm text-slate-500">{student.username}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(student.id, student.name)}
                    className="text-sm text-nsmq-error hover:underline"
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