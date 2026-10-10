"use client";

/* ==================== Scenario Leaderboard Skeleton ==================== */
export function ScenarioLeaderboardSkeleton({ rowCount }: { rowCount: number }) {
  const n = Math.max(4, Math.min(rowCount || 12, 24));
  return (
    <div className="rounded-lg border border-f1-steel-12 bg-[#14181b]">
      <div className="flex items-center justify-center gap-2 border-b border-f1-steel-15 py-4">
        <i className="fa-solid fa-circle-notch fa-spin text-f1-lav text-lg" />
        <span className="font-alumni-sans text-[15px] text-[#c4c8d4]">Running scenario model…</span>
      </div>
      <div className="animate-pulse space-y-2.5 p-4">
        {Array.from({ length: n }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-4 w-10 shrink-0 rounded bg-f1-steel-15" />
            <div className="h-4 w-12 shrink-0 rounded bg-f1-steel-12" />
            <div className="h-4 flex-1 rounded bg-f1-steel-12" />
            <div className="h-4 w-20 shrink-0 rounded bg-f1-steel-12" />
          </div>
        ))}
      </div>
      <p className="font-alumni-sans text-[12px] text-[#64748b] text-center pb-3">
        Scoring weather, tyres, and safety-car bias on the full grid…
      </p>
    </div>
  );
}
