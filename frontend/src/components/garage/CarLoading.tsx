import { MONO_LABEL } from "@/components/layout";

/* ==================== Car Loading ==================== */
export function CarLoading({ show, name }: { show: boolean; name: string }) {
  return (
    <div
      aria-hidden={!show}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3"
      style={{ opacity: show ? 1 : 0, transition: "opacity 0.35s ease" }}
    >
      <span className="h-[2px] w-40 overflow-hidden bg-line">
        <span className="block h-full w-1/3 animate-[loading-bar_1.1s_ease-in-out_infinite] bg-red" />
      </span>
      <span className={MONO_LABEL}>Loading {name}</span>
    </div>
  );
}
