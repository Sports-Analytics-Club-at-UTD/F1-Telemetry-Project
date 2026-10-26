"use client";

/* ==================== Footer ==================== */
export function Footer() {
  return (
    <div className="flex items-center justify-between gap-6 border-t border-line pt-6">
      <p className="font-chakra-petch text-[17px] font-bold uppercase italic text-paper">
        Track<span className="text-red">Sense</span>
        <span className="ml-3 font-plex-mono text-[11px] font-normal not-italic tracking-[0.16em] text-mute">
          © 2026 · Advanced F1 analytics platform
        </span>
      </p>
      <p className="font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
        Built for F1 enthusiasts, analysts and data scientists
      </p>
    </div>
  );
}
