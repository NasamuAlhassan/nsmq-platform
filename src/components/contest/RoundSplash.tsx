"use client";

import { ROUND_LABELS } from "@/lib/constants";
import type { RoundType } from "@/types/database";

export function RoundSplash({ round }: { round: RoundType }) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-6 pb-safe">
      <p className="text-sm text-nsmq-gold">Next round</p>
      <h1 className="mt-3 text-center font-heading text-3xl font-bold sm:text-4xl">
        {ROUND_LABELS[round]}
      </h1>
      <p className="mt-4 text-center text-sm text-slate-400">
        Get ready — your first question is loading.
      </p>
    </main>
  );
}