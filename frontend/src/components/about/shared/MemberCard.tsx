"use client";

import { useState } from "react";
import { CARD, STEEL } from "@/components/layout";
import { Avatar } from "@/components/about/shared/Avatar";
import { Reveal } from "@/components/about/shared/Reveal";
import type { TeamMember } from "@/data/about/team";

/* ==================== Member Card ==================== */
export function MemberCard({ m, delay = 0 }: { m: TeamMember; delay?: number }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Reveal delay={delay}>
      <div
        className={`${CARD} relative flex flex-col items-center text-center transition-all duration-200 overflow-hidden`}
        style={{ padding: "28px 20px", cursor: "pointer" }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div
          className="absolute inset-0 rounded-xl transition-all duration-300 pointer-events-none"
          style={{ boxShadow: hovered ? `0 0 0 1px ${STEEL}55, 0 8px 32px ${STEEL}14` : "none" }}
        />
        <div
          className="w-full h-[2px] rounded-full mb-5"
          style={{ background: `linear-gradient(90deg, ${STEEL}, transparent)` }}
        />
        <Avatar
          photo={m.photo}
          initial={m.initial}
          size={92}
          border={`${STEEL}55`}
          bg={`${STEEL}1a`}
        />
        <p className="font-alumni-sans text-[26px] text-white font-semibold mt-4 mb-1 leading-tight">
          {m.name}
        </p>
        <span className="font-alumni-sans text-[12px] font-bold uppercase tracking-[1.5px] px-3 py-1.5 rounded-full mb-3 bg-f1-steel-08 text-f1-steel border border-f1-steel-25">
          {m.role}
        </span>
        <p className="font-alumni-sans text-[15px] leading-snug text-f1-lav">{m.built}</p>
      </div>
    </Reveal>
  );
}
