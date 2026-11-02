"use client";

import { useEffect } from "react";

const EASE = "cubic-bezier(0.16,1,0.3,1)";
// The drawer hangs below the 64px top bar and covers the page's 52px right gutter
const BAR_H = 64;
export const DRAWER_W = 640;
export const DRAWER_INSET = DRAWER_W - 52;

/* ==================== Side Drawer ==================== */
// Render beside a stage on z 85, the title area blurs and the stage stays sharp
export function SideDrawer({ open, color, onClose, width = DRAWER_W, dim = true, children }: { open: boolean; color: string; onClose: () => void; width?: number; dim?: boolean; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {/* ==================== Backdrop ==================== */}
      {/* dim={false} leaves the page clear and usable behind the drawer */}
      {dim && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-x-0 bottom-0 z-[80] bg-carbon/45 backdrop-blur-[5px]"
          style={{
            top: BAR_H,
            opacity: open ? 1 : 0,
            pointerEvents: open ? "auto" : "none",
            transition: "opacity 0.5s ease",
          }}
        />
      )}

      {/* ==================== Panel ==================== */}
      <aside
        aria-hidden={!open}
        className="fixed right-0 bottom-0 z-[90] flex flex-col overflow-hidden border-l border-line bg-carbon/95 shadow-[-30px_0_80px_rgba(0,0,0,0.6)] backdrop-blur-xl"
        style={{
          top: BAR_H,
          width: `min(${width}px, 100vw)`,
          opacity: open ? 1 : 0,
          translate: open ? "0 0" : "48px 0",
          pointerEvents: open ? "auto" : "none",
          transition: `opacity 0.4s ease, translate 0.6s ${EASE}`,
        }}
      >
        <span
          className="absolute left-0 top-0 w-[2px]"
          style={{ background: color, height: open ? "100%" : "0%", transition: `height 0.9s ${EASE}` }}
        />
        {children}
      </aside>
    </>
  );
}

/* ==================== Stage Dim ==================== */
export function StageDim({ on }: { on: boolean }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-carbon/20"
      style={{ opacity: on ? 1 : 0, transition: "opacity 0.5s ease" }}
    />
  );
}
