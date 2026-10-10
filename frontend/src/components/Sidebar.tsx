"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  Home,
  Info,
  CalendarDays,
  Activity,
  Play,
  TrendingUp,
  BarChart2,
  Signal,
  Cpu,
  Compass,
  User,
  Trophy,
  Map,
  ChevronRight,
} from "lucide-react";

interface NavItem {
  path: string;
  icon: React.ElementType;
  label: string;
}
interface NavGroup {
  id: string;
  icon: React.ElementType;
  label: string;
  items: NavItem[];
}
type NavEntry = { kind: "item"; data: NavItem } | { kind: "group"; data: NavGroup };

const NAV: NavEntry[] = [
  { kind: "item", data: { path: "/", icon: Home, label: "Home" } },
  {
    kind: "group",
    data: {
      id: "weekend",
      icon: CalendarDays,
      label: "Weekend",
      items: [
        { path: "/simulation", icon: Play, label: "Simulation" },
        { path: "/elo", icon: TrendingUp, label: "ELO Rating" },
        { path: "/performance", icon: BarChart2, label: "Performance" },
      ],
    },
  },
  {
    kind: "group",
    data: {
      id: "telemetry",
      icon: Activity,
      label: "Telemetry",
      items: [
        { path: "/telemetry", icon: Signal, label: "Stats" },
        { path: "/formulytics", icon: Cpu, label: "Formulytics" },
      ],
    },
  },
  {
    kind: "group",
    data: {
      id: "explore",
      icon: Compass,
      label: "Explore",
      items: [
        { path: "/drivers", icon: User, label: "Drivers" },
        { path: "/constructors", icon: Trophy, label: "Constructors" },
        { path: "/circuits", icon: Map, label: "Circuits" },
      ],
    },
  },
  { kind: "item", data: { path: "/about", icon: Info, label: "About" } },
];

const W_COL = 90,
  W_EXP = 248,
  ROW_H = 44,
  SUB_H = 38;

