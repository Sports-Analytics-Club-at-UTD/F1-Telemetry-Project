/* ==================== Team Cars ==================== */
export type TeamCar = {
  chassis: string;
  powerUnit: string;
  maker: string;
  works: boolean;
  prev: { chassis: string; powerUnit: string } | null;
};

export const TEAM_CARS: Record<string, TeamCar> = {
  Mercedes: {
    chassis: "W17",
    powerUnit: "Mercedes",
    maker: "Mercedes",
    works: true,
    prev: { chassis: "W16", powerUnit: "Mercedes" },
  },
  Ferrari: {
    chassis: "SF-26",
    powerUnit: "Ferrari",
    maker: "Ferrari",
    works: true,
    prev: { chassis: "SF-25", powerUnit: "Ferrari" },
  },
  McLaren: {
    chassis: "MCL40",
    powerUnit: "Mercedes",
    maker: "Mercedes",
    works: false,
    prev: { chassis: "MCL39", powerUnit: "Mercedes" },
  },
  "Red Bull Racing": {
    chassis: "RB22",
    powerUnit: "Red Bull Ford",
    maker: "Red Bull Powertrains",
    works: true,
    prev: { chassis: "RB21", powerUnit: "Honda RBPT" },
  },
  Alpine: {
    chassis: "A526",
    powerUnit: "Mercedes",
    maker: "Mercedes",
    works: false,
    prev: { chassis: "A525", powerUnit: "Renault" },
  },
  "Racing Bulls": {
    chassis: "VCARB 03",
    powerUnit: "Red Bull Ford",
    maker: "Red Bull Powertrains",
    works: false,
    prev: { chassis: "VCARB 02", powerUnit: "Honda RBPT" },
  },
  "Haas F1 Team": {
    chassis: "VF-26",
    powerUnit: "Ferrari",
    maker: "Ferrari",
    works: false,
    prev: { chassis: "VF-25", powerUnit: "Ferrari" },
  },
  Williams: {
    chassis: "FW48",
    powerUnit: "Mercedes",
    maker: "Mercedes",
    works: false,
    prev: { chassis: "FW47", powerUnit: "Mercedes" },
  },
  Audi: {
    chassis: "R26",
    powerUnit: "Audi",
    maker: "Audi",
    works: true,
    prev: { chassis: "Sauber C45", powerUnit: "Ferrari" },
  },
  "Aston Martin": {
    chassis: "AMR26",
    powerUnit: "Honda",
    maker: "Honda",
    works: true,
    prev: { chassis: "AMR25", powerUnit: "Mercedes" },
  },
  Cadillac: { chassis: "MAC-26", powerUnit: "Ferrari", maker: "Ferrari", works: false, prev: null },
};

export type Season = 2025 | 2026;

/* ==================== Demos ==================== */
export type CarDemo =
  | { kind: "flap"; wing: "front" | "rear" }
  | { kind: "bars"; bars: { label: string; then: number; now: number; unit: string }[] }
  | { kind: "size" }
  | { kind: "tyre" };

export type CarSpec = { label: string; then: string; now: string; note?: string };

type SeasonStory = (team: string, car: TeamCar) => { body: string[]; caption: string };

export type CarPart = {
  id: string;
  label: string;
  at: [number, number];
  demo?: CarDemo;
  then: SeasonStory;
  now: SeasonStory;
  specs: CarSpec[];
};

const prevName = (car: TeamCar) => car.prev?.chassis ?? "2025 car";

