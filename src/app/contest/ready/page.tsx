import { ReadyScreen } from "@/components/contest/ReadyScreen";
import { createServiceClient } from "@/lib/supabase/server";
import { getStudentSession } from "@/lib/student-session";
import { redirect } from "next/navigation";

export default async function ContestReadyPage() {
  const session = await getStudentSession();
  if (!session) {
    redirect("/contest");
  }

  const supabase = createServiceClient();

  const { data: rosterRows } = await supabase
    .from("contest_students")
    .select("users(name)")
    .eq("contest_id", session.contestId)
    .order("joined_at", { ascending: true });

  const roster =
    rosterRows
      ?.map((row) => {
        const user = row.users as { name: string } | { name: string }[] | null;
        if (Array.isArray(user)) return user[0]?.name;
        return user?.name;
      })
      .filter((name): name is string => Boolean(name))
      .map((name) => name.split(" ")[0]) ?? [];

  return (
    <ReadyScreen
      studentName={session.studentName}
      contestId={session.contestId}
      initialRoster={roster}
    />
  );
}