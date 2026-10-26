"use client";

import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { MOCK_CONSTRUCTORS } from "@/data/constructors/standings";

export type ConstructorsView = "standings" | "technical" | "developments";

const TABS: { id: ConstructorsView; label: string; watermark: string }[] = [
  { id: "standings", label: "Standings", watermark: "Teams" },
  { id: "technical", label: "Technical", watermark: "Technical" },
  { id: "developments", label: "Developments", watermark: "Upgrades" },
];

/* ==================== Intro ==================== */
export function Intro({ view, onViewChange }: { view: ConstructorsView; onViewChange: (v: ConstructorsView) => void }) {
  const [leader, second] = MOCK_CONSTRUCTORS;
  const total = MOCK_CONSTRUCTORS.reduce((n, c) => n + c.points, 0);

  return (
    <PageHero title="Constructors" tabs={TABS} active={view} onChange={onViewChange}>
      <StatStrip
        cells={[
          { label: "Leader", value: `${leader.name} · ${leader.points} PTS` },
          { label: "Gap to P2", value: `${leader.points - second.points} PTS · ${second.name}` },
          { label: "Teams", value: `${MOCK_CONSTRUCTORS.length}` },
          { label: "Standings", value: `After Monaco GP · Round 7 · ${total} PTS scored` },
        ]}
      />
    </PageHero>
  );
}
