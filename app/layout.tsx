import type { Metadata } from "next";
import { Anton, Oswald, Space_Mono } from "next/font/google";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Aether Gym Tagudin — Forge Your Strength",
    template: "%s — Aether Gym Tagudin",
  },
  description:
    "Aether Gym is Tagudin, Ilocos Sur's strength training community. Monthly student and regular memberships, walk-ins, and personal coaching. Forge your strength with us.",
  openGraph: {
    type: "website",
    siteName: "Aether Gym Tagudin",
    title: "Aether Gym Tagudin — Forge Your Strength",
    description:
      "Tagudin's strength training community. Student ₱800/mo, Regular ₱850/mo, walk-ins ₱70, personal coaching.",
    url: siteUrl,
    locale: "en_PH",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${anton.variable} ${oswald.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('has-motion');" }} />
        <noscript>
          <style>{"[data-hero-intro]{opacity:1!important}"}</style>
        </noscript>
        <div className="grain-overlay" aria-hidden="true" />
        <SmoothScroll />
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
