import { RED, STEEL, LAVENDER } from "@/components/layout";

export type ImpactStat = {
  value: number;
  suffix: string;
  label: string;
  accent: string;
  bg: string;
  decimals: number;
  why: string;
};

export const IMPACT_STATS: ImpactStat[] = [
  {
    value: 91.8,
    suffix: "%",
    label: "Prediction Accuracy",
    accent: RED,
    bg: "var(--color-f1-red-10)",
    decimals: 1,
    why: "When every race matters, you need predictions you can actually trust. Our model gives you that — not a gut feeling, a probability.",
  },
  {
    value: 1.2,
    suffix: "M",
    label: "Data Points Ingested",
    accent: STEEL,
    bg: "var(--color-f1-steel-08)",
    decimals: 1,
    why: "Most F1 apps show you the headline. We built the pipeline that processes what sits behind it — raw telemetry the highlights never show.",
  },
  {
    value: 10,
    suffix: "K",
    label: "Simulations / Race",
    accent: LAVENDER,
    bg: "var(--color-f1-lav-08)",
    decimals: 0,
    why: "We don't predict one future — we simulate thousands of scenarios and surface the most probable one. One number hides the real story.",
  },
  {
    value: 24,
    suffix: "",
    label: "Circuits Tracked",
    accent: "var(--color-f1-egg)",
    bg: "var(--color-f1-egg-06)",
    decimals: 0,
    why: "Circuit DNA matters. Monaco will never produce the same race as Monza. We model the personality of all 24 circuits individually.",
  },
];
