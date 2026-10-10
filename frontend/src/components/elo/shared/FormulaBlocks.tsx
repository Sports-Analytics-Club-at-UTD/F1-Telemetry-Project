"use client";

/* ==================== Formula Var ==================== */
export function FormulaVar({
  children,
  color = "var(--color-f1-lav)",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <span
      className="font-zen-dots text-[20px] inline-block leading-[1.8] rounded px-[7px] py-px"
      style={{
        color,
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 20%, transparent)`,
      }}
    >
      {children}
    </span>
  );
}

/* ==================== Formula Card ==================== */
export function FormulaCard({
  label,
  expr,
  desc,
}: {
  label: string;
  expr: React.ReactNode;
  desc: string;
}) {
  return (
    <div className="rounded-[10px] border border-f1-steel-15 bg-f1-black-50 px-[18px] py-3.5">
      <p className="font-alumni-sans text-[18px] text-f1-slate uppercase tracking-[1.5px] m-0 mb-1.5">
        {label}
      </p>
      <div className="font-alumni-sans text-[20px] text-f1-egg mb-2">{expr}</div>
      <p className="font-alumni-sans text-[15px] text-f1-lav m-0 leading-[1.55]">{desc}</p>
    </div>
  );
}
