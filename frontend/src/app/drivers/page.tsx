"use client";

import { Suspense } from "react";
import Drivers from "@/components/drivers/Drivers";

export default function DriversPage() {
  return (
    <Suspense fallback={null}>
      <Drivers />
    </Suspense>
  );
}
