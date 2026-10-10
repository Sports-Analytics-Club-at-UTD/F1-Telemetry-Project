"use client";

import { useEffect, useRef, useState } from "react";
import { H3, META } from "@/components/layout";
import { FEATURES, type HomeFeature } from "@/data/home";

/* ==================== Feature Card ==================== */
function FeatureCard({ f, i }: { f: HomeFeature; i: number }) {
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
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative rounded-xl p-6 overflow-hidden transition-all duration-150 hover:-translate-y-1 hover:brightness-110"
      style={{
        background: `linear-gradient(135deg, ${f.bg} 0%, var(--color-f1-card-95) 100%)`,
        border: `1px solid ${f.border}`,
        opacity: vis ? 1 : 0,
        transform: vis ? "translateY(0)" : "translateY(18px)",
        transition: `opacity 0.4s ease ${i * 0.1 + 0.1}s, transform 0.4s ease ${i * 0.1 + 0.1}s`,
      }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-[3px] rounded-t-xl"
        style={{
          background: f.accent,
          transformOrigin: "left center",
          transform: vis ? "scaleX(1)" : "scaleX(0)",
          transition: `transform 0.45s cubic-bezier(0.16,1,0.3,1) ${i * 0.1 + 0.18}s`,
          boxShadow: vis ? `0 0 10px ${f.accent}66` : "none",
        }}
      />

      <div className="relative">
        <span className="text-2xl mb-3 block" style={{ color: f.accent }}>
          {f.icon}
        </span>
        <h3 className={`${H3} mb-2`}>{f.title}</h3>
        <p className={META}>{f.desc}</p>
      </div>
    </div>
  );
}

/* ==================== Features ==================== */
export function Features() {
  return (
    <div className="grid grid-cols-3 gap-4">
      {FEATURES.map((f, i) => (
        <FeatureCard key={f.title} f={f} i={i} />
      ))}
    </div>
  );
}
