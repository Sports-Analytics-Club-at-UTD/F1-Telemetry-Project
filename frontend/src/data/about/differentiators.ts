import { RED, STEEL, LAVENDER } from "@/components/layout";

export type Differentiator = {
  title: string;
  desc: string;
  color: string;
};

export const DIFFERENTIATORS: Differentiator[] = [
  {
    title: "Predictions, Not Just Stats",
    desc: "Most F1 platforms tell you what happened. TrackSense tells you what will: thousands of stochastic simulations per race weekend with full ML confidence intervals on every outcome.",
    color: RED,
  },
  {
    title: "F1-Native ELO Rating",
    desc: "Generic sports ELO breaks in F1. Ours is rebuilt from the ground up; accounting for teammate differentials, grid penalties, qualifying pace and wet-weather conditions.",
    color: STEEL,
  },
  {
    title: "Real Telemetry Pipeline",
    desc: "We process raw FastF1 telemetry: sector times, tyre compound laps and DRS zones; not just the race-result summaries the FIA publishes publicly.",
    color: LAVENDER,
  },
  {
    title: "Academic & Open",
    desc: "Built at UT Dallas with clean API boundaries and documented integration points: designed to be extended by the community, not locked behind a paywall.",
    color: "var(--color-f1-egg)",
  },
  {
    title: "ML Based Analytics",
    desc: "Predictions and insights are powered by machine learning models trained on telemetry, race, and environmental variables rather than static heuristics.",
    color: STEEL,
  },
  {
    title: "Betting Decision Support",
    desc: "Probability driven what-if projections can be used as an informed assistant layer for gambling related decision making; not as guaranteed outcomes.",
    color: LAVENDER,
  },
];
