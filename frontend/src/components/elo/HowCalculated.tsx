"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { FormulaCard, FormulaVar } from "@/components/elo/shared/FormulaBlocks";

const OP = "font-plex-mono text-mute";

/* ==================== How Calculated ==================== */
export function HowCalculated() {
  return (
    <div className="flex flex-col gap-3">
      {/* ==================== Core Formula ==================== */}
      <div className="relative overflow-hidden rounded-[10px] border border-line bg-carbon-2 px-8 py-10 animate-fade-up motion-reduce:animate-none">
        <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
        <p className={`${MONO_LABEL} mb-5`}>Applied to every driver after every race</p>
        <div className="flex flex-wrap items-baseline gap-4 font-chakra-petch text-[64px] leading-none">
          <FormulaVar color="var(--color-red)">ELO</FormulaVar>
          <span className={`${OP} text-[40px]`}>+=</span>
          <FormulaVar>K</FormulaVar>
          <span className={`${OP} text-[40px]`}>×</span>
          <span className={`${OP} text-[48px]`}>(</span>
          <FormulaVar color="#22c55e">S</FormulaVar>
          <span className={`${OP} text-[40px]`}>−</span>
          <FormulaVar color="#4a90e2">E</FormulaVar>
          <span className={`${OP} text-[48px]`}>)</span>
        </div>
        <p className={`${PANEL_COPY} mt-6 max-w-[720px]`}>
          A career rating built race by race since 1994. Beat more of the field than your rating predicts and it rises;
          finish below expectation and it falls.
        </p>
      </div>

      {/* ==================== Terms ==================== */}
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
        <FormulaCard
          label="K · race weight"
          expr={
            <>
              <FormulaVar>K</FormulaVar>
              <span className={OP}>=</span>
              <span className={OP}>|</span>
              <FormulaVar color="#ff8000">Pf</FormulaVar>
              <span className={OP}>− 2</span>
              <FormulaVar>Py</FormulaVar>
              <span className={OP}>+</span>
              <FormulaVar color="#6692ff">Pb</FormulaVar>
              <span className={OP}>|</span>
            </>
          }
          desc="How much a race is worth. Pf is the points of the driver directly ahead of you in the standings at race time, Py your own points, Pb the driver behind. Bigger gaps to your neighbours mean a higher-stakes race."
        />
        <FormulaCard
          label="S · score"
          expr={
            <>
              <FormulaVar color="#22c55e">S</FormulaVar>
              <span className={OP}>=</span>
              <span className="text-[18px]">drivers beaten</span>
              <span className={OP}>÷</span>
              <span className="text-[18px]">field size</span>
            </>
          }
          desc="The share of the field you finished ahead of. Winning a 20-car race gives 0.95 (19 of 20 beaten); last place gives roughly 0. Always between 0 and 1."
        />
        <FormulaCard
          label="E · expected score"
          expr={
            <>
              <FormulaVar color="#4a90e2">E</FormulaVar>
              <span className={OP}>=</span>
              <span className="text-[16px]">avg 1 ÷ (1 + 10^((Rj − Ri) / 400))</span>
            </>
          }
          desc="For each rival j, the probability you beat them given your ratings Ri and Rj. E averages that over the field: the finishing share your rating predicts."
        />
      </div>

      {/* ==================== Reading ==================== */}
      <div className="rounded-[10px] border border-line bg-carbon-2 p-6">
        <p className={`${MONO_LABEL} mb-3`}>Reading the result</p>
        <p className={PANEL_COPY}>
          When <span className="text-[#22c55e]">S</span> beats <span className="text-[#4a90e2]">E</span> the rating
          climbs, scaled by <span className="text-paper">K</span>: a fight for the championship lead moves it far more
          than a mid-table scrap with nothing at stake. Every driver starts at <span className="text-paper">1000</span>{" "}
          and carries their rating across every race they have entered.
        </p>
      </div>
    </div>
  );
}
