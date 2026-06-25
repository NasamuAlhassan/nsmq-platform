import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";
import { Suspense } from "react";

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading analytics…</p>}>
      <AnalyticsDashboard />
    </Suspense>
  );
}