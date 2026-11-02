"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Activity, ArrowRight, BarChart2, CalendarDays, Car, ChevronDown, Cpu, Map, Medal, Menu, Newspaper, Play, Radio, TrendingUp, Trophy, User, Wind, X } from "lucide-react";

interface NavItem {
  path: string;
  icon: React.ElementType;
  label: string;
  blurb: string;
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
      { path: "/live", icon: Radio, label: "Live", blurb: "Timing, telemetry and flyover" },
      { path: "/calendar", icon: CalendarDays, label: "Calendar", blurb: "Every round, session and forecast" },
      { path: "/simulation", icon: Play, label: "Simulation", blurb: "Replay a race or run What If" },
      { path: "/elo", icon: TrendingUp, label: "ELO Rating", blurb: "Driver skill across seasons" },
      { path: "/performance", icon: BarChart2, label: "Performance", blurb: "Head to head pace and form" },
    ],
  },
  {
    id: "telemetry",
    label: "Telemetry",
    items: [
      { path: "/telemetry", icon: Activity, label: "Stats", blurb: "Lap times, consistency and traces" },
      { path: "/formulytics", icon: Cpu, label: "Formulytics", blurb: "Model-driven race predictions" },
    ],
  },
  {
    id: "explore",
    label: "Explore",
    items: [
      { path: "/drivers", icon: User, label: "Drivers", blurb: "F1 and F1 Academy line-ups" },
      { path: "/constructors", icon: Trophy, label: "Constructors", blurb: "Standings, tech and upgrades" },
      { path: "/championship", icon: Medal, label: "Championship", blurb: "Title fight, results and form" },
      { path: "/circuits", icon: Map, label: "Circuits", blurb: "Every track on the calendar" },
      { path: "/news", icon: Newspaper, label: "News", blurb: "Headlines and FIA documents" },
    ],
  },
  {
    id: "garage",
    label: "Garage",
    items: [
      { path: "/garage?view=car", icon: Car, label: "The Car", blurb: "3D anatomy, part by part" },
      { path: "/garage?view=wind-tunnel", icon: Wind, label: "Wind Tunnel", blurb: "Airflow, pressure and forces" },
    ],
  },
];

const BAR_H = 64;
const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Topbar ==================== */
export default function Topbar() {
  return (
    <Suspense fallback={<TopbarInner view={null} />}>
      <TopbarWithView />
    </Suspense>
  );
}

function TopbarWithView() {
  return <TopbarInner view={useSearchParams().get("view")} />;
}

