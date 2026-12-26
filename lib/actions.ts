"use server";

import { redirect } from "next/navigation";
import { getContent } from "@/lib/content-store";
import { db } from "@/lib/db";
import { sendInquiryEmail } from "@/lib/email";
import { interestOptions } from "@/lib/interest-options";

export type LeadState = { error?: string };

/**
 * Saves a join inquiry into the `leads` table, emails the gym about it, then
 * redirects back to /join with a success flag. Plain <form action={...}> — no
 * client JS required.
 */
export async function submitLead(formData: FormData): Promise<void> {
  // Honeypot: real visitors never see this field. Pretend success for bots.
  if (String(formData.get("company") ?? "").trim()) {
    redirect("/join?submitted=1");
  }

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

  // Plan keys and labels come from the current site content, so admin edits stay in sync.
  const content = await getContent();
  const selected = interestOptions(content).all.find((item) => item.value === interest);
  if (!selected) {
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

  // Email the gym after the lead is safely saved. sendInquiryEmail never throws,
  // so missing mail config or a Gmail hiccup still lets the inquiry succeed.
  await sendInquiryEmail(
    { name, phone, email, interestLabel: selected.label, message },
    content.gym,
  );

  redirect("/join?submitted=1");
}
