"use client";

import { useEffect, useRef } from "react";
import { TRACKS, TRACK_VIEWBOX } from "@/data/circuits/tracks";

const { width: W, height: H } = TRACK_VIEWBOX;
const ZOOM = 3.4;
const SAMPLES = 720;

const T_DRAW = 2.4;
const T_DIVE = 1.6;
const T_LAP = 14;
const T_RISE = 1.8;
const T_HOLD = 3.2;
const T_TOTAL = T_DRAW + T_DIVE + T_LAP + T_RISE + T_HOLD;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type Phase = "overview" | "lap" | "complete";

/* ==================== Circuit Flyover ==================== */
export function CircuitFlyover({ trackId }: { trackId: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const baseRef = useRef<SVGPathElement>(null);
  const traceRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const track = TRACKS[trackId];

  useEffect(() => {
    const svg = svgRef.current;
    const path = pathRef.current;
    if (!svg || !path || !track) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const length = path.getTotalLength();
    const points = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((i / SAMPLES) * length));
    // Camera aims a little ahead of the car and averages nearby points so it never jerks through tight corners
    const focus = (s: number) => {
      let x = 0;
      let y = 0;
      for (let k = -6; k <= 10; k++) {
        const p = points[(((Math.round(s * SAMPLES) + k * 4) % SAMPLES) + SAMPLES) % SAMPLES];
        x += p.x;
        y += p.y;
      }
      return { x: x / 17, y: y / 17 };
    };
    const zoomBox = (cx: number, cy: number) => {
      const w = W / ZOOM;
      const h = H / ZOOM;
      return [cx - w / 2, cy - h / 2, w, h];
    };
    const setBox = (b: number[]) => svg.setAttribute("viewBox", b.map((v) => v.toFixed(1)).join(" "));
    const setDraw = (el: SVGPathElement | null, k: number) => el?.setAttribute("stroke-dashoffset", String(1 - k));
    const setDot = (s: number, visible: boolean) => {
      const p = points[Math.min(SAMPLES, Math.round(s * SAMPLES))];
      dotRef.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
      dotRef.current?.setAttribute("opacity", visible ? "1" : "0");
    };

    const overview = [0, 0, W, H];
    if (reduce) {
      setBox(overview);
      setDraw(baseRef.current, 1);
      setDraw(traceRef.current, 0);
      setDot(0, false);
      return;
    }

    let raf = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const t = ((now - started) / 1000) % T_TOTAL;
      let box = overview;
      let lap = 0;
      let phase: Phase = "overview";

      if (t < T_DRAW) {
        setDraw(baseRef.current, ease(t / T_DRAW));
      } else if (t < T_DRAW + T_DIVE) {
        setDraw(baseRef.current, 1);
        const k = ease((t - T_DRAW) / T_DIVE);
        const f = focus(0);
        box = overview.map((v, i) => lerp(v, zoomBox(f.x, f.y)[i], k));
        phase = "lap";
      } else if (t < T_DRAW + T_DIVE + T_LAP) {
        lap = (t - T_DRAW - T_DIVE) / T_LAP;
        const f = focus(lap);
        box = zoomBox(f.x, f.y);
        phase = "lap";
      } else if (t < T_DRAW + T_DIVE + T_LAP + T_RISE) {
        lap = 1;
        const k = ease((t - T_DRAW - T_DIVE - T_LAP) / T_RISE);
        const f = focus(0);
        box = zoomBox(f.x, f.y).map((v, i) => lerp(v, overview[i], k));
        phase = "complete";
      } else {
        lap = 1;
        phase = "complete";
      }

      setBox(box);
      setDraw(traceRef.current, lap);
      setDot(lap, phase === "lap");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [track]);

  if (!track) return null;

  return (
    <div className="relative h-full w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label="Circuit flyover"
      >
        <path ref={pathRef} d={track.d} fill="none" stroke="none" />
        <path d={track.d} fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth={30} strokeLinejoin="round" />
        <path d={track.d} fill="none" stroke="#1f2026" strokeWidth={20} strokeLinejoin="round" />
        <path
          ref={baseRef}
          d={track.d}
          fill="none"
          stroke="var(--color-paper)"
          strokeWidth={4}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="0"
        />
        <path
          ref={traceRef}
          d={track.d}
          fill="none"
          stroke="var(--color-red)"
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
        />
        <g ref={dotRef} opacity="0">
          <circle r={14} fill="var(--color-red)" opacity="0.25" />
          <circle r={6} fill="var(--color-paper)" />
        </g>
      </svg>
    </div>
  );
}
