"use client";

import ClickSpark from "@/components/ClickSpark";
import Sidebar from "@/components/Sidebar";

/* ==================== App Shell ==================== */
export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ClickSpark sparkColor="#D82B0D" sparkCount={8} sparkSize={22}>
      <Sidebar />
      {children}
    </ClickSpark>
  );
}
