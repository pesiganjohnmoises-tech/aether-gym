import type { SiteContent } from "@/lib/content";

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function hhmm(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function priceNumber(value: string): number | null {
  const digits = value.replace(/[^\d.]/g, "");
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * JSON-LD for Google's local business understanding: gym info, opening hours,
 * and the current offers (rates, coaching) from the editable site content.
 */
export function buildGymJsonLd(content: SiteContent, siteUrl: string): Record<string, unknown> {
  const { gym, rates, coachingSessions, coachingPackages } = content;
  const base = siteUrl.replace(/\/$/, "");
  const [city, ...regionParts] = gym.location.split(",").map((part) => part.trim());
  const region = regionParts.join(", ") || "Ilocos Sur";

  const openingHours = gym.schedule
    .map((day, index) =>
      day.open !== null && day.close !== null
        ? {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: SCHEMA_DAYS[index],
            opens: hhmm(day.open),
            closes: hhmm(day.close),
          }
        : null,
    )
    .filter(Boolean);

  const offers = [
    ...rates.map((rate) => ({ name: rate.name, price: rate.price, unit: rate.unit, note: rate.note })),
    ...coachingSessions.map((session) => ({ name: session.name, price: session.price, unit: session.unit, note: session.note })),
    ...coachingPackages.map((item) => ({
      name: `${item.sessions}-session coaching package`,
      price: item.price,
      unit: item.perSession,
      note: item.savings,
    })),
  ]
    .map((offer, index) => {
      const price = priceNumber(offer.price);
      if (price === null) return null;
      return {
        "@type": "Offer",
        "@id": `${base}/#offer-${index + 1}`,
        name: offer.name,
        description: `${offer.note} (${offer.unit})`,
        price,
        priceCurrency: "PHP",
        itemOffered: { "@type": "Service", name: offer.name },
      };
    })
    .filter(Boolean);

  const allPrices = offers
    .map((offer) => (offer && typeof offer === "object" && "price" in offer ? Number(offer.price) : NaN))
    .filter((price) => Number.isFinite(price));
  const priceRange =
    allPrices.length > 0 ? `₱${Math.min(...allPrices).toLocaleString("en-US")}–₱${Math.max(...allPrices).toLocaleString("en-US")}` : undefined;

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    "@id": `${base}/#gym`,
    name: `${gym.name} ${city}`,
    alternateName: gym.name,
    description: `${gym.name} is ${gym.location}'s strength training community — gym memberships, walk-ins, personal coaching, and protein shakes.`,
    url: base,
    logo: `${base}/icons/icon-512.png`,
    image: `${base}/images/og-cover.jpg`,
    email: gym.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: gym.address,
      addressLocality: city,
      addressRegion: region,
      addressCountry: "PH",
    },
    areaServed: city,
    openingHoursSpecification: openingHours,
    sameAs: [gym.facebook],
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${gym.address}, Philippines`)}`,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Memberships & Coaching",
      itemListElement: offers,
    },
  };

  if (gym.phone) jsonLd.telephone = gym.phone;
  if (priceRange) jsonLd.priceRange = priceRange;

  return jsonLd;
}
