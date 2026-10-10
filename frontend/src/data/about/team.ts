
export type TeamMember = {
  id: string;
  name: string;
  role: string;
  built?: string;
  photo: string;
  initial: string;
};

export const FRONTEND_MEMBERS: TeamMember[] = [
  {
    id: "fe1",
    name: "Kate Mezger",
    role: "UI Designer & Frontend Developer",
    built: "UI system, animations, pages & components",
    photo: "/images/team/Kate.jpeg",
    initial: "",
  },
  {
    id: "fe2",
    name: "Tanmay Bogguram",
    role: "Frontend Developer",
    built: "Data visualisation & interactive charts",
    photo: "/images/team/Tanmay.jpg",
    initial: "",
  },
  {
    id: "fe3",
    name: "Miguel Mendoza",
    role: "Simulation Computational Developer",
    built: "Simulation engine & race outcome modeling",
    photo: "/images/team/Miguel.jpg",
    initial: "",
  },
];

export const BACKEND_MEMBERS: TeamMember[] = [
  {
    id: "be1",
    name: "Anirudh Devatha",
    role: "Fullstack Developer",
    built: "API architecture & data pipelines",
    photo: "/images/team/Anirudh.jpg",
    initial: "",
  },
  {
    id: "be2",
    name: "David Aiyeyemi",
    role: "Fullstack Developer",
    built: "Gradient-boost models & prediction engine",
    photo: "/images/team/David.jpg",
    initial: "",
  },
  {
    id: "be3",
    name: "Preston Crowe",
    role: "Fullstack Developer",
    built: "Database schema, ELO system & FastF1 ingestion",
    photo: "/images/team/Preston.jpg",
    initial: "",
  },
];

export const MENTORS: TeamMember[] = [
  {
    id: "m1",
    name: "Taylor Mitchell",
    role: "Mentor",
    photo: "/images/team/Taylor.jpg",
    initial: "",
  },
  {
    id: "m2",
    name: "Khang Doan",
    role: "Mentor",
    photo: "/images/team/Khang.jpg",
    initial: "",
  },
];
