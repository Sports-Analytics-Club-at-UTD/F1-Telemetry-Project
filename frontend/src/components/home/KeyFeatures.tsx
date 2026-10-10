"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatedH2 } from "@/components/home/shared/AnimatedH2";
import { KEY_FEATURES, type KeyFeature } from "@/data/home";

/* ==================== Key Feature Card ==================== */
function KeyFeatureCard({ f, i }: { f: KeyFeature; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setV] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setV(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const accent =
    i % 3 === 0
      ? "var(--color-f1-red)"
      : i % 3 === 1
        ? "var(--color-f1-steel)"
        : "var(--color-f1-lav)";

  return (
    <div
      ref={ref}
      className="relative rounded-lg p-4 transition-all duration-150 hover:scale-[1.03] hover:brightness-110 cursor-pointer"
      style={{
        background:
          i % 3 === 0
            ? "var(--color-f1-red-06)"
            : i % 3 === 1
              ? "var(--color-f1-steel-08)"
              : "var(--color-f1-lav-08)",
        border:
          i % 3 === 0
            ? "1px solid var(--color-f1-red-15)"
            : i % 3 === 1
              ? "1px solid var(--color-f1-steel-20)"
              : "1px solid var(--color-f1-lav-20)",
        opacity: vis ? 1 : 0,
        transform: vis ? "translateY(0) scale(1)" : "translateY(12px) scale(0.97)",
        transition: `opacity 0.35s ease ${i * 0.07 + 0.1}s, transform 0.35s ease ${i * 0.07 + 0.1}s`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: "20%",
          bottom: "20%",
          width: 2,
          background: accent,
          borderRadius: 2,
          transform: vis ? "scaleY(1)" : "scaleY(0)",
          transformOrigin: "top",
          transition: `transform 0.3s ease ${i * 0.07 + 0.22}s`,
          boxShadow: vis ? `0 0 6px ${accent}55` : "none",
        }}
      />

      <div className="flex items-start gap-3">
        <i className={`${f.icon + " text-[20px]"} shrink-0 mt-0.5 opacity-80`} />
        <div>
          <h4 className="font-zen-dots text-[11px] text-white font-normal mb-1">{f.title}</h4>
          <p className="font-alumni-sans text-[12px] text-f1-lav">{f.desc}</p>
        </div>
      </div>
    </div>
  );
}

/* ==================== Key Features ==================== */
export function KeyFeatures() {
  return (
    <div className="relative bg-f1-muted rounded-xl p-6 border border-f1-steel-12 animate-slide-up delay-200">
      <div className="absolute inset-0 dot-grid opacity-10 rounded-xl pointer-events-none" />

      <div className="relative">
        <div className="flex items-center gap-3 mb-5">
          <AnimatedH2>Platform Capabilities</AnimatedH2>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {KEY_FEATURES.map((f, i) => (
            <KeyFeatureCard key={f.title} f={f} i={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
