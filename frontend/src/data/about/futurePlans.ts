
export type FuturePlan = {
  title: string;
  desc: string;
};

export const FUTURE_PLANS: FuturePlan[] = [
  {
    title: "Live Race Feed",
    desc: "Real-time lap data and position updates streamed during race weekends, giving you a live analytics view as the race unfolds lap by lap.",
  },
  {
    title: "Strategy Simulator",
    desc: "An interactive pit stop and tyre strategy tool: build your own race strategy and see the predicted outcome across thousands of simulated scenarios.",
  },
  {
    title: "Mobile Layout",
    desc: "A responsive design pass optimised for tablet and phone; so you can follow the analytics from the grandstands on race day.",
  },
  {
    title: "Open Source Release",
    desc: "A public GitHub release with full documentation for the data pipeline and ML model architecture: for the F1 data science community to build on.",
  },
  {
    title: "Added variables for higher model performance",
    desc: "Expand the feature set with richer circuit, stint and reliability variables to increase model signal and reduce error.",
  },
  {
    title: "Strategy, weather and potential wreck what-if modelling",
    desc: "Simulate what-if race branches by combining pit strategy options, weather shifts and incident probability.",
  },
  {
    title: "Ensemble model architecture",
    desc: "Blend different predictive models into an ensemble to improve robustness across varying circuits and race conditions.",
  },
  {
    title: "Qualifying Prediction",
    desc: "Qualifying position predictions derived from sector time models and historical circuit performance, giving you a projected grid before a single lap is run.",
  },
];