function TopbarInner({ view }: { view: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const isActive = (p: string) => {
    const [path, query] = p.split("?");
    if (!query) return pathname.startsWith(path);
    return pathname === path && (view ?? "car") === new URLSearchParams(query).get("view");
  };
  const sectionActive = (s: NavSection) => s.items.some((item) => isActive(item.path));

  const route = `${pathname}?${view}`;
  const [lastRoute, setLastRoute] = useState(route);
  if (route !== lastRoute) {
    setLastRoute(route);
    setOpen(null);
    setMobile(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(null), setMobile(false));
    const onDown = (e: PointerEvent) => !navRef.current?.contains(e.target as Node) && setOpen(null);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  const hover = (id: string | null, delay: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(id), delay);
  };

  return (
    <header
      className="sticky top-0 z-[100] border-b transition-[background-color,border-color,box-shadow] duration-300"
      style={{
        height: BAR_H,
        background: scrolled || open || mobile ? "rgba(10,10,13,0.92)" : "rgba(10,10,13,0.7)",
        borderColor: scrolled || open ? "var(--color-line)" : "transparent",
        boxShadow: scrolled ? "0 12px 40px rgba(0,0,0,0.55)" : "none",
        backdropFilter: "blur(18px) saturate(140%)",
        WebkitBackdropFilter: "blur(18px) saturate(140%)",
      }}
    >
      <div className="relative flex h-full items-center gap-10 px-6 lg:px-[52px]">
        {/* ==================== Brand ==================== */}
        <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="TrackSense home">
          <Logo spin={pathname === "/"} />
          <span>
            <span className="block font-chakra-petch text-[17px] font-bold italic uppercase leading-none tracking-[-0.01em] text-paper">
              Track<span className="text-red">Sense</span>
            </span>
            <span className="mt-1 block font-plex-mono text-[9px] uppercase tracking-[0.24em] text-mute">
              F1 Analytics
            </span>
          </span>
        </Link>

        {/* ==================== Sections ==================== */}
        <nav ref={navRef} className="hidden h-full items-stretch lg:flex" onMouseLeave={() => hover(null, 160)}>
          {SECTIONS.map((section, i) => (
            <Dropdown
              key={section.id}
              section={section}
              index={i + 1}
              open={open === section.id}
              active={sectionActive(section)}
              isActive={isActive}
              onHover={() => hover(section.id, open ? 0 : 90)}
              onToggle={() => setOpen(open === section.id ? null : section.id)}
            />
          ))}
          <TopLink href="/about" label="About" active={isActive("/about")} onHover={() => hover(null, 0)} />
        </nav>

        {/* ==================== Right Rail ==================== */}
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden font-plex-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-mute/70 xl:block">
            2026 Season
          </span>
          <span className="hidden h-5 w-px bg-line xl:block" />
          <Link
            href="/live"
            className={`group flex h-9 items-center gap-2.5 border px-4 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 ${
              isActive("/live") ? "border-red bg-red text-paper" : "border-red-45 text-paper hover:bg-red"
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-red opacity-75 group-hover:bg-paper" />
              <span
                className={`relative h-2 w-2 rounded-full transition-colors duration-300 ${
                  isActive("/live") ? "bg-paper" : "bg-red group-hover:bg-paper"
                }`}
              />
            </span>
            Live
          </Link>
          <button
            type="button"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
            className="flex h-9 w-9 items-center justify-center border border-line text-paper cursor-pointer transition-colors duration-300 hover:border-paper lg:hidden"
          >
            {mobile ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobile && <MobileMenu isActive={isActive} />}
    </header>
  );
}

/* ==================== Dropdown ==================== */
function Dropdown({ section, index, open, active, isActive, onHover, onToggle }: { section: NavSection; index: number; open: boolean; active: boolean; isActive: (p: string) => boolean; onHover: () => void; onToggle: () => void;}) {
  return (
    <div className="relative flex" onMouseEnter={onHover}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={onToggle}
        className={`group relative flex items-center gap-1.5 px-4 font-chakra-petch text-[15px] font-semibold tracking-[0.01em] cursor-pointer transition-colors duration-300 ${
          open || active ? "text-paper" : "text-mute hover:text-paper"
        }`}
      >
        {section.label}
        <ChevronDown
          size={14}
          strokeWidth={2.25}
          className={open ? "text-red" : ""}
          style={{ rotate: open ? "180deg" : "0deg", transition: `rotate 0.4s ${EASE}` }}
        />
        <Underline on={open || active} red={active} />
      </button>

      {/* ==================== Panel ==================== */}
      <div
        role="menu"
        className={`absolute top-full pt-px ${index > 2 ? "left-1/2" : "left-0"}`}
        style={{
          visibility: open ? "visible" : "hidden",
          opacity: open ? 1 : 0,
          // Later sections centre under their trigger so the panel stays on screen
          translate: `${index > 2 ? "-50%" : "0"} ${open ? "0" : "-8px"}`,
          transition: `opacity 0.25s ease, translate 0.4s ${EASE}, visibility 0s linear ${open ? "0s" : "0.25s"}`,
        }}
      >
        <div className="relative w-[380px] overflow-hidden border border-line bg-[#0b0b0e] shadow-[0_30px_80px_rgba(0,0,0,0.7)]">
          <span className="absolute inset-x-0 top-0 z-10 h-[2px] bg-red" />

          {/* ==================== Items ==================== */}
          <div className="flex flex-col p-2">
            {section.items.map((item, i) => (
              <PanelItem key={item.path} item={item} active={isActive(item.path)} order={i} open={open} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelItem({ item, active, order, open }: { item: NavItem; active: boolean; order: number; open: boolean }) {
  const { path, icon: Icon, label, blurb } = item;
  return (
    <Link
      href={path}
      role="menuitem"
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-4 px-4 py-3 transition-colors duration-300 ${
        active ? "bg-white/[0.04]" : "hover:bg-white/[0.03]"
      }`}
      style={{
        opacity: open ? 1 : 0,
        translate: open ? "0 0" : "-6px 0",
        transition: `opacity 0.3s ease ${open ? 0.05 + order * 0.04 : 0}s, translate 0.45s ${EASE} ${open ? 0.05 + order * 0.04 : 0}s, background-color 0.3s ease`,
      }}
    >
      <span className={`absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 bg-red ${active ? "" : "scale-y-0"}`} />
      <span
        className={`flex h-10 w-6 shrink-0 items-center justify-center transition-colors duration-300 ${
          active ? "text-red" : "text-mute group-hover:text-red"
        }`}
      >
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-chakra-petch text-[15px] font-semibold text-paper">{label}</span>
        <span className="mt-0.5 block truncate font-plex-mono text-[11px] text-mute">{blurb}</span>
      </span>
      <ArrowRight
        size={16}
        className="shrink-0 text-red opacity-0 transition-[opacity,translate] duration-300 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100"
      />
    </Link>
  );
}

function TopLink({ href, label, active, onHover }: { href: string; label: string; active: boolean; onHover: () => void }) {
  return (
    <Link
      href={href}
      onMouseEnter={onHover}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center px-4 font-chakra-petch text-[15px] font-semibold tracking-[0.01em] transition-colors duration-300 ${
        active ? "text-paper" : "text-mute hover:text-paper"
      }`}
    >
      {label}
      <Underline on={active} red />
    </Link>
  );
}

function Underline({ on, red }: { on: boolean; red: boolean }) {
  return (
    <span
      className={`absolute inset-x-4 -bottom-px h-[2px] ${red ? "bg-red" : "bg-paper/60"}`}
      style={{ scale: on ? "1 1" : "0 1", transition: `scale 0.4s ${EASE}` }}
    />
  );
}

/* ==================== Mobile Menu ==================== */
function MobileMenu({ isActive }: { isActive: (p: string) => boolean }) {
  return (
    <div
      className="absolute inset-x-0 top-full overflow-y-auto border-t border-line bg-[#0b0b0e] px-6 pb-10 animate-fade-in lg:hidden"
      style={{ height: `calc(100dvh - ${BAR_H}px)` }}
    >
      {SECTIONS.map((section) => (
        <div key={section.id} className="border-b border-line py-5">
          <p className="mb-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-red">
            {section.label}
          </p>
          {section.items.map(({ path, icon: Icon, label, blurb }) => (
            <Link
              key={path}
              href={path}
              className={`flex items-center gap-4 py-2.5 ${isActive(path) ? "text-paper" : "text-mute"}`}
            >
              <Icon size={18} strokeWidth={1.75} className={isActive(path) ? "text-red" : ""} />
              <span className="flex-1">
                <span className="block font-chakra-petch text-[17px] font-semibold">{label}</span>
                <span className="block font-plex-mono text-[11px] text-mute">{blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      ))}
      <Link href="/about" className="block py-5 font-chakra-petch text-[17px] font-semibold text-mute">
        About
      </Link>
    </div>
  );
}

/* ==================== Logo ==================== */
function Logo({ spin }: { spin: boolean }) {
  return (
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
        className="group-hover:[rotate:22deg]"
        style={{ transformOrigin: "15px 15px", rotate: spin ? "22deg" : undefined, transition: `rotate 0.5s ${EASE}` }}
      >
        <line x1="15" y1="15" x2="23.5" y2="8.5" stroke="var(--color-red)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M15 13 L16.5 15 L15 17 L13.5 15 Z" fill="var(--color-red)" />
      </g>
    </svg>
  );
}
