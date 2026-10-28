"use client";

import { useEffect, useRef, useState } from "react";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { StatStrip } from "@/components/shared/StatStrip";
import { CAR_MODELS } from "@/data/constructors/carModels";
import { LIVERIES } from "@/data/constructors/liveries";
import { aeroForces } from "./three/airflow";
import { CarStage } from "./three/stage";
import { CarLoading } from "./CarLoading";
import { TEAM_CARS } from "@/data/constructors/carAnatomy";

/* ==================== Wind Tunnel ==================== */
export function WindTunnel({ team }: { team: string }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<CarStage | null>(null);
  const [kmh, setKmh] = useState(250);
  const [mode, setMode] = useState<"corner" | "straight">("corner");
  const [yaw, setYaw] = useState(0);
  const [readyTeam, setReadyTeam] = useState<string | null>(null);
  const initialModel = useRef(CAR_MODELS[team] ?? null);
  const livery = LIVERIES[team] ?? { primary: "#9b9ba4", accent: "#f5f5f3" };
  const load = mode === "corner" ? 1 : 0;
  const f = aeroForces(kmh, load);

  useEffect(() => {
    if (!host.current) return;
    const s = new CarStage(host.current, "tunnel", initialModel.current);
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
  useEffect(() => stage.current?.setWing(mode === "corner" ? 0 : 1), [mode]);
  useEffect(() => {
    if (stage.current) stage.current.flow = { kmh, yawDeg: yaw, load };
  }, [kmh, yaw, load]);

  const seg = (on: boolean) =>
    `px-3 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
      on ? "bg-paper text-carbon" : "text-mute hover:text-paper"
    }`;

  return (
    <div className="flex flex-col gap-3">
      <StatStrip
        cells={[
          { label: "Downforce", value: `${Math.round(f.downforceKg).toLocaleString()} kg` },
          { label: "Drag", value: `${Math.round(f.dragKg).toLocaleString()} kg` },
          { label: "Efficiency", value: `L/D ${f.ld.toFixed(1)}` },
          { label: "Aero balance", value: `${f.frontPct.toFixed(0)}% front · ${(100 - f.frontPct).toFixed(0)}% rear` },
          { label: "Car weight", value: `768 kg · downforce = ${(f.downforceKg / 768).toFixed(1)}× its weight` },
        ]}
      />

      <div className="relative h-[680px] overflow-hidden bg-deep">
        <div ref={host} className="absolute inset-0" />
        <CarLoading show={readyTeam !== team} name={TEAM_CARS[team]?.chassis ?? team} />

        {/* ==================== Controls ==================== */}
        <div className="absolute left-0 top-0 flex flex-col gap-4 border border-line bg-carbon/85 p-4 backdrop-blur-md">
          <div>
            <div className="mb-2 flex justify-between gap-6">
              <span className={MONO_LABEL}>Wind speed</span>
              <span className="font-plex-mono text-[12px] tabular-nums text-paper">{kmh} km/h</span>
            </div>
            <input
              type="range"
              min={80}
              max={340}
              step={10}
              value={kmh}
              onChange={(e) => setKmh(Number(e.target.value))}
              className="w-56 accent-[#D82B0D]"
              aria-label="Wind speed"
            />
          </div>
          <div>
            <p className={`${MONO_LABEL} mb-2`}>Wings</p>
            <div className="flex border border-line">
              <button type="button" className={seg(mode === "corner")} onClick={() => setMode("corner")}>
                Corner mode
              </button>
              <button type="button" className={seg(mode === "straight")} onClick={() => setMode("straight")}>
                Straight mode
              </button>
            </div>
          </div>
          <div>
            <div className="mb-2 flex justify-between gap-6">
              <span className={MONO_LABEL}>Crosswind</span>
              <span className="font-plex-mono text-[12px] tabular-nums text-paper">
                {yaw === 0 ? "None" : `${Math.abs(yaw)}° ${yaw > 0 ? "left" : "right"}`}
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              value={yaw}
              onChange={(e) => setYaw(Number(e.target.value))}
              className="w-56 accent-[#D82B0D]"
              aria-label="Crosswind angle"
            />
          </div>
        </div>

        {/* ==================== Legend ==================== */}
        <div className="absolute bottom-0 right-0 flex items-center gap-4 border border-line bg-carbon/85 px-4 py-3 backdrop-blur-md">
          <span className={MONO_LABEL}>Air speed</span>
          <span className="h-2 w-40" style={{ background: "linear-gradient(90deg,#2f7cf6,#e9ecf2,#D82B0D)" }} />
          <span className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            Slowed · high pressure → sped up · low pressure
          </span>
        </div>
      </div>

      {/* ==================== How It Works ==================== */}
      <div className="grid grid-cols-3 gap-3">
        {[
          {
            title: "Wings push down",
            body: "An F1 wing is an upside-down aircraft wing. It throws air upward, and the reaction pushes the car into the track. Watch the air rise behind the rear wing.",
          },
          {
            title: "The floor does the most",
            body: "Air squeezed under the floor speeds up (red) and its pressure drops, sucking the car down. The diffuser at the back lets it slow and rise again smoothly.",
          },
          {
            title: "Corner vs straight mode",
            body: "In 2026 the flaps flatten on the straights. Downforce and drag both fall, so the car is quicker in a straight line but would have less grip if it turned.",
          },
        ].map((c) => (
          <div key={c.title} className="rounded-[10px] border border-line bg-carbon-2 p-5">
            <p className="font-chakra-petch text-[18px] font-bold uppercase italic text-paper">{c.title}</p>
            <p className={`${PANEL_COPY} mt-2 text-[14px]`}>{c.body}</p>
          </div>
        ))}
      </div>
      <p className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
        Teaching model: airflow and forces are illustrative, not CFD
      </p>
    </div>
  );
}
