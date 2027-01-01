import type { Metadata, Viewport } from "next";
import { Anton, Barlow, Space_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import V2Nav from "@/components/v2/V2Nav";
import V2Footer from "@/components/v2/V2Footer";
import SiteChrome from "@/components/SiteChrome";
import { COACHING_SESSIONS, GYM, RATES } from "@/lib/content";
import "./globals.css";
import "./v2.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const barlow = Barlow({
  variable: "--font-barlow",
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
  themeColor: "#0b0b0a",
};

export function generateMetadata(): Metadata {
  const city = GYM.location.split(",")[0].trim();
  const brand = `${GYM.name} ${city}`;
  const title = `${brand} — ${GYM.tagline}`;
  const plans = RATES.map((rate) => `${rate.name} ${rate.price}`).join(", ");
  const coachingFrom = COACHING_SESSIONS[0]?.price ?? "";
  const description = `${GYM.name} is ${GYM.location}'s strength training community. ${plans}, personal coaching from ${coachingFrom}. Forge your strength with us.`;
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const shortDescription = `${GYM.location}'s strength training community. ${plans}, personal coaching from ${coachingFrom}.`;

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${anton.variable} ${barlow.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="v2-skip sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-3 focus:font-heading focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-ink"
        >
          Skip to content
        </a>
        <SiteChrome nav={<V2Nav />} footer={<V2Footer gym={GYM} />}>
          <main id="main-content" className="flex-1">
            {children}
          </main>
        </SiteChrome>
        <Analytics />
      </body>
    </html>
  );
}
