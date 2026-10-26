"use client";

import { useEffect, useState } from "react";
import { DRIVERS } from "@/data/drivers/drivers";
import type { Driver } from "@/data/drivers/types";
import { fetchDriverStandings, type LiveSeason } from "./api";

/* ==================== Merge Season ==================== */
function merge(drivers: Driver[], live: LiveSeason): Driver[] {
  return drivers.map((d) => {
    const s = live.drivers[d.short];
    if (!s) return d;
    const standing = s.standing ?? d.standing;
    const points = Math.round(s.points * 10) / 10;
    return {
      ...d,
      number: s.number ?? d.number,
      standing,
      points,
      season: [
        { label: "Position", value: `P${standing}` },
        { label: "Points", value: `${points}` },
        { label: "Starts", value: `${s.starts}` },
        { label: "Born", value: s.born || d.season.find((x) => x.label === "Born")?.value || "—" },
      ],
      results: live.rounds.map((r, i) => ({ round: r.code, name: r.name, points: s.results[i] ?? null })),
      career: s.career
        ? [
            { label: "WDC", value: `${s.career.wdc}` },
            { label: "Wins", value: `${s.career.wins}` },
            { label: "Poles", value: `${s.career.poles}` },
            { label: "Podiums", value: `${s.career.podiums}` },
          ]
        : d.career,
    };
  });
}

/* ==================== Use Live Drivers ==================== */
export function useLiveDrivers(): { drivers: Driver[]; round: number | null; live: boolean } {
  const [state, setState] = useState<{ drivers: Driver[]; round: number | null; live: boolean }>({
    drivers: DRIVERS,
    round: null,
    live: false,
  });

  useEffect(() => {
    let cancelled = false;
    fetchDriverStandings()
      .then((live) => {
        if (!cancelled) setState({ drivers: merge(DRIVERS, live), round: live.round, live: true });
      })
      .catch(() => {
        /* ==================== Keep Bundled Season Data ==================== */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
