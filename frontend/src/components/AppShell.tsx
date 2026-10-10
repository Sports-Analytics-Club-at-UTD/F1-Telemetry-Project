"use client";

import ClickSpark from "@/components/ClickSpark";
import Sidebar from "@/components/Sidebar";

/* ==================== App Shell ==================== */
export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ClickSpark sparkColor="var(--color-f1-red)" sparkCount={8} sparkSize={22}>
      <Sidebar />
      {children}
    </ClickSpark>
  );
}
