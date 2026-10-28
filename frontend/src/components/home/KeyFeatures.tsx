"use client";

import { SectionHeader } from "@/components/home/shared/SectionHeader";
import { KEY_FEATURES } from "@/data/home";

/* ==================== Key Features ==================== */
export function KeyFeatures() {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeader kicker="Under the hood" title="Capabilities" aside={`${KEY_FEATURES.length} systems`} />
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
        {KEY_FEATURES.map(({ icon: Icon, title, desc }, i) => (
          <div
            key={title}
            className="group relative flex items-start gap-4 bg-carbon-2 p-6 transition-colors duration-300 hover:bg-carbon animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span
              className="absolute bottom-0 left-0 top-0 w-[2px] origin-top scale-y-0 bg-red group-hover:scale-y-100"
              style={{ transition: "scale 0.4s cubic-bezier(0.16,1,0.3,1)" }}
            />
            <Icon
              size={20}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-mute transition-colors duration-300 group-hover:text-red"
            />
            <div>
              <h3 className="font-chakra-petch text-[17px] font-bold uppercase italic leading-tight text-paper">
                {title}
              </h3>
              <p className="mt-1.5 font-plex-mono text-[11px] uppercase leading-relaxed tracking-[0.1em] text-mute">
                {desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
