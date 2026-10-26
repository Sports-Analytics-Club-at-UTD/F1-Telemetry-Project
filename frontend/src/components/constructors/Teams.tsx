"use client";

import { MOCK_CONSTRUCTORS } from "@/data/constructors/standings";
import { TeamCard } from "@/components/constructors/shared/TeamCard";

/* ==================== Teams ==================== */
export function Teams() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MOCK_CONSTRUCTORS.map((c, i) => (
        <TeamCard
          key={c.rank}
          name={c.name}
          rank={c.rank}
          points={c.points}
          wins={c.wins}
          eloRating={c.eloRating}
          index={i}
        />
      ))}
    </div>
  );
}
