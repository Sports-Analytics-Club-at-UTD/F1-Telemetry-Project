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
  return (
    <div className="grid grid-cols-2 gap-3">
      <DriverHeroCard key={d1Code} d={d1} code={d1Code} p={MOCK_PROFILE[d1Code]} index={0} />
      <DriverHeroCard key={d2Code} d={d2} code={d2Code} p={MOCK_PROFILE[d2Code]} index={1} />
    </div>
  );
}
