import { readFileSync } from "fs";

const env = readFileSync(".env.local", "utf8");
for (const line of env.split("\n")) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] || "pnalhassan@gmail.com";

const res = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=100`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
const data = await res.json();

if (!res.ok) {
  console.error("API error:", data);
  process.exit(1);
}

const users = data.users ?? [];
console.log(`Auth users in project: ${users.length}`);
for (const u of users) {
  console.log(`  ${u.email} | confirmed: ${!!u.email_confirmed_at}`);
}

const target = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
console.log(`\nLooking for: ${email}`);
console.log(`Found in auth.users: ${target ? "YES" : "NO"}`);
if (target) {
  console.log(`  confirmed: ${!!target.email_confirmed_at}`);
  console.log(`  last sign in: ${target.last_sign_in_at ?? "never"}`);
}