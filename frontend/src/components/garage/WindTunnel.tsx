"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Gauge, MoveDown, ScanEye } from "lucide-react";
import { MONO_LABEL, PANEL_COPY, SLATE } from "@/components/layout";
import { CAR_MODELS } from "@/data/constructors/carModels";
import { LIVERIES } from "@/data/constructors/liveries";
import { TEAM_DETAILS } from "@/data/constructors/standings";
import { TEAM_CARS } from "@/data/constructors/carAnatomy";
import { aeroForces, type FlowView } from "./three/airflow";
import { CarStage, type ForceLabel, type TunnelCamera } from "./three/stage";
import { CarLoading } from "./CarLoading";
import { DRAWER_INSET, SideDrawer, StageDim } from "@/components/shared/SideDrawer";

const WHEEL_RADIUS_M = 0.36;
const VIEWS: { id: FlowView; label: string }[] = [
  { id: "smoke", label: "Smoke" },
  { id: "wand", label: "Smoke wand" },
  { id: "lines", label: "Streamlines" },
];
const CAMERAS: { id: TunnelCamera; label: string }[] = [
  { id: "three-quarter", label: "3/4" },
  { id: "side", label: "Side" },
  { id: "front", label: "Front" },
  { id: "rear", label: "Rear" },
  { id: "top", label: "Top" },
];
type Panel = "readings" | "how";
const PANELS: { id: Panel; label: string; icon: React.ElementType }[] = [
  { id: "readings", label: "Readings", icon: Gauge },
  { id: "how", label: "How it works", icon: BookOpen },
];
const CARDS = [
  {
    title: "Wings push down",
    body: "An F1 wing is an upside-down aircraft wing. It throws air upward, and the reaction pushes the car into the track. Watch the air rise behind the rear wing.",
  },
  {
    title: "The floor does the most",
    body: "Air squeezed under the floor speeds up (red) and its pressure drops, sucking the car down. Turn on the pressure map to see the blue suction under the car.",
  },
  {
    title: "Rolling road, turning wheels",
    body: "Real tunnels run a belt under the car at the same speed as the air, and the wheels spin with it. The wheels churn the air, so their wake is where the flow turns messy.",
  },
  {
    title: "Corner vs straight mode",
    body: "In 2026 the flaps flatten on the straights. Downforce and drag both fall, so the car is quicker in a straight line but would have less grip if it turned.",
  },
];

