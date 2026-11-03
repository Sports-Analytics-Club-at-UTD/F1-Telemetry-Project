"use client";

import { useEffect, useRef } from "react";
import type { DriverPosition, TrackMap } from "./types";

/* ==================== Race Canvas ==================== */
export function RaceCanvas({
  trackMap,
  positions,
  width = 700,
  height = 340,
}: {
  trackMap: TrackMap | null;
  positions: DriverPosition[];
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!trackMap || trackMap.x.length === 0) {
      ctx.strokeStyle = "rgba(124, 152, 158, 0.2)";
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.ellipse(
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.35,
        canvas.height * 0.32,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.font = '13px "Alumni Sans"';
      ctx.textAlign = "center";
      ctx.fillText("Load session to render track", canvas.width / 2, canvas.height / 2 + 5);
      return;
    }
    const PAD = 40;
    const scaleX = (canvas.width - PAD * 2) / 1000;
    const scaleY = (canvas.height - PAD * 2) / 1000;
    const toX = (x: number) => PAD + x * scaleX;
    const toY = (y: number) => canvas.height - PAD - y * scaleY;
    ctx.beginPath();
    trackMap.x.forEach((x, i) => {
      if (i === 0) ctx.moveTo(toX(x), toY(trackMap.y[i]));
      else ctx.lineTo(toX(x), toY(trackMap.y[i]));
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(80,80,80,0.8)";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.beginPath();
    trackMap.x.forEach((x, i) => {
      if (i === 0) ctx.moveTo(toX(x), toY(trackMap.y[i]));
      else ctx.lineTo(toX(x), toY(trackMap.y[i]));
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(216, 43, 13, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const d of positions) {
      const dx = toX(d.x),
        dy = toY(d.y),
        r = d.pos === 1 ? 7 : 5;
      if (d.pos === 1) {
        ctx.shadowColor = d.color;
        ctx.shadowBlur = 12;
      } else ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.font = '10px "Alumni Sans"';
    positions.slice(0, 3).forEach((d) => {
      ctx.fillStyle = "#fff";
      ctx.fillText(d.code, toX(d.x) + 8, toY(d.y) - 4);
    });
  }, [trackMap, positions, width, height]);
  return <canvas ref={canvasRef} width={width} height={height} className="block w-full h-full" />;
}
