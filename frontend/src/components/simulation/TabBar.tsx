"use client";

export type SimulationTabId = "simulation" | "whatif";

/* ==================== Tab Bar ==================== */
export function TabBar({
  activeTab,
  setActiveTab,
}: {
  activeTab: SimulationTabId;
  setActiveTab: (tab: SimulationTabId) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {[
        { id: "simulation" as const, icon: "fa-solid fa-play", label: "Race Simulation" },
        { id: "whatif" as const, icon: "fa-solid fa-dice", label: "What If Scenarios" },
      ].map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setActiveTab(tab.id)}
          className="flex items-center gap-2 py-2 px-5 rounded-lg font-alumni-sans text-[14px] font-semibold transition-all duration-150 border-none"
          style={{
            background: activeTab === tab.id ? "var(--color-red)" : "var(--color-steel-08)",
            color: activeTab === tab.id ? "var(--color-egg)" : "var(--color-lav-60)",
          }}
        >
          <i className={tab.icon + " text-[13px]"} />
          {tab.label}
        </button>
      ))}
      <div className="ml-auto font-alumni-sans text-[12px] text-slate flex items-center gap-2">
        <i className="fa-solid fa-diagram-project text-lav" />
        Powered by FastF1 + Simulation Engine
      </div>
    </div>
  );
}
