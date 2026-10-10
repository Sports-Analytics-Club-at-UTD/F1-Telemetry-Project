import type { Metadata } from "next";
import AppShell from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrackSense | F1 Analytics",
  description: "TrackSense — Advanced Formula 1 Analytics Platform",
  icons: {
    icon: "/tracksense.svg",
  },
};

/* ==================== Root Layout ==================== */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script src="https://kit.fontawesome.com/XXXXXXXX.js" crossOrigin="anonymous" async />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
