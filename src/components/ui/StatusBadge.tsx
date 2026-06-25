import { CONTEST_STATUS_LABELS } from "@/lib/constants";
import type { ContestStatus } from "@/types/database";

const STATUS_STYLES: Record<ContestStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  published: "bg-sky-100 text-sky-800",
  active: "bg-emerald-100 text-emerald-800",
  ended: "bg-slate-200 text-slate-600",
};

export function StatusBadge({ status }: { status: ContestStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {CONTEST_STATUS_LABELS[status]}
    </span>
  );
}