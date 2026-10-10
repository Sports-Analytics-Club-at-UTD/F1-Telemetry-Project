"use client";

import { RED, STEEL, LAVENDER } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { MemberCard } from "@/components/about/shared/MemberCard";
import { FRONTEND_MEMBERS, BACKEND_MEMBERS, MENTORS } from "@/data/about/team";

/* ==================== Team ==================== */
export function Team() {
  return (
    <Reveal delay={0.04}>
      <section>
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <SectionTitle label="Organisation" title="Team and Mentorship" color={RED} />
          </div>
          <p className="font-alumni-sans text-[11px] font-bold uppercase tracking-[0.22em] shrink-0 pt-1 text-f1-slate">
            UT Dallas · 2026
          </p>
        </div>
        <div className="mt-8 flex flex-col gap-9">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] flex items-center gap-3 text-f1-steel">
                <span className="inline-block w-5 h-px" style={{ background: STEEL }} />
                Frontend and simulation
              </p>
              <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] flex items-center gap-3 text-f1-lav">
                <span className="inline-block w-5 h-px" style={{ background: LAVENDER }} />
                Mentor
              </p>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {FRONTEND_MEMBERS.map((m, i) => (
                <MemberCard key={m.id} m={m} delay={i * 0.07} />
              ))}
              <MemberCard m={{ ...MENTORS[1], built: "Mentorship" }} delay={0.21} />
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] flex items-center gap-3 text-f1-steel">
                <span className="inline-block w-5 h-px" style={{ background: STEEL }} />
                Backend &amp; fullstack
              </p>
              <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] flex items-center gap-3 text-f1-lav">
                <span className="inline-block w-5 h-px" style={{ background: LAVENDER }} />
                Mentor
              </p>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {BACKEND_MEMBERS.map((m, i) => (
                <MemberCard key={m.id} m={m} delay={i * 0.07} />
              ))}
              <MemberCard m={{ ...MENTORS[0], built: "Mentorship" }} delay={0.21} />
            </div>
          </div>
        </div>
      </section>
    </Reveal>
  );
}
