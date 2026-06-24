import { PotdMarkingClient } from "@/components/analytics/PotdMarkingClient";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

export default async function PotdMarkingPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("id, title, status")
    .eq("id", id)
    .single();

  if (!contest || contest.status === "draft") {
    notFound();
  }

  return (
    <PotdMarkingClient contestId={id} contestTitle={contest.title} />
  );
}