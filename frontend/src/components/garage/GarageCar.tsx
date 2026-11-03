"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RotateCw, ScanEye } from "lucide-react";
import { MONO_LABEL, SLATE } from "@/components/layout";
import { getCarHdUrl } from "@/components/constructors/shared/assets";
import { CarStory } from "@/components/constructors/shared/CarStory";
import type { PartId } from "@/components/garage/three/buildCar";
import { CarStage } from "@/components/garage/three/stage";
import { CarLoading } from "@/components/garage/CarLoading";
import { PartCallouts, type CalloutFrame } from "@/components/garage/PartCallouts";
import { CAR_PARTS, TEAM_CARS, type Season } from "@/data/constructors/carAnatomy";
import { CAR_MODELS } from "@/data/constructors/carModels";
import { LIVERIES } from "@/data/constructors/liveries";
import { TEAM_DETAILS } from "@/data/constructors/standings";

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const STORY_W = 540;

// Hydration-safe: the server snapshot is "no preference", the client corrects it after hydrating.
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeReducedMotion = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/* ==================== Garage Car ==================== */
export function GarageCar({ team }: { team: string }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<CarStage | null>(null);
  const [apart, setApart] = useState(false);
  const [xray, setXray] = useState(false);
  const reduced = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  const [spinPref, setSpinPref] = useState<boolean | null>(null);
  const spin = spinPref ?? !reduced;
  const [hover, setHover] = useState<PartId | null>(null);
  const [selected, setSelected] = useState<PartId | null>(null);
  const [season, setSeason] = useState<Season>(2026);
  const [readyTeam, setReadyTeam] = useState<string | null>(null);
  const initialModel = useRef(CAR_MODELS[team] ?? null);
  const callouts = useRef<CalloutFrame | null>(null);

  const livery = LIVERIES[team] ?? { primary: TEAM_DETAILS[team]?.color ?? SLATE, accent: "#f5f5f3" };
  const color = TEAM_DETAILS[team]?.color ?? SLATE;
  const car = TEAM_CARS[team];
  const index = CAR_PARTS.findIndex((p) => p.id === selected);
  const part = index >= 0 ? CAR_PARTS[index] : null;

  useEffect(() => {
    if (!host.current) return;
    const s = new CarStage(host.current, "car", initialModel.current);
    s.onHover = setHover;
    s.onPick = (p) => setSelected((cur) => (p === cur ? null : p));
    s.onFrame = (anchors, center) => callouts.current?.(anchors, center);
    stage.current = s;
    return () => {
      s.dispose();
      stage.current = null;
    };
  }, []);
  useEffect(() => {
    stage.current?.setModel(CAR_MODELS[team] ?? null).then(() => setReadyTeam(team));
  }, [team]);
  useEffect(() => stage.current?.setLivery(livery.primary, livery.accent), [livery.primary, livery.accent]);
  useEffect(() => stage.current?.setApart(apart), [apart]);
  useEffect(() => stage.current?.setXray(xray), [xray]);
  useEffect(() => stage.current?.setAutoRotate(spin), [spin]);
  useEffect(() => stage.current?.setSelected(selected), [selected]);
  useEffect(() => stage.current?.setInset(selected ? STORY_W : 0), [selected]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const step = (by: number) => {
    const next = (((Math.max(index, 0) + by) % CAR_PARTS.length) + CAR_PARTS.length) % CAR_PARTS.length;
    setSelected(CAR_PARTS[next].id as PartId);
  };
  const hoverTag = (p: PartId | null) => {
    setHover(p);
    stage.current?.setHover(p);
  };
  const chip = (on: boolean) =>
    `flex items-center gap-2 border px-3 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
      on ? "border-paper bg-paper text-carbon" : "border-line bg-carbon/70 text-mute hover:text-paper"
    }`;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-[760px] overflow-hidden bg-deep">
        <div ref={host} className="absolute inset-0" />
        <CarLoading show={readyTeam !== team} name={car?.chassis ?? team} />

        {/* ==================== Car Caption ==================== */}
        <div
          className="pointer-events-none absolute left-0 top-0"
          style={{ opacity: part ? 0 : 1, transition: "opacity 0.4s ease" }}
        >
          <p className={`${MONO_LABEL} mb-1.5`}>2026 challenger</p>
          <p className="font-chakra-petch text-[30px] font-bold uppercase italic leading-none text-paper">
            {team} <span style={{ color }}>{car?.chassis}</span>
          </p>
        </div>

        <div style={{ opacity: readyTeam === team ? 1 : 0, transition: "opacity 0.4s ease" }}>
          <PartCallouts
            frameRef={callouts}
            hover={hover}
            selected={selected}
            color={color}
            onHover={hoverTag}
            onPick={(p) => setSelected((cur) => (cur === p ? null : p))}
          />
        </div>

        {/* ==================== Controls ==================== */}
        <div className="absolute bottom-0 left-0 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setApart((a) => !a)}
            className="flex items-center bg-red px-5 py-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-paper cursor-pointer transition-opacity duration-300 hover:opacity-90"
          >
            {apart ? "Assemble the car" : "Take it apart"}
          </button>
          <button type="button" aria-pressed={xray} onClick={() => setXray((x) => !x)} className={chip(xray)}>
            <ScanEye size={13} /> X-ray
          </button>
          <button type="button" aria-pressed={spin} onClick={() => setSpinPref(!spin)} className={chip(spin)}>
            <RotateCw size={13} /> Spin
          </button>
          <span className="flex gap-4 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            <span>Drag to orbit</span>
            <span>Scroll to zoom</span>
            <span>Click a part or tag</span>
          </span>
        </div>

        {/* ==================== Story ==================== */}
        <aside
          aria-hidden={!part}
          className="absolute right-0 top-0 bottom-0 flex flex-col overflow-hidden border-l border-line bg-carbon/90 backdrop-blur-xl"
          style={{
            width: STORY_W,
            opacity: part ? 1 : 0,
            translate: part ? "0 0" : "28px 0",
            pointerEvents: part ? "auto" : "none",
            transition: `opacity 0.4s ease, translate 0.6s ${EASE}`,
          }}
        >
          <span
            className="absolute left-0 top-0 w-[2px]"
            style={{ background: color, height: part ? "100%" : "0%", transition: `height 0.9s ${EASE}` }}
          />
          {part && car && (
            <CarStory
              part={part}
              index={index}
              team={team}
              car={car}
              color={color}
              carUrl={getCarHdUrl(TEAM_DETAILS[team]?.teamId ?? "")}
              season={car.prev ? season : 2026}
              onSeason={setSeason}
              onStep={step}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
