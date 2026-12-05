import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope, Unbounded } from "next/font/google";
import { preload } from "react-dom";
import "./globals.css";

const display = Unbounded({ variable: "--font-display", subsets: ["latin", "cyrillic"], weight: ["300", "500", "700"] });
const body = Manrope({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Exoatlas — an interactive atlas of exoplanets",
  description: "A 3D map of every confirmed exoplanet, built on NASA Exoplanet Archive data.",
};

export const viewport: Viewport = { themeColor: "#020208" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  // start downloading the planet catalogue while the JS is still loading
  preload("/data/systems.json", { as: "fetch", crossOrigin: "anonymous" });
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
