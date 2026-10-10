import { RED, STEEL, LAVENDER } from "@/components/layout";

export type TechItem = {
  name: string;
  desc: string;
};

export type TechColumn = {
  label: string;
  color: string;
  items: TechItem[];
};

export const TECH_COLS: TechColumn[] = [
  {
    label: "Frontend",
    color: STEEL,
    items: [
      { name: "React", desc: "Component-based UI framework" },
      { name: "TypeScript", desc: "Type-safe JavaScript superset" },
      { name: "Next.JS", desc: "React framework for app architecture" },
      { name: "Tailwind CSS", desc: "Utility-first styling system" },
      { name: "Vite", desc: "Fast build tool and dev server" },
      { name: "Recharts", desc: "Composable data chart library" },
    ],
  },
  {
    label: "Backend",
    color: RED,
    items: [
      { name: "FastAPI", desc: "High-performance Python API framework" },
      { name: "Python", desc: "Core backend runtime language" },
      { name: "F1 API", desc: "Supplementary race and session data source" },
      { name: "Open Meteo", desc: "Weather feed for race condition modeling" },
      { name: "FastF1", desc: "Official F1 telemetry data ingestion" },
      { name: "Redis", desc: "Caching and session storage" },
    ],
  },
  {
    label: "AI/ML",
    color: LAVENDER,
    items: [
      { name: "scikit-learn", desc: "ML model training and evaluation" },
      { name: "Gradient Boost", desc: "Race outcome prediction engine" },
      { name: "XGBoost", desc: "Primary gradient boosting implementation" },
      { name: "Optuna", desc: "Automated hyperparameter optimization" },
      { name: "Simulation Engine", desc: "Multi-parameter stochastic race sims" },
      { name: "Custom ELO", desc: "F1-adapted driver rating system" },
    ],
  },
];
