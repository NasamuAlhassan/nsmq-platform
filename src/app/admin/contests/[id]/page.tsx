import { ContestBuilderClient } from "@/components/contests/ContestBuilderClient";
import { createClient } from "@/lib/supabase/server";
import type { Question } from "@/types/database";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

type RawAssignment = {
  id: string;
  contest_id: string;
  question_id: string;
  round_order: number;
  questions: Question | Question[] | null;
};

function normalizeAssignments(rows: RawAssignment[] | null) {
  return (rows ?? [])
    .map((row) => {
      const question = Array.isArray(row.questions)
        ? row.questions[0]
        : row.questions;
      if (!question) return null;
      return { ...row, questions: question };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);
}

export default async function ContestBuilderPage({ params }: PageProps) {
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

  const { data: assignments } = await supabase
    .from("contest_questions")
    .select("id, contest_id, question_id, round_order, questions(*)")
    .eq("contest_id", id)
    .order("round_order", { ascending: true });

  return (
    <ContestBuilderClient
      contest={contest}
      initialAssignments={normalizeAssignments(
        assignments as RawAssignment[] | null
      )}
    />
  );
}