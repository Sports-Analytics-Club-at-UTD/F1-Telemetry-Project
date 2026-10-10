"use client";

import { DriverHeroCard } from "@/components/performance/shared/DriverHeroCard";
import { MOCK_PROFILE } from "@/data/performance/data";

/* ==================== Driver Cards ==================== */
export function DriverCards({
  d1,
  d2,
  d1Code,
  d2Code,
}: {
  d1: { code: string; photoId: string; name: string; team: string; color: string };
  d2: { code: string; photoId: string; name: string; team: string; color: string };
  d1Code: string;
  d2Code: string;
}) {
  const p1 = MOCK_PROFILE[d1Code];
  const p2 = MOCK_PROFILE[d2Code];

  return (
    <div className="grid grid-cols-2 gap-4">
      <DriverHeroCard d={d1} code={d1Code} p={p1} />
      <DriverHeroCard d={d2} code={d2Code} p={p2} />
    </div>
  );
}
