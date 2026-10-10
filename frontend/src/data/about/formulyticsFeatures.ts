
export type FormulyticsFeature = {
  title: string;
  desc: string;
};

export const FORMULYTICS_FEATURES: FormulyticsFeature[] = [
  {
    title: "Custom ELO System",
    desc: "An ELO algorithm re-engineered for F1: it accounts for teammate differentials, grid penalties, qualifying pace and wet-weather performance weighting — things generic sports ratings ignore entirely.",
  },
  {
    title: "Simulation Engine",
    desc: "Race outcomes derived from thousands of stochastic simulations across multiple race parameters. Output is a full probability distribution, not a single-point prediction.",
  },
  {
    title: "ML Prediction Layer",
    desc: "Gradient-boosted models trained on 5 seasons of FastF1 telemetry data. Features include sector times, tyre degradation curves and safety car probability.",
  },
  {
    title: "Telemetry Processing",
    desc: "A real-time FastF1 ingestion pipeline that normalises multi-session data into comparable performance indices across every circuit and session type.",
  },
];
