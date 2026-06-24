import { LiveMonitorClient } from "@/components/admin/LiveMonitorClient";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

export default async function LiveMonitorPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("*")
    .eq("id", id)
    .single();

  if (!contest) {
    notFound();
  }

  if (contest.status === "draft") {
    notFound();
  }

  return <LiveMonitorClient contestId={id} initialContest={contest} />;
}