/* ==================== Sidebar ==================== */
export default function Sidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isActive = (p: string) => (p === "/" ? pathname === "/" : pathname.startsWith(p));
  const isGroupActive = (g: NavGroup) => g.items.some((i) => isActive(i.path));
  const toggleGroup = (id: string) =>
    setOpenGroups((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  useEffect(() => {
    NAV.forEach((e) => {
      if (e.kind === "group" && isGroupActive(e.data))
        setOpenGroups((p) => new Set([...p, e.data.id]));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const onEnter = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setExpanded(true);
  };
  const onLeave = () => {
    leaveTimer.current = setTimeout(() => setExpanded(false), 140);
  };

  const underlineStyle = (key: string): React.CSSProperties => ({
    borderBottom: hoveredKey === key ? "1px solid var(--color-f1-red-45)" : "1px solid transparent",
    paddingBottom: "1px",
    transition: "border-color 0.15s ease",
  });

  const labelStyle = (delay = 0): React.CSSProperties => ({
    opacity: expanded ? 1 : 0,
    transform: expanded ? "translateX(0)" : "translateX(-8px)",
    transition: `opacity 0.2s ease ${delay}s, transform 0.2s ease ${delay}s`,
    pointerEvents: expanded ? "auto" : "none",
    overflow: "hidden",
    whiteSpace: "nowrap",
  });

  return (
    <aside
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        height: "100vh",
        zIndex: 100,
        width: expanded ? W_EXP : W_COL,
        transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
        background: "linear-gradient(180deg,#0c0f11 0%,#090b0d 60%,#070809 100%)",
        borderRight: "1px solid var(--color-f1-steel-20)",
        boxShadow: expanded
          ? "6px 0 40px rgba(0,0,0,0.8), 1px 0 0 var(--color-f1-steel-08)"
          : "2px 0 12px rgba(0,0,0,0.6)",
        display: "flex",
        flexDirection: "column",
        paddingTop: 20,
        paddingBottom: 20,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          paddingLeft: 20,
          paddingRight: 12,
          marginBottom: 22,
          minHeight: 48,
        }}
      >
        <div
          style={{
            width: 46,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
            <path
              d="M 7.61 6.19 A 11.5 11.5 0 0 1 25.81 11.07"
              stroke="var(--color-f1-red)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 26.33 13.0 A 11.5 11.5 0 0 1 13.0 26.33"
              stroke="var(--color-f1-steel)"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.75"
            />
            <path
              d="M 11.07 25.81 A 11.5 11.5 0 0 1 6.19 7.61"
              stroke="var(--color-f1-lav)"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.6"
            />
            <g
              style={{
                transformOrigin: "15px 15px",
                transform: expanded ? "rotate(22deg)" : "rotate(0deg)",
                transition: "transform 0.4s cubic-bezier(0.34,1.56,0.64,1)",
              }}
            >
              <line
                x1="15"
                y1="15"
                x2="23.5"
                y2="8.5"
                stroke="var(--color-f1-red)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path d="M15 13 L16.5 15 L15 17 L13.5 15 Z" fill="var(--color-f1-red)" />
            </g>
          </svg>
        </div>
        <div style={{ ...labelStyle(0.05), marginLeft: 8 }}>
          <div className="font-zen-dots text-[14px] text-white tracking-[0.5px] leading-[1.1]">
            TRACK<span className="text-f1-red">SENSE</span>
          </div>
          <div className="font-alumni-sans text-[10px] text-f1-steel-35 tracking-[2.5px] uppercase mt-[3px]">
            F1 Analytics
          </div>
        </div>
      </div>

      <div
        style={{
          margin: "0 16px 14px",
          height: 1,
          background:
            "linear-gradient(90deg,var(--color-f1-steel-35) 0%,var(--color-f1-steel-05) 100%)",
        }}
      />

      <nav
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          padding: "0 10px",
          flex: 1,
        }}
      >
        {NAV.map((entry, entryIdx) => {
          if (entry.kind === "item") {
            const { path, icon: Icon, label } = entry.data;
            const active = isActive(path);
            return (
              <Link
                key={path}
                href={path}
                title={expanded ? undefined : label}
                onMouseEnter={() => setHoveredKey(path)}
                onMouseLeave={() => setHoveredKey(null)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: ROW_H,
                  paddingLeft: 10,
                  paddingRight: 10,
                  borderRadius: 10,
                  textDecoration: "none",
                  position: "relative",
                  background: active ? "var(--color-f1-red-15)" : "transparent",
                  color: active ? "var(--color-f1-egg)" : "var(--color-f1-lav-50)",
                  transition: "background 0.15s,color 0.15s",
                }}
              >
                {active && (
                  <div
                    style={{
                      position: "absolute",
                      left: -10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 3,
                      height: 22,
                      borderRadius: "0 3px 3px 0",
                      background: "var(--color-f1-red)",
                      boxShadow: "0 0 8px var(--color-f1-red)",
                    }}
                  />
                )}
                <span
                  style={{
                    width: 44,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.2 : 1.6}
                    color={active ? "var(--color-f1-red)" : "currentColor"}
                  />
                </span>
                <span
                  className="font-alumni-sans text-[14px] font-semibold tracking-[0.15px]"
                  style={{
                    ...labelStyle(entryIdx * 0.015 + 0.04),
                  }}
                >
                  <span style={underlineStyle(path)}>{label}</span>
                </span>
              </Link>
            );
          }

          const group = entry.data as NavGroup;
          const Icon = group.icon;
          const gActive = isGroupActive(group);
          const isOpen = openGroups.has(group.id);

          return (
            <div key={group.id}>
              <button
                onClick={() => {
                  if (expanded) toggleGroup(group.id);
                }}
                onMouseEnter={() => setHoveredKey(group.id)}
                onMouseLeave={() => setHoveredKey(null)}
                title={expanded ? undefined : group.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  width: "100%",
                  height: ROW_H,
                  paddingLeft: 10,
                  paddingRight: 10,
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  background:
                    gActive && !isOpen
                      ? "var(--color-f1-red-10)"
                      : isOpen
                        ? "var(--color-f1-steel-08)"
                        : "transparent",
                  color: gActive ? "rgba(240,235,216,0.9)" : "var(--color-f1-lav-50)",
                  transition: "background 0.15s,color 0.15s",
                  position: "relative",
                }}
              >
                {gActive && !isOpen && (
                  <div
                    style={{
                      position: "absolute",
                      left: -10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 3,
                      height: 22,
                      borderRadius: "0 3px 3px 0",
                      background: "var(--color-f1-red)",
                      boxShadow: "0 0 8px var(--color-f1-red)",
                    }}
                  />
                )}
                <span
                  style={{
                    width: 44,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon
                    size={20}
                    strokeWidth={gActive ? 2.2 : 1.6}
                    color={gActive ? "var(--color-f1-red)" : "currentColor"}
                  />
                </span>
                <span
                  style={{
                    ...labelStyle(entryIdx * 0.015 + 0.04),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flex: 1,
                  }}
                >
                  <span
                    className="font-alumni-sans text-[14px] font-semibold tracking-[0.15px]"
                    style={{
                      ...underlineStyle(group.id),
                    }}
                  >
                    {group.label}
                  </span>
                  <ChevronRight
                    size={13}
                    strokeWidth={2}
                    className="text-f1-steel-35 mr-1.5 shrink-0 transition-transform duration-[220ms] ease-in-out"
                    style={{
                      transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
                    }}
                  />
                </span>
              </button>

              <div
                style={{
                  maxHeight: isOpen && expanded ? group.items.length * (SUB_H + 3) + 8 : 0,
                  opacity: isOpen && expanded ? 1 : 0,
                  overflow: "hidden",
                  transition: "max-height 0.3s cubic-bezier(0.4,0,0.2,1),opacity 0.22s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    padding: "4px 0 4px 44px",
                  }}
                >
                  {group.items.map((item, subIdx) => {
                    const SubIcon = item.icon;
                    const subActive = isActive(item.path);
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        onMouseEnter={() => setHoveredKey(item.path)}
                        onMouseLeave={() => setHoveredKey(null)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          height: SUB_H,
                          padding: "0 10px 0 10px",
                          borderRadius: 7,
                          textDecoration: "none",
                          background: subActive ? "var(--color-f1-red-10)" : "transparent",
                          color: subActive ? "var(--color-f1-egg)" : "var(--color-f1-lav-50)",
                          borderLeft: subActive
                            ? "2px solid var(--color-f1-red-45)"
                            : "2px solid var(--color-f1-steel-15)",
                          transition: `all 0.15s ease, opacity 0.18s ease ${subIdx * 0.04 + 0.05}s, transform 0.18s ease ${subIdx * 0.04 + 0.05}s`,
                          opacity: isOpen && expanded ? 1 : 0,
                          transform: isOpen && expanded ? "translateX(0)" : "translateX(-6px)",
                        }}
                      >
                        <SubIcon
                          size={14}
                          strokeWidth={subActive ? 2.2 : 1.6}
                          color={subActive ? "var(--color-f1-red)" : "currentColor"}
                        />
                        <span
                          className="font-alumni-sans text-[13px] font-semibold whitespace-nowrap tracking-[0.1px]"
                          style={{
                            ...underlineStyle(item.path),
                          }}
                        >
                          {item.label}
                        </span>
                        {subActive && (
                          <div
                            style={{
                              marginLeft: "auto",
                              width: 5,
                              height: 5,
                              borderRadius: "50%",
                              background: "var(--color-f1-red)",
                              boxShadow: "0 0 6px var(--color-f1-red)",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div style={{ padding: "0 14px", marginTop: 12 }}>
        <div
          style={{
            height: 1,
            background: "linear-gradient(90deg,var(--color-f1-steel-25) 0%,transparent 100%)",
            marginBottom: 14,
          }}
        />
        <div
          style={{
            ...labelStyle(0),
            display: "flex",
            alignItems: "center",
            gap: 8,
            paddingLeft: 8,
            opacity: expanded ? 0.5 : 0,
          }}
        >
          <div style={{ position: "relative", width: 8, height: 8, flexShrink: 0 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                background: "rgba(34,197,94,0.5)",
                animation: "live-ping 2s ease-out infinite",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                background: "var(--color-f1-green)",
                boxShadow: "0 0 7px var(--color-f1-green)",
              }}
            />
          </div>
          <span className="font-alumni-sans text-[10px] text-f1-lav whitespace-nowrap tracking-[2px] uppercase">
            Live · 2026 Season
          </span>
        </div>
      </div>

      <style>{`
        @keyframes live-ping {
          0%   { transform: scale(1);   opacity: 0.8; }
          100% { transform: scale(2.4); opacity: 0;   }
        }
      `}</style>
    </aside>
  );
}
