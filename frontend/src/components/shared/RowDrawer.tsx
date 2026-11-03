"use client";

import { useState, type ReactNode } from "react";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Row Drawer ==================== */
export function RowDrawer<T>({ item, children }: { item: T | null; children: (item: T) => ReactNode }) {
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  const open = item !== null;

  return (
    <div
      data-row-drawer={open || undefined}
      className="grid"
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transition: `grid-template-rows 0.6s ${EASE}, opacity 0.45s ease`,
      }}
      onTransitionEnd={(e) => {
        if (!open && e.propertyName === "grid-template-rows") setShown(null);
      }}
    >
      <div className="min-h-0 overflow-hidden">{shown && <div className="pt-3">{children(shown)}</div>}</div>
    </div>
  );
}
