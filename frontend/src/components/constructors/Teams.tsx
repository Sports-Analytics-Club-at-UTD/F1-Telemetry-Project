"use client";

import { H2 } from "@/components/layout";
import SectionDivider from "@/components/shared/SectionDivider";
import { MOCK_CONSTRUCTORS } from "@/data/constructors/standings";
import { TeamCard } from "@/components/constructors/shared/TeamCard";

/* ==================== Teams ==================== */
export function Teams() {
  const constructors = MOCK_CONSTRUCTORS;

  return (
    <>
      <SectionDivider variant="sector" label="Constructor Standings" />
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className="h-[2px] w-5 bg-f1-red" />
          <h2 className={H2}>Teams</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {constructors.map((c) => (
            <TeamCard
              key={c.rank}
              name={c.name}
              rank={c.rank}
              points={c.points}
              wins={c.wins}
              eloRating={c.eloRating}
            />
          ))}
        </div>
      </div>
    </>
  );
}
