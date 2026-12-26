import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { DEFAULT_CONTENT, type SiteContent } from "@/lib/content";
import {
  parseCoaches,
  parseCoachingPackages,
  parseCoachingSessions,
  parseGym,
  parseRates,
  parseShakes,
  parseTestimonials,
} from "@/lib/content-validation";

export const CONTENT_TAG = "site-content";

type ContentRow = { section: string; data: unknown };

function defaults(): SiteContent {
  return {
    gym: DEFAULT_CONTENT.gym,
    rates: DEFAULT_CONTENT.rates,
    coachingSessions: DEFAULT_CONTENT.coachingSessions,
    coachingPackages: DEFAULT_CONTENT.coachingPackages,
    coaches: DEFAULT_CONTENT.coaches,
    shakes: DEFAULT_CONTENT.shakes,
    testimonials: DEFAULT_CONTENT.testimonials,
  };
}

/**
 * Uncached read straight from Postgres. Any missing or invalid section falls
 * back to the defaults in lib/content.ts, so a DB hiccup never breaks the site.
 */
export async function readContent(): Promise<SiteContent> {
  const content = defaults();

  let rows: ContentRow[];
  try {
    rows = (await db()`SELECT section, data FROM site_content`) as unknown as ContentRow[];
  } catch (err) {
    console.error("Could not load site content; serving defaults:", err);
    return content;
  }

  for (const row of rows) {
    try {
      switch (row.section) {
        case "gym":
          content.gym = parseGym(row.data);
          break;
        case "rates":
          content.rates = parseRates(row.data);
          break;
        case "coachingSessions":
          content.coachingSessions = parseCoachingSessions(row.data);
          break;
        case "coachingPackages":
          content.coachingPackages = parseCoachingPackages(row.data);
          break;
        case "coaches":
          content.coaches = parseCoaches(row.data);
          break;
        case "shakes":
          content.shakes = parseShakes(row.data);
          break;
        case "testimonials":
          content.testimonials = parseTestimonials(row.data);
          break;
      }
    } catch (err) {
      console.error(`Ignoring invalid stored content for "${row.section}":`, err);
    }
  }

  return content;
}

/**
 * Cached content for every public page. Admin saves call updateTag(CONTENT_TAG)
 * so edits appear immediately, and the "hours" profile refreshes stale caches
 * on its own as a safety net.
 */
export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  return readContent();
}
