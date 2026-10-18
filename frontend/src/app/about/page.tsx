"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Intro } from "@/components/about/Intro";
import { Story } from "@/components/about/Story";
import { Differentiators } from "@/components/about/Differentiators";
import { MlEngine } from "@/components/about/MlEngine";
import { Footer } from "@/components/about/Footer";
import { Divider } from "@/components/about/shared/Divider";
import { PAGE, INNER } from "@/components/layout";

/* ==================== About Page ==================== */
export default function AboutPage() {
  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <Intro />
      <div className={INNER}>
        <Story />
        <Divider />
        <Differentiators />
        <Divider />
        <MlEngine />
        <Footer />
      </div>
    </main>
  );
}
