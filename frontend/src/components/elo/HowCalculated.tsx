"use client";

import { PANEL, BORDER, H2, META } from "@/components/layout";
import SectionDivider from "@/components/shared/SectionDivider";
import { FormulaVar, FormulaCard } from "@/components/elo/shared/FormulaBlocks";

/* ==================== How Calculated ==================== */
export function HowCalculated() {
  return (
    <>
      <SectionDivider variant="slash" />

      <div className={PANEL}>
        <div className="flex items-center gap-3 mb-1">
          <div className="h-[2px] w-5 bg-lav" />
          <h2 className={H2}>How ELO Is Calculated</h2>
        </div>
        <p className={`${META} text-[12px] mb-5`}>
          A career-based rating built race by race from 1994 to present — every finish counts.
        </p>

        <div
          style={{
            background: "var(--color-red-06)",
            border: "1px solid var(--color-red-25)",
            borderRadius: 10,
            padding: "16px 20px",
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          <p className="font-alumni-sans text-[20px] text-slate uppercase tracking-[2px] m-0 mb-2.5">
            Core Formula — applied after every race
          </p>
          <div className="font-alumni-sans text-[40px] text-egg flex items-center justify-center gap-2.5 flex-wrap">
            <FormulaVar color="var(--color-red)">ELO</FormulaVar>
            <span className="text-slate">+=</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <FormulaVar color="var(--color-lav)">K</FormulaVar>
              <span className="text-slate text-[30px]">×</span>
              <span className="text-slate">(</span>
              <FormulaVar color="var(--color-green)">S</FormulaVar>
              <span className="text-slate">−</span>
              <FormulaVar color="#3671c6">E</FormulaVar>
              <span className="text-slate">)</span>
            </span>
          </div>
          <p className="font-alumni-sans text-[18px] text-slate mt-2.5 mb-0 leading-[1.6]">
            This update runs for every driver in every race. Positive when you outperform
            expectations; negative when you underperform.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          <FormulaCard
            label="K — race weight"
            expr={
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexWrap: "wrap",
                }}
              >
                <FormulaVar color="var(--color-lav)">K</FormulaVar>
                <span className="text-slate">=</span>
                <span className="text-egg">|</span>
                <FormulaVar color="#ff8000">Pf</FormulaVar>
                <span className="text-slate">− 2</span>
                <FormulaVar color="var(--color-lav)">Py</FormulaVar>
                <span className="text-slate">+</span>
                <FormulaVar color="#6692ff">Pb</FormulaVar>
                <span className="text-egg">|</span>
              </span>
            }
            desc="How much a race is worth. Pf = points of the driver directly ahead of you in the standings at race time; Py = your own points; Pb = points of the driver behind you. A bigger gap between you and your neighbours means a higher-stakes race."
          />

          <FormulaCard
            label="S — score"
            expr={
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <FormulaVar color="var(--color-green)">S</FormulaVar>
                <span className="text-slate">=</span>
                <span className="text-egg">drivers beaten</span>
                <span className="text-slate">÷</span>
                <span className="text-egg">field size</span>
              </span>
            }
            desc="The fraction of the field you finished ahead of. Winning a 20-car race gives S = 0.95 (you beat 19 of 20 — everyone except yourself). Last place gives S ≈ 0. Always between 0 and 1."
          />

          <FormulaCard
            label="E — expected score"
            expr={
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexWrap: "wrap",
                }}
              >
                <FormulaVar color="#3671c6">E</FormulaVar>
                <span className="text-slate">=</span>
                <span className="text-slate">avg of</span>
                <span className="text-egg text-[18px]">1 ÷ (1 + 10^((Rj − Ri) / 400))</span>
              </span>
            }
            desc="For each rival j in the race, this computes the probability you beat them based on your respective ELO ratings Ri and Rj. E is the average across all rivals — your expected finishing share if the field matched your ratings perfectly."
          />
        </div>

        <div
          style={{
            marginTop: 16,
            background: "var(--color-steel-05)",
            border: "1px solid var(--color-steel-12)",
            borderRadius: 10,
            padding: "14px 18px",
          }}
        >
          <p className="font-alumni-sans text-[10px] text-slate uppercase tracking-[1.5px] m-0 mb-2">
            Reading the result
          </p>
          <p className="font-alumni-sans text-[18px] text-lav m-0 leading-[1.65]">
            If a driver beats more of the field than their rating predicted (
            <span className="text-green">S</span>
            {" > "}
            <span className="text-[#3671c6]">E</span>
            ), their ELO rises. If they finish below expectations, it falls. The magnitude is scaled
            by <span className="font-zen-dots text-[12px] text-lav">K</span> — a battle for the
            championship lead is worth far more than a mid-table scrap with nothing at stake. All
            drivers start at <span className="text-egg">1000</span> and their career rating
            accumulates from every race they&apos;ve ever entered.
          </p>
        </div>

        <div className={BORDER} />
      </div>
    </>
  );
}
