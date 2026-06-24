import { readFileSync } from "fs";
import { randomBytes } from "crypto";

const env = readFileSync(".env.local", "utf8");
for (const line of env.split("\n")) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] || "pnalhassan@gmail.com";
const password = process.argv[3] || `Nsmq-${randomBytes(4).toString("hex")}!`;

const res = await fetch(`${url}/auth/v1/admin/users`, {
  method: "POST",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "admin", name: "Prince" },
  }),
});

const data = await res.json();

if (!res.ok) {
  console.error("Failed:", data.msg || data.message || data);
  process.exit(1);
}

console.log("Admin user created successfully.");
console.log("Email:", email);
console.log("Password:", password);
console.log("\nSign in at http://localhost:3000/admin/login");
console.log("Change this password in Supabase Dashboard → Authentication → Users when ready.");