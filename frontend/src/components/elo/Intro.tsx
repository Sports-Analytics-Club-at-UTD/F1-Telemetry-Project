"use client";

import { PageHero } from "@/components/shared/PageHero";

export type EloView = "rankings" | "method";

const TABS: { id: EloView; label: string; watermark: string }[] = [
  { id: "rankings", label: "Rankings", watermark: "Ratings" },
  { id: "method", label: "How it works", watermark: "Formula" },
];

/* ==================== Intro ==================== */
export function Intro({ view, onViewChange }: { view: EloView; onViewChange: (view: EloView) => void }) {
  return <PageHero title="ELO" tabs={TABS} active={view} onChange={onViewChange} />;
}
