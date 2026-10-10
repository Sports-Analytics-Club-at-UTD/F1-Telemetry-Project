import { RED, STEEL, LAVENDER } from "@/components/layout";

export type ModelMetric = {
  label: string;
  num: number;
  suffix: string;
  sub: string;
  color: string;
  decimals: number;
};

export const MODEL_METRICS: ModelMetric[] = [
  {
    label: "RMSE Performance",
    num: 1.889,
    suffix: "s",
    sub: "cross validated error across race outcome targets",
    color: RED,
    decimals: 3,
  },
  {
    label: "Variables Trained On",
    num: 42,
    suffix: "",
    sub: "telemetry, weather, tyre, pace, incidents and track features",
    color: STEEL,
    decimals: 0,
  },
  {
    label: "Model Trials",
    num: 320,
    suffix: "",
    sub: "Optuna driven hyperparameter optimization runs",
    color: LAVENDER,
    decimals: 0,
  },
  {
    label: "Primary Technique",
    num: 1,
    suffix: "",
    sub: "XGBoost gradient boosting with time aware validation",
    color: "var(--color-f1-egg)",
    decimals: 0,
  },
];
