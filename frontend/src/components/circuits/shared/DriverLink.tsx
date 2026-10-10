"use client";

import { useRouter } from "next/navigation";

/* ==================== Driver Link ==================== */
export function DriverLink({ name, driverId }: { name: string; driverId?: string }) {
  const router = useRouter();
  if (!driverId) {
    return (
      <span className="font-alumni-sans text-[15px] text-white font-semibold leading-tight">
        {name}
      </span>
    );
  }
  return (
    <button
      onClick={() => router.push(`/drivers?open=${driverId}`)}
      className="font-alumni-sans text-[15px] font-semibold leading-tight text-left underline underline-offset-2 decoration-f1-red-45 hover:text-f1-red transition-colors cursor-pointer"
      style={{ color: "#d1d5dc" }}
    >
      {name}
    </button>
  );
}
