"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { Activity, BarChart2, Car, Cpu, Home, Info, Map, Play, Radio, TrendingUp, Trophy, User, Wind } from "lucide-react";

interface NavItem {
  path: string;
  icon: React.ElementType;
  label: string;
}
interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    id: "weekend",
    label: "Weekend",
    items: [
      { path: "/live", icon: Radio, label: "Live" },
      { path: "/simulation", icon: Play, label: "Simulation" },
      { path: "/elo", icon: TrendingUp, label: "ELO Rating" },
      { path: "/performance", icon: BarChart2, label: "Performance" },
    ],
  },
  {
    id: "telemetry",
    label: "Telemetry",
    items: [
      { path: "/telemetry", icon: Activity, label: "Stats" },
      { path: "/formulytics", icon: Cpu, label: "Formulytics" },
    ],
  },
  {
    id: "explore",
    label: "Explore",
    items: [
      { path: "/drivers", icon: User, label: "Drivers" },
      { path: "/constructors", icon: Trophy, label: "Constructors" },
      { path: "/circuits", icon: Map, label: "Circuits" },
    ],
  },
  {
    id: "garage",
    label: "Garage",
    items: [
      { path: "/garage?view=car", icon: Car, label: "The Car" },
      { path: "/garage?view=wind-tunnel", icon: Wind, label: "Wind Tunnel" },
    ],
  },
];

const HOME: NavItem = { path: "/", icon: Home, label: "Home" };
const ABOUT: NavItem = { path: "/about", icon: Info, label: "About" };

const W_COL = 90;
const W_EXP = 252;
const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Sidebar ==================== */
export default function Sidebar() {
  return (
    <Suspense fallback={<SidebarRail view={null} />}>
      <SidebarWithView />
    </Suspense>
  );
}

function SidebarWithView() {
  return <SidebarRail view={useSearchParams().get("view")} />;
}

function SidebarRail({ view }: { view: string | null }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isActive = (p: string) => {
    if (p === "/") return pathname === "/";
    const [path, query] = p.split("?");
    if (!query) return pathname.startsWith(path);
    return pathname === path && (view ?? "car") === new URLSearchParams(query).get("view");
  };
  const reveal = (delay: number): React.CSSProperties => ({
    opacity: expanded ? 1 : 0,
    translate: expanded ? "0 0" : "-6px 0",
    transition: `opacity 0.25s ease ${expanded ? delay : 0}s, translate 0.35s ${EASE} ${expanded ? delay : 0}s`,
  });

  const onEnter = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setExpanded(true);
  };
  const onLeave = () => {
    leaveTimer.current = setTimeout(() => setExpanded(false), 140);
  };

  const renderItem = ({ path, icon: Icon, label }: NavItem, order: number) => {
    const active = isActive(path);
    return (
      <Link
        key={path}
        href={path}
        title={expanded ? undefined : label}
        aria-current={active ? "page" : undefined}
        className={`group relative flex h-10 items-center rounded-[8px] transition-colors duration-300 ${
          active ? "bg-white/[0.05] text-paper" : "text-mute hover:bg-white/[0.03] hover:text-paper"
        }`}
      >
        <span
          className="absolute -left-3 top-1/2 h-5 w-[2px] -translate-y-1/2 bg-red"
          style={{ scale: active ? "1 1" : "1 0", transition: `scale 0.4s ${EASE}` }}
        />
        <span className="flex w-[46px] shrink-0 items-center justify-center">
          <Icon
            size={18}
            strokeWidth={active ? 2 : 1.75}
            className={`transition-colors duration-300 ${active ? "text-red" : ""}`}
          />
        </span>
        <span
          className="whitespace-nowrap font-chakra-petch text-[15px] font-semibold tracking-[0.01em]"
          style={reveal(0.03 + order * 0.015)}
        >
          {label}
        </span>
      </Link>
    );
  };

  let order = 0;

  return (
    <aside
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      className="fixed left-0 top-0 z-[100] flex h-screen flex-col overflow-hidden border-r border-line bg-[#0a0a0d] py-5"
      style={{
        width: expanded ? W_EXP : W_COL,
        transition: `width 0.4s ${EASE}, box-shadow 0.4s ease`,
        boxShadow: expanded ? "12px 0 40px rgba(0,0,0,0.7)" : "none",
      }}
    >
      {/* ==================== Brand ==================== */}
      <Link href="/" aria-label="TrackSense home" className="mb-6 flex h-12 items-center px-[22px]">
        <span className="flex w-[46px] shrink-0 items-center justify-center">
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
            <path
              d="M 7.61 6.19 A 11.5 11.5 0 0 1 25.81 11.07"
              stroke="var(--color-red)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 26.33 13.0 A 11.5 11.5 0 0 1 13.0 26.33"
              stroke="var(--color-paper)"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M 11.07 25.81 A 11.5 11.5 0 0 1 6.19 7.61"
              stroke="var(--color-paper)"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.25"
            />
            <g
              style={{
                transformOrigin: "15px 15px",
                rotate: expanded ? "22deg" : "0deg",
                transition: `rotate 0.5s ${EASE}`,
              }}
            >
              <line
                x1="15"
                y1="15"
                x2="23.5"
                y2="8.5"
                stroke="var(--color-red)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path d="M15 13 L16.5 15 L15 17 L13.5 15 Z" fill="var(--color-red)" />
            </g>
          </svg>
        </span>
        <span className="ml-1 whitespace-nowrap" style={reveal(0.02)}>
          <span className="block font-chakra-petch text-[17px] font-bold italic uppercase leading-none tracking-[-0.01em] text-paper">
            Track<span className="text-red">Sense</span>
          </span>
          <span className="mt-1 block font-plex-mono text-[10px] uppercase tracking-[0.2em] text-mute">
            F1 Analytics
          </span>
        </span>
      </Link>

      {/* ==================== Navigation ==================== */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3">
        {renderItem(HOME, order++)}
        {SECTIONS.map((section) => (
          <div key={section.id} className="flex flex-col gap-1">
            <div className="relative mt-3 mb-1 flex h-5 items-center">
              {/* Collapsed: a hairline; open: the section name */}
              <span
                className="absolute inset-x-[10px] top-1/2 h-px bg-line"
                style={{ opacity: expanded ? 0 : 1, transition: "opacity 0.2s ease" }}
              />
              <span
                className="whitespace-nowrap pl-[14px] font-plex-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-mute/70"
                style={reveal(0.02)}
              >
                {section.label}
              </span>
            </div>
            {section.items.map((item) => renderItem(item, order++))}
          </div>
        ))}
      </nav>

      {/* ==================== Footer ==================== */}
      <div className="mt-3 flex flex-col gap-1 border-t border-line px-3 pt-3">
        {renderItem(ABOUT, order++)}
        <p
          className="whitespace-nowrap pl-[14px] pt-2 font-plex-mono text-[10px] uppercase tracking-[0.2em] text-mute/60"
          style={reveal(0.06)}
        >
          2026 Season
        </p>
      </div>
    </aside>
  );
}
