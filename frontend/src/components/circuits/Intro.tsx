"use client";

import { PageHero } from "@/components/shared/PageHero";
import type { Series } from "@/data/drivers/types";

const SERIES_TABS: { id: Series; label: string; watermark: string }[] = [
  { id: "f1", label: "Formula 1", watermark: "Circuits" },
  { id: "f1academy", label: "F1 Academy", watermark: "Academy" },
];

/* ==================== Intro ==================== */
export function Intro({ series, onSeriesChange }: { series: Series; onSeriesChange: (series: Series) => void }) {
  return <PageHero title="Circuits" tabs={SERIES_TABS} active={series} onChange={onSeriesChange} />;
}