/* ==================== Car Parts ==================== */
export const CAR_PARTS: CarPart[] = [
  {
    id: "front-wing",
    label: "Front wing",
    at: [0.955, 0.8],
    demo: { kind: "flap", wing: "front" },
    then: (team, car) => ({
      body: [
        `On the ${prevName(car)} the front wing was fixed once the car left the garage. Mechanics could only change the flap angle during a pit stop, to fix balance or make up for tyre wear.`,
        `${team} shaped it to push air around the front tyres and feed the big underfloor tunnels, which made most of the car's downforce.`,
      ],
      caption: "Fixed for the whole lap. Flap changes only in the pits.",
    }),
    now: (team, car) => ({
      body: [
        `The ${car.chassis}'s front wing moves. On the straights the flaps flatten to cut drag, and in the braking zone they snap back for grip. That switch happens on every straight, for every car.`,
        `Both wings switch together, so ${team} has to keep the balance the same in both modes. Otherwise the car would understeer or snap out of line when the wings close.`,
      ],
      caption: "Corner mode for grip, straight mode for speed.",
    }),
    specs: [
      { label: "Movable on track", then: "No", now: "Yes", note: "Switches with the rear wing" },
      { label: "Car width", then: "2,000 mm", now: "1,900 mm", note: "Narrower car, narrower wing" },
    ],
  },
  {
    id: "suspension",
    label: "Suspension",
    at: [0.73, 0.52],
    demo: { kind: "size" },
    then: (team, car) => ({
      body: [
        `The ${prevName(car)} ran very stiff suspension. The ground-effect floor only worked when it sat millimetres from the road, so the car bounced over kerbs and the drivers felt every bump.`,
        `${team} spent years taming porpoising, the bouncing on straights when the floor's airflow stalled and recovered.`,
      ],
      caption: "Longer and wider: 3,600 mm wheelbase, 2,000 mm width.",
    }),
    now: (team, car) => ({
      body: [
        `The 2026 car is shorter and narrower, and its flatter floor is less sensitive to ride height. That lets ${team} run the ${car.chassis} a little softer, so it can ride the kerbs instead of fighting them.`,
        `The front suspension still sets how the car turns in. Pushrod or pullrod, every layout is a trade between mechanical grip and clean airflow.`,
      ],
      caption: "Shorter and narrower: 3,400 mm wheelbase, 1,900 mm width.",
    }),
    specs: [
      { label: "Maximum wheelbase", then: "3,600 mm", now: "3,400 mm" },
      { label: "Maximum width", then: "2,000 mm", now: "1,900 mm" },
    ],
  },
  {
    id: "brakes",
    label: "Brakes",
    at: [0.81, 0.66],
    then: (team, car) => ({
      body: [
        `Carbon discs on the ${prevName(car)} glowed above 1,000°C into heavy stops. At the rear, the electric motor already harvested some energy under braking, so brake-by-wire blended the two.`,
        `The MGU-K's 120 kW limit meant the discs still did most of the work.`,
      ],
      caption: "A close-up of the brake area.",
    }),
    now: (team, car) => ({
      body: [
        `With an electric motor nearly three times stronger, the rear of the ${car.chassis} recovers far more energy every time it brakes. That changes how the rear brakes feel to the driver.`,
        `${team}'s brake-by-wire has to share the work between the discs and the motor without the driver noticing. If the blend is off, the rear locks up or the car runs wide.`,
      ],
      caption: "A close-up of the brake area.",
    }),
    specs: [
      { label: "Disc temperature", then: "1,000°C+", now: "1,000°C+" },
      { label: "Motor braking power", then: "120 kW", now: "350 kW", note: "Energy recovered at the rear" },
    ],
  },
  {
    id: "chassis",
    label: "Chassis & halo",
    at: [0.585, 0.3],
    demo: { kind: "size" },
    then: (team, car) => ({
      body: [
        `The carbon-fibre monocoque is the driver's survival cell, and everything else on the ${prevName(car)} bolted to it. The halo sat above the cockpit, as it has since 2018.`,
        `At 800 kg minimum, the 2025 cars were the heaviest Formula 1 had built, and ${team} fought to get down to the limit.`,
      ],
      caption: "The 2025 footprint.",
    }),
    now: (team, car) => ({
      body: [
        `The ${car.chassis}'s monocoque is smaller and has to be about 30 kg lighter. It still has to pass tougher crash tests and carry stronger roll and side protection.`,
        `Saving weight with a bigger battery on board is one of the hardest jobs ${team}'s designers have.`,
      ],
      caption: "The 2026 footprint: shorter, narrower and lighter.",
    }),
    specs: [
      { label: "Minimum weight", then: "800 kg", now: "768 kg", note: "With the driver, without fuel" },
      { label: "Cockpit protection", then: "Halo", now: "Halo" },
    ],
  },
  {
    id: "sidepods",
    label: "Sidepods & cooling",
    at: [0.5, 0.62],
    then: (team, car) => ({
      body: [
        `The ${prevName(car)}'s sidepods were shaped as much for airflow as for cooling. ${team} carved them to send air down onto the floor and towards the rear.`,
        `The hybrid system was small, so most of the cooling went to the combustion engine.`,
      ],
      caption: "A close-up of the sidepod and its inlet.",
    }),
    now: (team, car) => ({
      body: [
        `With about half the power now electric, the battery and inverters on the ${car.chassis} produce far more heat than before. ${team} has to fit more cooling into a smaller car.`,
        `Bigger inlets cool better but add drag, so sidepod shape is again one of the most visible differences between teams.`,
      ],
      caption: "A close-up of the sidepod and its inlet.",
    }),
    specs: [{ label: "Power from electricity", then: "~20%", now: "~50%", note: "More heat to remove" }],
  },
  {
    id: "fuel",
    label: "Fuel system",
    at: [0.45, 0.47],
    demo: {
      kind: "bars",
      bars: [{ label: "Sustainable share of fuel", then: 10, now: 100, unit: "%" }],
    },
    then: (team, car) => ({
      body: [
        `Behind the driver of the ${prevName(car)} sat a puncture-proof fuel cell filled with E10, a fuel with 10% sustainable ethanol.`,
        `The rules capped how fast fuel could flow into the engine at 100 kg per hour.`,
      ],
      caption: "E10: one tenth of the fuel came from sustainable sources.",
    }),
    now: (team, car) => ({
      body: [
        `From 2026 every team runs 100% sustainable fuel, made without new fossil carbon. ${team}'s fuel is matched to the ${car.powerUnit} power unit.`,
        `The limit is now on the energy the fuel delivers per hour, not its mass, so making fuel that burns efficiently is part of the competition.`,
      ],
      caption: "Every drop is now sustainable.",
    }),
    specs: [
      { label: "Sustainable fuel", then: "10%", now: "100%" },
      { label: "Flow limit", then: "100 kg/h", now: "3,000 MJ/h", note: "Now limited by energy, not mass" },
    ],
  },
  {
    id: "battery",
    label: "Energy recovery",
    at: [0.47, 0.83],
    demo: {
      kind: "bars",
      bars: [{ label: "MGU-K peak power", then: 120, now: 350, unit: "kW" }],
    },
    then: (team, car) => ({
      body: [
        `The ${prevName(car)} harvested energy two ways: the MGU-K under braking, and the MGU-H from the turbo's exhaust heat. It all went into a small battery under the fuel cell.`,
        `Drivers attacked with DRS, an opening rear wing they could use when within one second of the car ahead.`,
      ],
      caption: "MGU-K limited to 120 kW.",
    }),
    now: (team, car) => ({
      body: [
        `The MGU-H is gone and the MGU-K is almost three times as strong. ${team} decides where on each lap the ${car.chassis} harvests energy and where it spends it.`,
        `Overtake mode replaces DRS: a driver close to the car ahead gets extra electric power to attack.`,
      ],
      caption: "MGU-K now delivers up to 350 kW.",
    }),
    specs: [
      { label: "MGU-K peak power", then: "120 kW", now: "350 kW" },
      { label: "Attack aid", then: "DRS", now: "Overtake mode" },
    ],
  },
  {
    id: "power-unit",
    label: "Power unit",
    at: [0.34, 0.44],
    demo: {
      kind: "bars",
      bars: [
        { label: "Combustion engine", then: 550, now: 400, unit: "kW" },
        { label: "Electric motor", then: 120, now: 350, unit: "kW" },
      ],
    },
    then: (team, car) => ({
      body: [
        `The ${prevName(car)} ran a ${car.prev?.powerUnit ?? car.powerUnit} power unit: a 1.6-litre turbo V6 with two electric motors, the MGU-K and the MGU-H.`,
        `About four fifths of the car's power came from the combustion engine.`,
      ],
      caption: "Mostly combustion: about 80% of the power.",
    }),
    now: (team, car) => ({
      body: [
        car.works
          ? `${team} builds its own power unit for the ${car.chassis}: a 1.6-litre turbo V6 paired with a much stronger electric motor. The MGU-H is gone.`
          : `The ${car.chassis} runs a customer ${car.powerUnit} power unit built by ${car.maker}: a 1.6-litre turbo V6 paired with a much stronger electric motor. The MGU-H is gone.`,
        car.prev && car.prev.powerUnit !== car.powerUnit
          ? `It is a new partnership: in 2025 ${team} ran ${car.prev.powerUnit} power. Roughly half the total power now comes from the battery.`
          : `Roughly half the total power now comes from the battery, so energy management matters as much as horsepower.`,
      ],
      caption: "Close to a 50 / 50 split between combustion and electric power.",
    }),
    specs: [
      { label: "Engine", then: "1.6 L V6 turbo", now: "1.6 L V6 turbo" },
      { label: "MGU-H", then: "Yes", now: "Removed", note: "Simpler and cheaper to build" },
    ],
  },
  {
    id: "floor",
    label: "Floor & diffuser",
    at: [0.3, 0.9],
    demo: {
      kind: "bars",
      bars: [
        { label: "Downforce", then: 100, now: 70, unit: "%" },
        { label: "Drag", then: 100, now: 45, unit: "%" },
      ],
    },
    then: (team, car) => ({
      body: [
        `The ${prevName(car)}'s floor had deep venturi tunnels that sucked the car to the road. That ground effect made most of its downforce.`,
        `It was very sensitive to ride height, and ${team} had to run the car stiff and low to keep it working.`,
      ],
      caption: "Full ground effect. 2025 is the baseline.",
    }),
    now: (team, car) => ({
      body: [
        `The 2026 rules flatten much of the floor and shrink the diffuser. The car makes less downforce and much less drag, so it can follow another car more closely.`,
        `${team} still hunts for every gram of downforce in the ${car.chassis}'s floor edges.`,
      ],
      caption: "About 30% less downforce and 55% less drag than 2025.",
    }),
    specs: [
      { label: "Downforce vs 2025", then: "Baseline", now: "~−30%" },
      { label: "Drag vs 2025", then: "Baseline", now: "~−55%" },
    ],
  },
  {
    id: "gearbox",
    label: "Gearbox",
    at: [0.235, 0.6],
    then: (team, car) => ({
      body: [
        `The ${prevName(car)} used an eight-speed seamless gearbox that shifted in milliseconds with no break in power.`,
        `Its casing also carried the rear suspension and the crash structure, so ${team} treated it as part of the car's structure as well as its drivetrain.`,
      ],
      caption: "A close-up of the gearbox and rear end.",
    }),
    now: (team, car) => ({
      body: [
        `The ${car.chassis} keeps eight seamless gears, but they now handle far more electric power from the motor alongside the engine.`,
        `${team} has to package the gearbox around a smaller rear end while it still carries the suspension and crash loads.`,
      ],
      caption: "A close-up of the gearbox and rear end.",
    }),
    specs: [
      { label: "Gears", then: "8 + R", now: "8 + R" },
      { label: "Shift", then: "Seamless", now: "Seamless" },
    ],
  },
  {
    id: "tyres",
    label: "Tyres",
    at: [0.14, 0.66],
    demo: { kind: "tyre" },
    then: (team, car) => ({
      body: [
        `Pirelli's 18-inch tyres on the ${prevName(car)} were wide and heavy, to suit a heavy car.`,
        `${team}'s engineers managed their temperature lap by lap: a tyre that is too cold or too hot loses grip fast.`,
      ],
      caption: "Fronts 305 mm wide, rears 405 mm.",
    }),
    now: (team) => ({
      body: [
        `The 2026 tyres keep 18-inch rims but are narrower, to suit the lighter car.`,
        `Narrower tyres mean less mechanical grip and less drag, so ${team} has to find that grip somewhere else.`,
      ],
      caption: "25 mm narrower at the front, 30 mm at the rear.",
    }),
    specs: [
      { label: "Front tyre width", then: "305 mm", now: "280 mm" },
      { label: "Rear tyre width", then: "405 mm", now: "375 mm" },
    ],
  },
  {
    id: "rear-wing",
    label: "Rear wing",
    at: [0.075, 0.27],
    demo: { kind: "flap", wing: "rear" },
    then: (team, car) => ({
      body: [
        `The ${prevName(car)}'s rear wing had one trick: DRS. In set zones, a driver within a second of the car ahead could open the flap to drop drag and attack.`,
        `Everywhere else it stayed closed, pressing the rear of the car down. ${team} set the wing level for each track.`,
      ],
      caption: "DRS opens only in set zones, when within one second of the car ahead.",
    }),
    now: (team, car) => ({
      body: [
        `In 2026 the rear wing opens on every straight for every car, working together with the front wing. DRS is gone.`,
        `${team} balances the ${car.chassis}'s wings against the floor so the car stays stable each time they close for a corner.`,
      ],
      caption: "Opens on every straight, closes for every corner.",
    }),
    specs: [
      { label: "Opens", then: "DRS zones only", now: "Every straight" },
      { label: "Works with", then: "Rear only", now: "Front wing too" },
    ],
  },
];
