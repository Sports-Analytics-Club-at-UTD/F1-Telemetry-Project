"use client";

/* ==================== Coming Soon ==================== */
export function ComingSoon() {
  return (
    <>
      <div
        className="mt-8 rounded-xl p-16 flex flex-col items-center justify-center text-center"
        style={{
          background:
            "linear-gradient(135deg, var(--color-f1-muted) 0%, var(--color-f1-steel-05) 50%, var(--color-f1-muted) 100%)",
          border: "1px solid var(--color-f1-steel-15)",
          minHeight: 400,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "var(--color-f1-red-10)",
            border: "1px solid var(--color-f1-red-35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              border: "2px solid var(--color-f1-red)",
              borderTopColor: "transparent",
              animation: "spin 1s linear infinite",
            }}
          />
        </div>

        <p className="font-alumni-sans text-[11px] tracking-[4px] uppercase text-f1-red mb-3">
          Work in Progress
        </p>
        <h2 className="font-zen-dots text-[26px] text-white font-normal mb-3 leading-tight">
          Stats Coming Soon
        </h2>
        <p className="font-alumni-sans text-[15px] text-f1-slate max-w-md leading-relaxed">
          Season statistics, driver telemetry breakdowns, reliability data, and ML model performance
          metrics are currently being integrated.
        </p>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
