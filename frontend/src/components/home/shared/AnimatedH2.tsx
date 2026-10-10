"use client";

import { useEffect, useRef, useState } from "react";
import { H2 } from "@/components/layout";

/* ==================== Animated H2 ==================== */
export function AnimatedH2({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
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
      { threshold: 0.4 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex items-center gap-3">
      <div
        style={{
          height: 2,
          width: vis ? 24 : 0,
          background: "var(--color-f1-red)",
          borderRadius: 2,
          transition: `width 0.32s cubic-bezier(0.16,1,0.3,1) ${delay}s`,
          boxShadow: vis ? "0 0 8px var(--color-f1-red)" : "none",
          flexShrink: 0,
        }}
      />
      <span
        className={H2}
        style={{
          opacity: vis ? 1 : 0,
          transform: vis ? "translateX(0)" : "translateX(-10px)",
          transition: `opacity 0.3s ease ${delay + 0.14}s, transform 0.3s ease ${delay + 0.14}s`,
        }}
      >
        {children}
      </span>
    </div>
  );
}
