"use client";

import { useState } from "react";
import { LivePanel, PanelEmpty } from "@/components/live/shared/LivePanel";
import { FLAG_COLOR, clockTime, timeAgo } from "@/components/live/shared/format";
import type { RaceControlMessage } from "@/lib/api";

/* ==================== Message Tag ==================== */
// The chip shows the flag when there is one, otherwise the kind of message
function tagOf(m: RaceControlMessage): { label: string; color: string } {
  const flag = (m.flag ?? "").toUpperCase();
  if (flag)
    return { label: flag === "CLEAR" ? "Clear" : flag.toLowerCase(), color: FLAG_COLOR[flag] ?? "var(--color-mute)" };
  if (m.category === "SafetyCar")
    return { label: /VIRTUAL/i.test(m.message) ? "VSC" : "Safety car", color: FLAG_COLOR.SC };
  if (m.category === "Drs") return { label: "DRS", color: "var(--color-paper)" };
  if (/INVESTIGAT|PENALTY|NOTED/i.test(m.message)) return { label: "Stewards", color: "var(--color-red)" };
  if (/DELETED/i.test(m.message)) return { label: "Deleted", color: "var(--color-mute)" };
  return { label: "Info", color: "var(--color-mute)" };
}

/* ==================== Race Control ==================== */
export function RaceControl({ messages, now, title, className = "" }: { messages: RaceControlMessage[]; now: number; title?: React.ReactNode; className?: string }) {
  const [blue, setBlue] = useState(false);
  const shown = blue ? messages : messages.filter((m) => (m.flag ?? "").toUpperCase() !== "BLUE");

  return (
    <LivePanel
      title={title ?? "Race control"}
      className={className}
      bodyClassName="overflow-y-auto"
      aside={
        <button
          type="button"
          onClick={() => setBlue((b) => !b)}
          aria-pressed={blue}
          className="flex items-center gap-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-mute cursor-pointer transition-colors duration-300 hover:text-paper"
        >
          Blue flags
          <span
            className={`relative h-3.5 w-6 rounded-full transition-colors duration-300 ${blue ? "bg-[#3b82f6]" : "bg-line-2"}`}
          >
            <span
              className="absolute top-0.5 h-2.5 w-2.5 rounded-full bg-paper transition-[left] duration-300"
              style={{ left: blue ? 12 : 2 }}
            />
          </span>
        </button>
      }
    >
      {shown.length === 0 ? (
        <PanelEmpty>No messages yet</PanelEmpty>
      ) : (
        <ol className="flex flex-col">
          {shown.map((m, i) => {
            const tag = tagOf(m);
            return (
              <li key={`${m.date}-${i}`} className="flex gap-3 border-b border-line px-5 py-3 last:border-b-0">
                <span className="mt-1 h-auto w-[2px] shrink-0" style={{ background: tag.color }} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-3 font-plex-mono text-[10px] uppercase tracking-[0.12em]">
                    <span className="font-semibold" style={{ color: tag.color }}>
                      {tag.label}
                    </span>
                    {m.lap != null && <span className="text-mute">Lap {m.lap}</span>}
                    <span className="ml-auto text-mute" title={clockTime(m.date)}>
                      {timeAgo(m.date, now)}
                    </span>
                  </div>
                  <p className="font-chakra-petch text-[13px] leading-[1.45] text-paper">{m.message}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </LivePanel>
  );
}
