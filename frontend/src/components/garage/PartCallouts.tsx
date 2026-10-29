"use client";

import { useEffect, useRef } from "react";
import type { PartId } from "@/components/garage/three/buildCar";
import type { PartAnchor } from "@/components/garage/three/stage";
import { CAR_PARTS } from "@/data/constructors/carAnatomy";

export type CalloutFrame = (anchors: PartAnchor[], center: { x: number; y: number }) => void;

const GAP = 34;
const TOP = 84;
const BOTTOM = 76;
const TAG_W = 210;
const RUN = 22;

/* ==================== Part Callouts ==================== */
export function PartCallouts({ frameRef, hover, selected, color, onHover, onPick }: { frameRef: React.RefObject<CalloutFrame | null>; hover: PartId | null; selected: PartId | null; color: string; onHover: (p: PartId | null) => void; onPick: (p: PartId) => void }) { 
  const box = useRef<HTMLDivElement>(null);
  const tags = useRef(new Map<PartId, HTMLButtonElement>());
  const lines = useRef(new Map<PartId, SVGPathElement>());
  const dots = useRef(new Map<PartId, SVGGElement>());
  const placed = useRef(new Map<PartId, number>());
  const focus = useRef(selected);
  useEffect(() => {
    focus.current = selected;
  }, [selected]);

  useEffect(() => {
    frameRef.current = (anchors, center) => {
      const el = box.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const shown = focus.current ? anchors.filter((a) => a.part === focus.current) : anchors;
      const left = shown.filter((a) => focus.current || a.x < center.x).sort((a, b) => a.y - b.y);
      const right = shown.filter((a) => !focus.current && a.x >= center.x).sort((a, b) => a.y - b.y);
      const leftEdge = Math.max(TAG_W + 16, Math.min(w * 0.16, ...left.map((a) => a.x - 70)));
      const rightEdge = Math.min(w - TAG_W - 16, Math.max(w * 0.84, ...right.map((a) => a.x + 70)));

      const visible = new Set<PartId>();
      for (const [column, edge, side] of [
        [left, leftEdge, -1],
        [right, rightEdge, 1],
      ] as const) {
        const ys = spread(
          column.map((a) => a.y),
          TOP,
          h - BOTTOM,
        );
        column.forEach((a, i) => {
          visible.add(a.part);
          const prev = placed.current.get(a.part);
          const y = prev === undefined ? ys[i] : prev + (ys[i] - prev) * 0.3;
          placed.current.set(a.part, y);
          const elbow = edge - side * RUN;
          const tag = tags.current.get(a.part);
          if (tag) {
            tag.style.opacity = "1";
            tag.style.pointerEvents = "auto";
            tag.style.transform = `translate(${side < 0 ? `calc(${edge}px - 100%)` : `${edge}px`}, ${y}px) translateY(-50%)`;
          }
          lines.current.get(a.part)?.setAttribute("d", `M${a.x},${a.y} L${elbow},${y} L${edge},${y}`);
          dots.current.get(a.part)?.setAttribute("transform", `translate(${a.x} ${a.y})`);
        });
      }
      for (const [part, tag] of tags.current) {
        if (visible.has(part)) continue;
        tag.style.opacity = "0";
        tag.style.pointerEvents = "none";
        lines.current.get(part)?.setAttribute("d", "");
        dots.current.get(part)?.setAttribute("transform", "translate(-99 -99)");
        placed.current.delete(part);
      }
    };
    return () => {
      frameRef.current = null;
    };
  }, [frameRef]);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0">
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        {CAR_PARTS.map((p) => {
          const id = p.id as PartId;
          const on = id === hover || id === selected;
          return (
            <g key={p.id}>
              <path
                ref={(n) => void (n ? lines.current.set(id, n) : lines.current.delete(id))}
                fill="none"
                stroke={on ? color : "var(--color-paper)"}
                strokeOpacity={on ? 1 : 0.45}
                strokeWidth={on ? 1.6 : 1.2}
                strokeDasharray="0.1 4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transition: "stroke 0.25s, stroke-opacity 0.25s" }}
              />
              <g
                ref={(n) => void (n ? dots.current.set(id, n) : dots.current.delete(id))}
                transform="translate(-99 -99)"
              >
                <circle
                  r={on ? 7 : 5}
                  fill="none"
                  stroke={on ? color : "var(--color-paper)"}
                  strokeOpacity={on ? 0.9 : 0.35}
                  style={{ transition: "r 0.25s, stroke 0.25s" }}
                />
                <circle r={2.2} fill={on ? color : "var(--color-paper)"} />
              </g>
            </g>
          );
        })}
      </svg>

      {CAR_PARTS.map((p, i) => {
        const id = p.id as PartId;
        const on = id === hover || id === selected;
        return (
          <button
            key={p.id}
            ref={(n) => void (n ? tags.current.set(id, n) : tags.current.delete(id))}
            type="button"
            onClick={() => onPick(id)}
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => onHover(null)}
            className={`absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap px-2.5 py-1.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer backdrop-blur-sm transition-[opacity,background-color,color] duration-300 ${
              on ? "bg-paper text-carbon" : "bg-carbon/70 text-paper hover:bg-carbon"
            }`}
            style={{ opacity: 0, pointerEvents: "none" }}
          >
            <span className="tabular-nums" style={{ color: on ? "var(--color-carbon)" : color }}>
              {String(i + 1).padStart(2, "0")}
            </span>
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

function spread(ys: number[], lo: number, hi: number) {
  const out = ys.map((y) => Math.min(hi, Math.max(lo, y)));
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + GAP);
  if (out.length && out[out.length - 1] > hi) {
    out[out.length - 1] = hi;
    for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] - GAP);
  }
  return out;
}
