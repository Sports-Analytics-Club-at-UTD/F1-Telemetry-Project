"use client";

import ClickSpark from "@/components/ClickSpark";
import Sidebar from "@/components/Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ClickSpark sparkColor="#e10600" sparkCount={8} sparkSize={22}>
      <Sidebar />
      {children}
    </ClickSpark>
  );
}
