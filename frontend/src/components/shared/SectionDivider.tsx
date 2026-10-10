import { useEffect, useRef, useState } from "react";

type DividerVariant = "sector" | "slash" | "data";

interface SectionDividerProps {
  variant?: DividerVariant;
  className?: string;
  label?: string; // optional label shown on sector variant
}

const S_COLORS = ["var(--color-f1-red)", "var(--color-f1-steel)", "var(--color-f1-lav)"];
const S_WIDTHS = ["34%", "41%", "25%"];

/* ==================== Sector Divider ==================== */
function SectorDivider({ label }: { label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVis(true);
          obs.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex items-center w-full gap-[3px]" style={{ padding: "10px 0" }}>
      {S_COLORS.map((color, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", width: S_WIDTHS[i] }}>
          <div
            style={{
              height: 3,
              flex: 1,
              background: color,
              borderRadius: 2,
              transformOrigin: "left center",
              transform: vis ? "scaleX(1)" : "scaleX(0)",
              transition: `transform 0.38s cubic-bezier(0.16,1,0.3,1) ${i * 0.08}s`,
              boxShadow: vis ? `0 0 8px ${color}55` : "none",
            }}
          />
        </div>
      ))}
      {label && (
        <span
          className="font-alumni-sans text-[10px] text-f1-steel-35 uppercase tracking-[2.5px] ml-3 whitespace-nowrap"
          style={{
            opacity: vis ? 1 : 0,
            transition: "opacity 0.35s ease 0.4s",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

/* ==================== Slash Divider ==================== */
function SlashDivider() {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: 40,
        margin: "2px 0",
        overflow: "hidden",
      }}
    >
      {/* ==================== Background Gradient ==================== */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(105deg, var(--color-f1-red-06) 0%, transparent 55%)",
        }}
      />

      {/* ==================== Main Horizontal Rule ==================== */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          height: 1,
          background:
            "linear-gradient(90deg, var(--color-f1-red) 0%, var(--color-f1-red-45) 20%, var(--color-f1-steel-12) 60%, transparent 100%)",
          transform: "translateY(-50%)",
        }}
      />

      {/* ==================== Diagonal Slash Marks ==================== */}
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${6 + i * 9}px`,
            width: "1px",
            background: `rgba(216,43,13,${0.35 - i * 0.07})`,
            transform: "skewX(-22deg)",
            transformOrigin: "bottom",
          }}
        />
      ))}

      {/* ==================== Right Fade Line ==================== */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          right: 0,
          width: "40%",
          height: 1,
          background: "linear-gradient(90deg, transparent, var(--color-f1-steel-08))",
          transform: "translateY(-50%)",
        }}
      />
    </div>
  );
}

const DATA_ITEMS = [
  { text: "THR 98%", color: "var(--color-f1-red)" },
  { text: "BRK 0%", color: "var(--color-f1-steel)" },
  { text: "RPM 12,850", color: "var(--color-f1-lav)" },
  { text: "GEAR 7", color: "var(--color-f1-red)" },
  { text: "SPD 318 KM/H", color: "var(--color-f1-steel)" },
  { text: "ERS 98%", color: "var(--color-f1-lav)" },
  { text: "DRS OPEN", color: "var(--color-f1-green)" },
  { text: "LAP 24/57", color: "var(--color-f1-red)" },
  { text: "GAP +2.341", color: "var(--color-f1-steel)" },
  { text: "TYRE M 18L", color: "var(--color-f1-lav)" },
  { text: "FUEL 42.1KG", color: "var(--color-f1-red)" },
  { text: "AIR 22°C", color: "var(--color-f1-steel)" },
];

/* ==================== Data Divider ==================== */
function DataDivider() {
  // Double the items for seamless loop
  const items = [...DATA_ITEMS, ...DATA_ITEMS];

  return (
    <div
      style={{
        overflow: "hidden",
        borderTop: "1px solid var(--color-f1-steel-12)",
        borderBottom: "1px solid var(--color-f1-steel-08)",
        padding: "7px 0",
        background: "rgba(6,8,9,0.5)",
        margin: "4px 0",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 36,
          animation: "data-scroll 22s linear infinite",
          whiteSpace: "nowrap",
          willChange: "transform",
        }}
      >
        {items.map((item, i) => (
          <span
            key={i}
            className="font-zen-dots text-[9px] uppercase tracking-[2px] opacity-55 shrink-0"
            style={{ color: item.color }}
          >
            {item.text}
          </span>
        ))}
      </div>

      <style>{`
        @keyframes data-scroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}

/* ==================== Section Divider ==================== */
export default function SectionDivider({
  variant = "sector",
  className = "",
  label,
}: SectionDividerProps) {
  return (
    <div className={className}>
      {variant === "sector" && <SectorDivider label={label} />}
      {variant === "slash" && <SlashDivider />}
      {variant === "data" && <DataDivider />}
    </div>
  );
}
