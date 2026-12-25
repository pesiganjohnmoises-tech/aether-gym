"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export type LeadState = { error?: string };

/**
 * Saves a join inquiry into the `leads` table, then redirects back to /join
 * with a success flag. Plain <form action={...}> — no client JS required.
 */
export async function submitLead(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const interest = String(formData.get("interest") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  // Basic validation — server side, never trust the client
  if (name.length < 2 || name.length > 120) {
    redirect("/join?error=1");
  }
  if (phone.length < 7 || phone.length > 30) {
    redirect("/join?error=2");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/join?error=3");
  }
  const allowedInterests = [
    "student",
    "regular",
    "walkin",
    "coaching",
    "coaching-duo",
    "coaching-8",
    "coaching-16",
    "coaching-20",
  ];
  if (!allowedInterests.includes(interest)) {
    redirect("/join?error=4");
  }

  try {
    await db()`
      INSERT INTO leads (name, phone, email, interest, message)
      VALUES (${name}, ${phone}, ${email || null}, ${interest}, ${message || null})
    `;
  } catch (err) {
    // Database not configured/unreachable — log and let the user know to
    // contact directly instead of crashing.
    console.error("Failed to save lead:", err);
    redirect("/join?error=5");
  }

  redirect("/join?submitted=1");
}
