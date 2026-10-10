"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import SectionDivider from "@/components/shared/SectionDivider";
import { PAGE, INNER } from "@/components/layout";
import { Intro } from "@/components/constructors/Intro";
import { Teams } from "@/components/constructors/Teams";
import { Technical } from "@/components/constructors/Technical";
import { Developments } from "@/components/constructors/Developments";

/* ==================== Constructors Page ==================== */
export default function ConstructorsPage() {
  return (
    <div className={PAGE}>
      <DRSSweep delay={80} />
      <Intro />
      <div className={INNER}>
        <Teams />
        <SectionDivider variant="slash" />
        <div className="grid grid-cols-2 gap-4">
          <Technical />
          <Developments />
        </div>
      </div>
    </div>
  );
}
