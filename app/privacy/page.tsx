import type { Metadata } from "next";
import { getContent } from "@/lib/content-store";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Aether Gym Tagudin collects, uses, and protects your personal information.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const { gym } = await getContent();

  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <p className="kicker">Legal</p>
      <h1 className="mt-3 font-display text-5xl uppercase tracking-[0.04em]">
        Privacy <span className="text-gold">Policy</span>
      </h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-paper/75">
        <p>Last updated: December 2026</p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">What we collect</h2>
        <p>
          When you send an inquiry through this website, we collect your name,
          mobile number, optional email address, the plan you&apos;re interested
          in, and any message you include.
        </p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">How we use it</h2>
        <p>
          We use your details only to respond to your inquiry, process your
          membership, and communicate gym updates relevant to you. We do not
          sell or share your information with third parties.
        </p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Your rights</h2>
        <p>
          You may ask us to update or delete your information at any time by
          contacting us at <a href={`mailto:${gym.email}`} className="text-gold hover:underline">{gym.email}</a> or through our Facebook page. We keep
          inquiry records only as long as needed to serve you.
        </p>
        <h2 className="font-heading text-lg font-semibold tracking-wide text-gold">Cookies</h2>
        <p>
          This site does not use advertising or tracking cookies. We store no
          personal data in your browser.
        </p>
      </div>
    </section>
  );
}