/* ==================== Wind Tunnel ==================== */
export function WindTunnel({ team }: { team: string }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<CarStage | null>(null);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const [kmh, setKmh] = useState(250);
  const [mode, setMode] = useState<"corner" | "straight">("corner");
  const [yaw, setYaw] = useState(0);
  const [view, setView] = useState<FlowView>("smoke");
  const [wand, setWand] = useState({ y: 0.42, z: 0.3 });
  const [pressure, setPressure] = useState(false);
  const [forces, setForces] = useState(true);
  const [camera, setCamera] = useState<TunnelCamera>("three-quarter");
  const [readyTeam, setReadyTeam] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const initialModel = useRef(CAR_MODELS[team] ?? null);
  const livery = LIVERIES[team] ?? { primary: "#9b9ba4", accent: "#f5f5f3" };
  const color = TEAM_DETAILS[team]?.color ?? SLATE;
  const car = TEAM_CARS[team];
  const load = mode === "corner" ? 1 : 0;
  const f = aeroForces(kmh, load);
  const front = (f.downforceKg * f.frontPct) / 100;
  const ms = kmh / 3.6;
  const q = (0.5 * 1.2 * ms * ms) / 1000;
  const rpm = (ms / (2 * Math.PI * WHEEL_RADIUS_M)) * 60;

  useEffect(() => {
    if (!host.current) return;
    const s = new CarStage(host.current, "tunnel", initialModel.current);
    s.onForces = (labels: ForceLabel[]) => {
      const placed: { x: number; y: number }[] = [];
      tags.current.forEach((el, i) => {
        const l = labels[i];
        if (!el) return;
        el.style.opacity = l?.visible ? "1" : "0";
        if (!l) return;
        // Push a tag down when it would cover one already placed, as in the front and rear views
        let y = l.y;
        while (placed.some((q) => Math.abs(q.x - l.x) < 140 && Math.abs(q.y - y) < 44)) y += 46;
        placed.push({ x: l.x, y });
        el.style.transform = `translate(${l.x}px, ${y}px)`;
      });
    };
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
  useEffect(() => stage.current?.setAccent(color), [color]);
  useEffect(() => stage.current?.setWing(mode === "corner" ? 0 : 1), [mode]);
  useEffect(() => {
    if (stage.current) stage.current.flow = { kmh, yawDeg: yaw, load };
  }, [kmh, yaw, load]);
  useEffect(() => stage.current?.setFlowView(view), [view]);
  useEffect(() => stage.current?.setWand(wand.y, wand.z), [wand]);
  useEffect(() => stage.current?.setPressure(pressure), [pressure]);
  useEffect(() => stage.current?.setForces(forces), [forces]);
  useEffect(() => stage.current?.setInset(panel ? DRAWER_INSET : 0), [panel]);

  const closePanel = useCallback(() => setPanel(null), []);

  const pickCamera = (c: TunnelCamera) => {
    setCamera(c);
    stage.current?.setCamera(c);
  };
  const seg = (on: boolean) =>
    `px-3 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
      on ? "bg-paper text-carbon" : "text-mute hover:text-paper"
    }`;
  const chip = (on: boolean) =>
    `flex items-center gap-2 border px-3 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
      on ? "border-paper bg-paper text-carbon" : "border-line bg-carbon/70 text-mute hover:text-paper"
    }`;
  const slider = (label: string, value: string, input: React.ReactNode) => (
    <div>
      <div className="mb-2 flex justify-between gap-6">
        <span className={MONO_LABEL}>{label}</span>
        <span className="font-plex-mono text-[12px] tabular-nums text-paper">{value}</span>
      </div>
      {input}
    </div>
  );
  const readout = [
    ["Air", `${kmh} km/h`],
    ["Belt", `${kmh} km/h`],
    ["Wheels", `${Math.round(rpm).toLocaleString()} rpm`],
    ["Yaw", yaw === 0 ? "0°" : `${Math.abs(yaw)}° ${yaw > 0 ? "L" : "R"}`],
    ["Dyn. pressure", `${q.toFixed(2)} kPa`],
  ];
  const forceTags = [
    { label: "Front downforce", value: front },
    { label: "Rear downforce", value: f.downforceKg - front },
    { label: "Drag", value: f.dragKg },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-[85] min-h-0 flex-1 overflow-hidden bg-deep">
        <div ref={host} className="absolute inset-0" />
        <StageDim on={!!panel} />
        <CarLoading show={readyTeam !== team} name={car?.chassis ?? team} />

        {/* ==================== Force Tags ==================== */}
        {forces &&
          forceTags.map((t, i) => (
            <div
              key={t.label}
              ref={(el) => {
                tags.current[i] = el;
              }}
              className="pointer-events-none absolute left-0 top-0 transition-opacity duration-300"
              style={{ opacity: 0 }}
            >
              <div className="-translate-x-1/2 -translate-y-[calc(100%+8px)] whitespace-nowrap border border-line bg-carbon/85 px-2 py-1 backdrop-blur-md">
                <p className="font-plex-mono text-[9px] uppercase tracking-[0.14em] text-mute">{t.label}</p>
                <p className="font-plex-mono text-[12px] font-semibold tabular-nums text-paper">
                  {Math.round(t.value).toLocaleString()} kg
                </p>
              </div>
            </div>
          ))}

        {/* ==================== Caption ==================== */}
        <div className="pointer-events-none absolute left-0 top-0">
          <p className={`${MONO_LABEL} mb-1.5`}>60% scale wind tunnel</p>
          <p className="font-chakra-petch text-[30px] font-bold uppercase italic leading-none text-paper">
            {team} <span style={{ color }}>{car?.chassis}</span>
          </p>
        </div>

        {/* ==================== Info Buttons ==================== */}
        <div className="absolute right-0 top-0 flex gap-2">
          {PANELS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPanel((cur) => (cur === id ? null : id))}
              className={chip(panel === id)}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>

        {/* ==================== Controls ==================== */}
        <div className="absolute left-0 top-[72px] flex max-h-[calc(100%-136px)] w-[272px] flex-col gap-4 overflow-y-auto border border-line bg-carbon/85 p-4 backdrop-blur-md">
          {slider(
            "Wind speed",
            `${kmh} km/h`,
            <input
              type="range"
              min={80}
              max={340}
              step={10}
              value={kmh}
              onChange={(e) => setKmh(Number(e.target.value))}
              className="w-full accent-[#D82B0D]"
              aria-label="Wind speed"
            />,
          )}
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
          {slider(
            "Crosswind",
            yaw === 0 ? "None" : `${Math.abs(yaw)}° ${yaw > 0 ? "left" : "right"}`,
            <input
              type="range"
              min={-12}
              max={12}
              value={yaw}
              onChange={(e) => setYaw(Number(e.target.value))}
              className="w-full accent-[#D82B0D]"
              aria-label="Crosswind angle"
            />,
          )}
          <div>
            <p className={`${MONO_LABEL} mb-2`}>Air</p>
            <div className="flex border border-line">
              {VIEWS.map((v) => (
                <button key={v.id} type="button" className={seg(view === v.id)} onClick={() => setView(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          {view === "wand" && (
            <>
              {slider(
                "Wand height",
                `${Math.round(wand.y * 100)} cm`,
                <input
                  type="range"
                  min={0.04}
                  max={1.2}
                  step={0.01}
                  value={wand.y}
                  onChange={(e) => setWand((w) => ({ ...w, y: Number(e.target.value) }))}
                  className="w-full accent-[#D82B0D]"
                  aria-label="Smoke wand height"
                />,
              )}
              {slider(
                "Wand across",
                wand.z === 0 ? "Centre" : `${Math.round(Math.abs(wand.z) * 100)} cm ${wand.z > 0 ? "left" : "right"}`,
                <input
                  type="range"
                  min={-1.1}
                  max={1.1}
                  step={0.01}
                  value={wand.z}
                  onChange={(e) => setWand((w) => ({ ...w, z: Number(e.target.value) }))}
                  className="w-full accent-[#D82B0D]"
                  aria-label="Smoke wand position across the car"
                />,
              )}
            </>
          )}
        </div>

        {/* ==================== Overlays And Cameras ==================== */}
        <div className="absolute bottom-0 left-0 flex items-center gap-3">
          <button type="button" onClick={() => setPressure((p) => !p)} className={chip(pressure)}>
            <ScanEye size={13} /> Pressure map
          </button>
          <button type="button" onClick={() => setForces((x) => !x)} className={chip(forces)}>
            <MoveDown size={13} /> Forces
          </button>
          <span className="mx-1 h-5 w-px bg-line" />
          <span className={MONO_LABEL}>View</span>
          {CAMERAS.map((c) => (
            <button key={c.id} type="button" onClick={() => pickCamera(c.id)} className={chip(camera === c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        {/* ==================== Legend ==================== */}
        <div className="absolute bottom-0 right-0 flex items-center gap-4 border border-line bg-carbon/85 px-4 py-3 backdrop-blur-md">
          {pressure ? (
            <>
              <span className={MONO_LABEL}>Surface pressure</span>
              <span className="font-plex-mono text-[10px] tabular-nums text-mute">−{(q * 1.1).toFixed(1)} kPa</span>
              <span className="h-2 w-40" style={{ background: "linear-gradient(90deg,#2f6df6,#e9ecf2,#D82B0D)" }} />
              <span className="font-plex-mono text-[10px] tabular-nums text-mute">+{q.toFixed(1)} kPa</span>
              <span className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">Suction → push</span>
            </>
          ) : (
            <>
              <span className={MONO_LABEL}>Air speed</span>
              <span className="h-2 w-40" style={{ background: "linear-gradient(90deg,#2f7cf6,#e9ecf2,#D82B0D)" }} />
              <span className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                Slowed, high pressure → sped up, low pressure
              </span>
            </>
          )}
        </div>
      </div>

      {/* ==================== Info Drawer ==================== */}
      <SideDrawer open={!!panel} color={color} onClose={closePanel}>
        {panel && (
          <TunnelInfo
            panel={panel}
            onPanel={setPanel}
            team={team}
            chassis={car?.chassis}
            color={color}
            f={f}
            readout={readout}
          />
        )}
      </SideDrawer>
    </div>
  );
}

/* ==================== Tunnel Info ==================== */
function TunnelInfo({ panel, onPanel, team, chassis, color, f, readout }: { panel: Panel; onPanel: (p: Panel) => void; team: string; chassis?: string; color: string; f: ReturnType<typeof aeroForces>; readout: string[][] }) {
  const big = [
    { label: "Downforce", value: `${Math.round(f.downforceKg).toLocaleString()} kg` },
    { label: "Drag", value: `${Math.round(f.dragKg).toLocaleString()} kg` },
    { label: "Efficiency", value: `L/D ${f.ld.toFixed(1)}` },
    { label: "Of its weight", value: `${(f.downforceKg / 768).toFixed(1)}×` },
  ];

  return (
    <>
      {/* ==================== Header ==================== */}
      <div className="flex items-end justify-between gap-4 px-7 pt-6">
        <div className="min-w-0">
          <h3 className="font-chakra-petch text-[32px] font-bold uppercase italic leading-none text-paper">
            {panel === "readings" ? "Readings" : "How it works"}
          </h3>
          <p className="mt-2.5 flex items-center gap-2.5 font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
            <span className="h-3 w-[3px]" style={{ background: color }} />
            {team} {chassis}
          </p>
        </div>
        <div className="flex shrink-0 border border-line">
          {PANELS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPanel(p.id)}
              className={`px-3.5 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.16em] cursor-pointer transition-colors duration-300 ${
                panel === p.id ? "bg-paper text-carbon" : "text-mute hover:text-paper"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div
        key={panel}
        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-7 pb-6 pt-6 animate-fade-up motion-reduce:animate-none [&>*]:shrink-0"
      >
        {panel === "readings" ? (
          <>
            {/* ==================== Forces ==================== */}
            <div className="grid grid-cols-2 gap-px border border-line bg-line">
              {big.map((b) => (
                <div key={b.label} className="bg-carbon-2 px-5 py-4">
                  <p className="font-chakra-petch text-[30px] font-bold italic leading-none tabular-nums text-paper">
                    {b.value}
                  </p>
                  <p className={`${MONO_LABEL} mt-2`}>{b.label}</p>
                </div>
              ))}
            </div>

            {/* ==================== Aero Balance ==================== */}
            <div>
              <div className="mb-2 flex justify-between">
                <span className={MONO_LABEL}>Aero balance</span>
                <span className="font-plex-mono text-[12px] tabular-nums text-paper">
                  {f.frontPct.toFixed(0)}% front, {(100 - f.frontPct).toFixed(0)}% rear
                </span>
              </div>
              <div className="flex h-2 bg-line">
                <span style={{ width: `${f.frontPct}%`, background: color, transition: "width 0.4s ease" }} />
              </div>
            </div>

            {/* ==================== Test Cell ==================== */}
            <div className="border border-line">
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <span className={MONO_LABEL}>Test cell</span>
                <span className="flex items-center gap-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-paper">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" />
                  Running
                </span>
              </div>
              <div className="flex flex-col gap-2 px-5 py-4">
                {readout.map(([k, v]) => (
                  <div key={k} className="flex justify-between font-plex-mono text-[12px] uppercase tracking-[0.1em]">
                    <span className="text-mute">{k}</span>
                    <span className="tabular-nums text-paper">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          CARDS.map((c, i) => (
            <div key={c.title} className="flex gap-5 border-b border-line pb-6 last:border-b-0">
              <span className="font-plex-mono text-[12px] font-semibold tabular-nums" style={{ color }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="font-chakra-petch text-[20px] font-bold uppercase italic leading-none text-paper">
                  {c.title}
                </p>
                <p className={`${PANEL_COPY} mt-2.5`}>{c.body}</p>
              </div>
            </div>
          ))
        )}

        <p className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
          Teaching model: airflow, pressure and forces are illustrative, not CFD
        </p>
      </div>
    </>
  );
}
