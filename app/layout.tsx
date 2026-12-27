import type { Metadata, Viewport } from "next";
import { Anton, Oswald, Space_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import MessengerButton from "@/components/MessengerButton";
import SmoothScroll from "@/components/SmoothScroll";
import { getContent } from "@/lib/content-store";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aethergym-tagudin.vercel.app";

export const viewport: Viewport = {
  themeColor: "#060608",
};

export async function generateMetadata(): Promise<Metadata> {
  const { gym, rates, coachingSessions } = await getContent();
  const city = gym.location.split(",")[0].trim();
  const brand = `${gym.name} ${city}`;
  const title = `${brand} — ${gym.tagline}`;
  const plans = rates.map((rate) => `${rate.name} ${rate.price}`).join(", ");
  const coachingFrom = coachingSessions[0]?.price ?? "";
  const description = `${gym.name} is ${gym.location}'s strength training community. ${plans}, personal coaching from ${coachingFrom}. Forge your strength with us.`;
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const shortDescription = `${gym.location}'s strength training community. ${plans}, personal coaching from ${coachingFrom}.`;

  return {
    metadataBase: new URL(siteUrl),
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
    title: {
      default: title,
      template: `%s — ${brand}`,
    },
    description,
    openGraph: {
      type: "website",
      siteName: brand,
      title,
      description: shortDescription,
      url: siteUrl,
      locale: "en_PH",
      images: [
        {
          url: "/images/og-cover.jpg",
          width: 1200,
          height: 630,
          alt: `${brand} — rates, location, coaches, and equipment`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: shortDescription,
      images: ["/images/og-cover.jpg"],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { gym } = await getContent();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${anton.variable} ${oswald.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-3 focus:font-heading focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-ink"
        >
          Skip to content
        </a>
        <div className="grain-overlay" aria-hidden="true" />
        <SmoothScroll />
        <Nav schedule={gym.schedule} />
        <main id="main-content" className="flex-1">{children}</main>
        <Footer gym={gym} />
        <MessengerButton href={gym.messenger} />
        <Analytics />
      </body>
    </html>
  );
}
