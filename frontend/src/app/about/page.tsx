"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Intro } from "@/components/about/Intro";
import { Team } from "@/components/about/Team";
import { Story } from "@/components/about/Story";
import { Differentiators } from "@/components/about/Differentiators";
import { MlEngine } from "@/components/about/MlEngine";
import { TechStack } from "@/components/about/TechStack";
import { Roadmap } from "@/components/about/Roadmap";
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
        <Team />
        <Divider />
        <Story />
        <Divider />
        <Differentiators />
        <Divider />
        <MlEngine />
        <Divider />
        <TechStack />
        <Divider />
        <Roadmap />
        <Footer />
      </div>
    </main>
  );
}
