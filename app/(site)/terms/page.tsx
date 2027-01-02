import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms for using Aether Gym Tagudin's facilities and website.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <p className="kicker">Legal</p>
      <h1 className="mt-3 font-display text-5xl uppercase tracking-[0.04em]">
        Terms of <span className="text-gold">Service</span>
      </h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-paper/75">
        <p>Last updated: December 2026</p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Memberships</h2>
        <p>
          Monthly memberships run from your first day and are payable in advance.
          The student rate requires a valid school ID. Membership fees are
          non-transferable and non-refundable.
        </p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Walk-ins</h2>
        <p>
          Walk-in passes are valid for one session on the day of purchase and
          include full use of the open training floor.
        </p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Gym rules</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Rerack your weights. Respect the equipment and the people.</li>
          <li>Train at your own risk; use spotting and proper form.</li>
          <li>Report damaged or malfunctioning equipment to staff immediately.</li>
          <li>
            Memberships may be suspended for conduct that endangers or harasses
            others.
          </li>
        </ul>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Website inquiries</h2>
        <p>
          Submitting an inquiry through this website does not guarantee
          membership. Our team will contact you to complete registration.
        </p>
      </div>
    </section>
  );
}
