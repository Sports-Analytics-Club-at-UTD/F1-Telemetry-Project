"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { LeaderboardFinishRow } from "@/lib/whatIfHistorical";
import {
  LB_POS_DOWN,
  LB_POS_UP,
  LB_SCENARIO_SLOT,
  LB_SCENARIO_TIME_DASH,
} from "@/data/simulation/constants";
import {
  fmtLbCell,
  leaderboardFinishSeconds,
  pointsForClassifiedPosition,
  scenarioTimeIncreasedVsActual,
  SCENARIO_ROW_FLIP_MS,
} from "./helpers";

/* ==================== Classified Leaderboard Table ==================== */
export function ClassifiedLeaderboardTable({
  rows,
  variant,
  actualPositionByCode,
  flipRowAnimation,
  actualLeaderboardForTimeCompare,
}: {
  rows: LeaderboardFinishRow[];
  variant: "actual" | "scenario";
actualPositionByCode?: Record<string, number>;
flipRowAnimation?: boolean;
actualLeaderboardForTimeCompare?: LeaderboardFinishRow[];
}) {
  const rowRefs = useRef<Map<string, HTMLTableRowElement | null>>(new Map());
  const prevTopByCodeRef = useRef<Map<string, number>>(new Map());
  const flipCleanupRef = useRef<number | null>(null);
  const orderSig = useMemo(() => rows.map((r) => r.code).join("|"), [rows]);
  const actualByCode = useMemo(() => {
    if (!actualLeaderboardForTimeCompare?.length) return null;
    return new Map(actualLeaderboardForTimeCompare.map((r) => [r.code, r] as const));
  }, [actualLeaderboardForTimeCompare]);

  useLayoutEffect(() => {
    if (!flipRowAnimation || variant !== "scenario" || !rows.length) return;

    if (flipCleanupRef.current != null) {
      window.clearTimeout(flipCleanupRef.current);
      flipCleanupRef.current = null;
    }

    rows.forEach((row) => {
      const el = rowRefs.current.get(row.code);
      if (!el) return;
      el.style.transition = "";
      el.style.transform = "";
    });

    const prevTop = prevTopByCodeRef.current;
    const nextTop = new Map<string, number>();
    const moving: Array<{ el: HTMLTableRowElement; dy: number }> = [];

    rows.forEach((row) => {
      const el = rowRefs.current.get(row.code);
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      nextTop.set(row.code, top);
      const before = prevTop.get(row.code);
      if (before == null) return;
      const dy = before - top;
      if (Math.abs(dy) < 0.5) return;
      moving.push({ el, dy });
    });

    if (moving.length) {
      moving.forEach(({ el, dy }) => {
        el.style.transition = "none";
        el.style.transform = `translateY(${dy}px)`;
      });
      void document.body.offsetHeight;
      moving.forEach(({ el }) => {
        el.style.transition = `transform ${SCENARIO_ROW_FLIP_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
        el.style.transform = "translateY(0)";
      });
      flipCleanupRef.current = window.setTimeout(() => {
        rowRefs.current.forEach((el) => {
          if (!el) return;
          el.style.transition = "";
          el.style.transform = "";
        });
        flipCleanupRef.current = null;
      }, SCENARIO_ROW_FLIP_MS + 60);
    }

    prevTopByCodeRef.current = nextTop;
  }, [orderSig, flipRowAnimation, variant, rows.length]);

  useEffect(() => {
    return () => {
      if (flipCleanupRef.current != null) {
        window.clearTimeout(flipCleanupRef.current);
        flipCleanupRef.current = null;
      }
    };
  }, []);

  return (
    <div className="rounded-lg border border-f1-steel-12 overflow-visible">
      <table className="w-full min-w-[38rem] text-left border-collapse font-alumni-sans text-[15px] text-[#e5e7eb]">
        <thead className="border-b border-f1-steel-20 bg-[#14181b]">
          <tr className="text-[12px] uppercase tracking-[0.08em] text-f1-lav">
            <th className="py-3 px-3 font-semibold">POS.</th>
            <th className="py-3 pl-4 pr-3 font-semibold">NO.</th>
            <th className="py-3 pl-5 pr-3 font-semibold">DRIVER</th>
            <th className="py-3 pl-7 pr-3 font-semibold">TEAM</th>
            <th className="py-3 pl-3 pr-8 text-right font-semibold">LAPS</th>
            <th className="py-3 pl-12 pr-3 font-semibold">TIME</th>
            <th className="py-3 px-3 text-right font-semibold">
              {variant === "scenario" ? "P(new pos.)" : "PTS"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rawC = row.color?.trim();
            const codeColor =
              rawC && rawC.length > 0 ? (rawC.startsWith("#") ? rawC : `#${rawC}`) : "#e5e7eb";
            const actualPos = actualPositionByCode?.[row.code];
            const actRowForClock = actualByCode?.get(row.code);
            const actClockSec =
              actRowForClock != null ? leaderboardFinishSeconds(actRowForClock) : null;
            const scenClockSec = leaderboardFinishSeconds(row);
            const scenHasClock = scenClockSec != null;
            const actualBand1020 = actualPos != null && actualPos >= 10 && actualPos <= 20;
            const actualNoRaceClock = actClockSec == null;
const scenarioDashOnlyP1020 =
              variant === "scenario" && actualBand1020 && actualNoRaceClock && !scenHasClock;
            const scenarioDelta =
              variant === "scenario" && actualPos != null && actualPos !== row.pos
                ? row.pos < actualPos
                  ? "up"
                  : "down"
                : "same";
            let posStyle: CSSProperties = { color: "var(--color-f1-lav)" };
            let posSuffix: ReactNode = null;
            let timeStyle: CSSProperties =
              variant === "scenario" ? { color: LB_SCENARIO_SLOT } : { color: "#cbd5e1" };
            let timeSuffix: ReactNode = null;
            if (scenarioDelta === "up") {
              posStyle = { color: LB_POS_UP };
              posSuffix = <span className="ml-1 inline-block translate-y-px">▲</span>;
            } else if (scenarioDelta === "down") {
              posStyle = { color: LB_POS_DOWN };
              posSuffix = <span className="ml-1 inline-block translate-y-px">▼</span>;
            }
            const timeIncreased =
              variant === "scenario" &&
              actualByCode != null &&
              !scenarioDashOnlyP1020 &&
              scenarioTimeIncreasedVsActual(row, actualByCode);
            if (scenarioDashOnlyP1020) {
              timeStyle = { color: LB_SCENARIO_TIME_DASH };
              timeSuffix = null;
            } else if (timeIncreased) {
              timeStyle = { color: LB_POS_DOWN };
              timeSuffix = (
                <span
                  className="ml-1 inline-block translate-y-px"
                  style={{ color: LB_POS_DOWN }}
                  aria-hidden
                >
                  ▼
                </span>
              );
            }
            const rowKey =
              flipRowAnimation && variant === "scenario"
                ? row.code
                : `${variant}-${row.code}-${row.pos}`;
            return (
              <tr
                key={rowKey}
                ref={(el) => {
                  if (flipRowAnimation && variant === "scenario") {
                    if (el) rowRefs.current.set(row.code, el);
                    else rowRefs.current.delete(row.code);
                  }
                }}
                className="border-b border-f1-steel-08 hover:bg-f1-white-04"
              >
                <td className="py-2.5 px-3 tabular-nums font-semibold" style={posStyle}>
                  <span>{row.pos}</span>
                  {posSuffix}
                </td>
                <td className="py-2.5 pl-4 pr-3 tabular-nums text-[#cbd5e1]">
                  {fmtLbCell(row.carNo)}
                </td>
                <td
                  className="py-2.5 pl-5 pr-3 font-zen-dots text-[14px]"
                  style={{ color: codeColor, textShadow: "0 0 12px rgba(0,0,0,0.65)" }}
                  title={row.name}
                >
                  {row.code}
                </td>
                <td
                  className="py-2.5 pl-7 pr-3 max-w-[12rem] truncate text-[#d1d5dc]"
                  title={row.team}
                >
                  {fmtLbCell(row.team)}
                </td>
                <td className="py-2.5 pl-3 pr-8 text-right tabular-nums">
                  {row.laps != null ? row.laps : "—"}
                </td>
                <td
                  className={`py-2.5 pl-12 pr-3 tabular-nums font-semibold overflow-visible whitespace-nowrap ${
                    variant === "scenario" ? "" : "text-[#cbd5e1]"
                  }`}
                  style={variant === "scenario" ? timeStyle : undefined}
                >
                  <span className="inline-flex items-baseline gap-0">
                    <span>{row.timeDisplay ?? "—"}</span>
                    {timeSuffix}
                  </span>
                </td>
                <td
                  className="py-2.5 px-3 text-right tabular-nums font-zen-dots text-[14px]"
                  style={{ color: LB_SCENARIO_SLOT }}
                >
                  {variant === "scenario" && row.slotPct != null
                    ? `${row.slotPct}%`
                    : pointsForClassifiedPosition(row.pos)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
