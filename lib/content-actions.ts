"use server";

import { updateTag } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin";
import { db } from "@/lib/db";
import { CONTENT_TAG } from "@/lib/content-store";
import {
  ContentError,
  parseCoaches,
  parseCoachingPackages,
  parseCoachingSessions,
  parseGym,
  parseRates,
  parseShakes,
  parseTestimonials,
} from "@/lib/content-validation";

export type SaveResult = { ok: true } | { ok: false; error: string };

async function upsert(section: string, data: unknown) {
  const sql = db();
  await sql`
    INSERT INTO site_content (section, data, updated_at)
    VALUES (${section}, ${sql.json(data as never)}, now())
    ON CONFLICT (section)
    DO UPDATE SET data = EXCLUDED.data, updated_at = now()
  `;
}

/** Validates and stores one content section, then expires the cached site content. */
export async function saveContentSection(section: string, payload: unknown): Promise<SaveResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Your session expired. Please log in again." };
  }

  if (payload === undefined || payload === null) {
    return { ok: false, error: "Nothing to save." };
  }

  try {
    switch (section) {
      case "gym":
        await upsert("gym", parseGym(payload));
        break;
      case "rates":
        await upsert("rates", parseRates(payload));
        break;
      case "coaching": {
        const input = payload as { sessions?: unknown; packages?: unknown };
        const sessions = parseCoachingSessions(input.sessions);
        const packages = parseCoachingPackages(input.packages);
        await upsert("coachingSessions", sessions);
        await upsert("coachingPackages", packages);
        break;
      }
      case "coaches":
        await upsert("coaches", parseCoaches(payload));
        break;
      case "shakes":
        await upsert("shakes", parseShakes(payload));
        break;
      case "testimonials":
        await upsert("testimonials", parseTestimonials(payload));
        break;
      default:
        return { ok: false, error: "Unknown content section." };
    }
  } catch (err) {
    if (err instanceof ContentError) return { ok: false, error: err.message };
    console.error("Failed to save site content:", err);
    return { ok: false, error: "Could not save to the database. Try again in a moment." };
  }

  try {
    updateTag(CONTENT_TAG);
  } catch (err) {
    console.error("Saved content, but cache invalidation failed:", err);
  }

  return { ok: true };
}
