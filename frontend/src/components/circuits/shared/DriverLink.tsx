"use client";

import { useRouter } from "next/navigation";

const NAME = "font-chakra-petch text-[15px] font-semibold leading-tight normal-case tracking-normal text-paper";

/* ==================== Driver Link ==================== */
export function DriverLink({ name, driverId }: { name: string; driverId?: string }) {
  const router = useRouter();
  if (!driverId) return <span className={NAME}>{name}</span>;
  return (
    <button
      type="button"
      onClick={() => router.push(`/drivers?open=${driverId}`)}
      className={`${NAME} text-left underline underline-offset-4 decoration-red/60 cursor-pointer transition-colors duration-300 hover:text-red`}
    >
      {name}
    </button>
  );
}
