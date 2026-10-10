import { SLATE } from "@/components/layout";
export interface ConstructorStanding {
  rank: number;
  name: string;
  points: number;
  wins: number;
  eloRating: number;
}

export const MOCK_CONSTRUCTORS: ConstructorStanding[] = [
  { rank: 1, name: "Mercedes", points: 262, wins: 0, eloRating: 0 },
  { rank: 2, name: "Ferrari", points: 190, wins: 0, eloRating: 0 },
  { rank: 3, name: "McLaren", points: 141, wins: 0, eloRating: 0 },
  { rank: 4, name: "Red Bull Racing", points: 89, wins: 0, eloRating: 0 },
  { rank: 5, name: "Alpine", points: 57, wins: 0, eloRating: 0 },
  { rank: 6, name: "Racing Bulls", points: 41, wins: 0, eloRating: 0 },
  { rank: 7, name: "Haas F1 Team", points: 21, wins: 0, eloRating: 0 },
  { rank: 8, name: "Williams", points: 11, wins: 0, eloRating: 0 },
  { rank: 9, name: "Audi", points: 2, wins: 0, eloRating: 0 },
  { rank: 10, name: "Aston Martin", points: 1, wins: 0, eloRating: 0 },
  { rank: 11, name: "Cadillac", points: 0, wins: 0, eloRating: 0 },
];

export type TeamDetails = {
  color: string;
  lightColor: string;
  teamId: string;
  drivers: [string, string];
  base: string;
  championships: number;
  engine: string;
  principal: string;
};

export const TEAM_DETAILS: Record<string, TeamDetails> = {
  "Red Bull Racing": {
    color: "#1e41ff",
    lightColor: "#4a6aff",
    teamId: "2026redbullracing",
    drivers: ["Max Verstappen", "Sergio Perez"],
    base: "Milton Keynes, UK",
    championships: 6,
    engine: "Honda RBPT",
    principal: "Christian Horner",
  },
  McLaren: {
    color: "#ff8700",
    lightColor: "#ffaa44",
    teamId: "2026mclaren",
    drivers: ["Lando Norris", "Oscar Piastri"],
    base: "Woking, UK",
    championships: 8,
    engine: "Mercedes",
    principal: "Andrea Stella",
  },
  Ferrari: {
    color: "#dc0000",
    lightColor: "#ff3333",
    teamId: "2026ferrari",
    drivers: ["Charles Leclerc", "Lewis Hamilton"],
    base: "Maranello, Italy",
    championships: 16,
    engine: "Ferrari",
    principal: "Frédéric Vasseur",
  },
  Mercedes: {
    color: "#00d2be",
    lightColor: "#33e8d6",
    teamId: "2026mercedes",
    drivers: ["George Russell", "Kimi Antonelli"],
    base: "Brackley, UK",
    championships: 8,
    engine: "Mercedes",
    principal: "Toto Wolff",
  },
  "Aston Martin": {
    color: "#006f62",
    lightColor: "#00a08f",
    teamId: "2026astonmartin",
    drivers: ["Fernando Alonso", "Lance Stroll"],
    base: "Silverstone, UK",
    championships: 0,
    engine: "Honda RBPT",
    principal: "Mike Krack",
  },
  Alpine: {
    color: "#0090ff",
    lightColor: "#44b0ff",
    teamId: "2026alpine",
    drivers: ["Pierre Gasly", "Esteban Ocon"],
    base: "Enstone, UK",
    championships: 2,
    engine: "Renault",
    principal: "Bruno Famin",
  },
  Williams: {
    color: "#005aff",
    lightColor: "#3380ff",
    teamId: "2026williams",
    drivers: ["Alexander Albon", "Carlos Sainz"],
    base: "Grove, UK",
    championships: 9,
    engine: "Mercedes",
    principal: "James Vowles",
  },
  "Racing Bulls": {
    color: "#6692ff",
    lightColor: "#88aaff",
    teamId: "2026racingbulls",
    drivers: ["Yuki Tsunoda", "Daniel Ricciardo"],
    base: "Faenza, Italy",
    championships: 0,
    engine: "Honda RBPT",
    principal: "Laurent Mekies",
  },
  "Haas F1 Team": {
    color: "#b6babd",
    lightColor: "#d0d4d8",
    teamId: "2026haasf1team",
    drivers: ["Kevin Magnussen", "Nico Hulkenberg"],
    base: "Kannapolis, USA",
    championships: 0,
    engine: "Ferrari",
    principal: "Ayao Komatsu",
  },
  Audi: {
    color: "#52e252",
    lightColor: "#7aef7a",
    teamId: "2026audi",
    drivers: ["Valtteri Bottas", "Zhou Guanyu"],
    base: "Hinwil, Switzerland",
    championships: 0,
    engine: "Ferrari",
    principal: "Alessandro Alunni",
  },
  Cadillac: {
    color: "#C0B072",
    lightColor: "#C0B072",
    teamId: "2026cadillac",
    drivers: ["Valtteri Bottas", "Zhou Guanyu"],
    base: "Hinwil, Switzerland",
    championships: 0,
    engine: "Ferrari",
    principal: "Alessandro Alunni",
  },
};

// Replace with GET /api/constructors/:teamId/technical and GET /api/constructors/developments
export const TECHNICAL = [
  {
    team: "Red Bull Racing",
    overall: "98%",
    metrics: [
      { label: "Aerodynamics", pct: 96 },
      { label: "Power Unit", pct: 93 },
      { label: "Reliability", pct: 97 },
    ],
  },
  {
    team: "McLaren",
    overall: "94%",
    metrics: [
      { label: "Aerodynamics", pct: 94 },
      { label: "Power Unit", pct: 91 },
      { label: "Reliability", pct: 98 },
    ],
  },
  {
    team: "Ferrari",
    overall: "91%",
    metrics: [
      { label: "Aerodynamics", pct: 92 },
      { label: "Power Unit", pct: 95 },
      { label: "Reliability", pct: 86 },
    ],
  },
  {
    team: "Mercedes",
    overall: "89%",
    metrics: [
      { label: "Aerodynamics", pct: 88 },
      { label: "Power Unit", pct: 94 },
      { label: "Reliability", pct: 95 },
    ],
  },
];

export const DEVELOPMENTS = [
  {
    title: "New Front Wing",
    team: "Red Bull",
    body: "Aero package delivering 0.3s/lap at high-speed corners.",
    race: "Monaco GP",
  },
  {
    title: "Engine Upgrade",
    team: "Mercedes",
    body: "Phase 2 PU — +14hp and improved thermal efficiency.",
    race: "Canada GP",
  },
  {
    title: "Floor Update",
    team: "Ferrari",
    body: "Revised floor edges reducing porpoising at medium-speed circuits.",
    race: "Spain GP",
  },
];

export const DEFAULT_TEAM_DETAILS: TeamDetails = {
  color: SLATE,
  lightColor: "#99a1af",
  teamId: "",
  drivers: ["—", "—"],
  base: "—",
  championships: 0,
  engine: "—",
  principal: "—",
};
