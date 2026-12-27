import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONTENT, type SiteContent } from "../lib/content.ts";
import { buildGymJsonLd } from "../lib/structured-data.ts";

const base = "https://aethergym-tagudin.vercel.app";

type JsonLd = {
  "@type": string;
  "@id": string;
  url: string;
  telephone?: string;
  priceRange?: string;
  address: { addressLocality: string; addressRegion: string; addressCountry: string };
  openingHoursSpecification: { dayOfWeek: string; opens: string; closes: string }[];
  hasOfferCatalog: { itemListElement: { name: string; price: number; priceCurrency: string }[] };
  sameAs: string[];
  hasMap: string;
  image: string;
  logo: string;
};

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return { ...structuredClone(DEFAULT_CONTENT), ...overrides };
}

test("buildGymJsonLd describes the gym, address, hours, and offers", () => {
  const ld = buildGymJsonLd(content(), base) as unknown as JsonLd;

  assert.equal(ld["@type"], "ExerciseGym");
  assert.equal(ld["@id"], `${base}/#gym`);
  assert.equal(ld.url, base);
  assert.equal(ld.address.addressLocality, "Tagudin");
  assert.equal(ld.address.addressRegion, "Ilocos Sur");
  assert.equal(ld.address.addressCountry, "PH");
  assert.equal(ld.logo, `${base}/icons/icon-512.png`);
  assert.equal(ld.image, `${base}/images/og-cover.jpg`);
  assert.match(ld.hasMap, /PB%20Building/);

  // Sunday is closed in the default schedule, so only 6 opening-hours entries.
  assert.equal(ld.openingHoursSpecification.length, 6);
  const monday = ld.openingHoursSpecification.find((entry) => entry.dayOfWeek === "Monday");
  assert.deepEqual(monday, { "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "05:00", closes: "21:00" });
  const saturday = ld.openingHoursSpecification.find((entry) => entry.dayOfWeek === "Saturday");
  assert.equal(saturday?.opens, "06:00");
  assert.equal(saturday?.closes, "20:00");
  assert.equal(ld.openingHoursSpecification.some((entry) => entry.dayOfWeek === "Sunday"), false);

  const offers = ld.hasOfferCatalog.itemListElement;
  assert.equal(offers.length, 8);
  assert.equal(offers[0].name, "Walk-in");
  assert.equal(offers[0].price, 70);
  assert.equal(offers[0].priceCurrency, "PHP");
  assert.equal(offers[7].price, 3900);
  assert.equal(ld.priceRange, "₱70–₱3,900");
  assert.deepEqual(ld.sameAs, [DEFAULT_CONTENT.gym.facebook]);
  assert.equal(ld.telephone, undefined);
});

test("buildGymJsonLd reflects live admin edits (phone, hours, prices)", () => {
  const edited = content({
    gym: {
      ...DEFAULT_CONTENT.gym,
      phone: "0936 627 0200",
      schedule: [
        { open: 420, close: 1140 }, // Sunday now open
        { open: 420, close: 1260 },
        { open: 420, close: 1260 },
        { open: 420, close: 1260 },
        { open: 420, close: 1260 },
        { open: 420, close: 1260 },
        { open: 420, close: 1260 },
      ],
    },
    coachingPackages: DEFAULT_CONTENT.coachingPackages.map((pkg, index) =>
      index === 2 ? { ...pkg, price: "₱4,200" } : pkg,
    ),
  });

  const ld = buildGymJsonLd(edited, base) as unknown as JsonLd;

  assert.equal(ld.telephone, "0936 627 0200");
  assert.equal(ld.openingHoursSpecification.length, 7);
  const sunday = ld.openingHoursSpecification.find((entry) => entry.dayOfWeek === "Sunday");
  assert.equal(sunday?.opens, "07:00");
  assert.equal(sunday?.closes, "19:00");
  assert.equal(ld.priceRange, "₱70–₱4,200");
  assert.equal(ld.hasOfferCatalog.itemListElement[7].price, 4200);
});
