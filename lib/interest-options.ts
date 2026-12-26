import type { SiteContent } from "@/lib/content";

export type InterestOption = { value: string; label: string };

/**
 * Plan options for the Join form and inquiry emails, built from editable
 * site content so admin price/name edits stay in sync everywhere.
 */
export function interestOptions(
  content: Pick<SiteContent, "rates" | "coachingSessions" | "coachingPackages">,
): { openGym: InterestOption[]; coaching: InterestOption[]; all: InterestOption[] } {
  const openGym = content.rates.map((rate) => ({
    value: rate.value,
    label: `${rate.name} — ${rate.price} ${rate.unit}`,
  }));
  const coaching = [
    ...content.coachingSessions.map((session) => ({
      value: session.value,
      label: session.unit.startsWith("₱")
        ? `${session.name} — ${session.price} (${session.unit})`
        : `${session.name} — ${session.price} ${session.unit}`,
    })),
    ...content.coachingPackages.map((item) => ({
      value: item.value,
      label: `${item.sessions} Coaching Sessions — ${item.price}`,
    })),
  ];
  return { openGym, coaching, all: [...openGym, ...coaching] };
}
