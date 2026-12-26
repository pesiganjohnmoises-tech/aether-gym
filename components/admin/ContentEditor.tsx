"use client";

import { useState, useTransition, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { saveContentSection, sendTestInquiryEmail } from "@/lib/content-actions";
import type { EmailStatus } from "@/lib/email";
import {
  COACH_IMAGES,
  SHAKE_IMAGES,
  type Coach,
  type CoachingPackage,
  type CoachingSession,
  type GymInfo,
  type Rate,
  type ScheduleDay,
  type Shake,
  type SiteContent,
  type Testimonial,
} from "@/lib/content";

export type ContentSection = "gym" | "rates" | "coaching" | "coaches" | "shakes" | "testimonials";

const TABS: { id: ContentSection; label: string; hint: string }[] = [
  { id: "gym", label: "Gym & Hours", hint: "Contact details, address, links, and weekly opening hours." },
  { id: "rates", label: "Open Gym Rates", hint: "Walk-in, student, and monthly membership plans." },
  { id: "coaching", label: "Coaching", hint: "1-on-1 sessions, duo sessions, and coaching packages." },
  { id: "coaches", label: "Coaches", hint: "Trainer names, photos, experience, and specialties." },
  { id: "shakes", label: "Protein Shakes", hint: "Flavors, prices, photos, and nutrition info." },
  { id: "testimonials", label: "Testimonials", hint: "Member quotes shown on the home page." },
];

type Status = { ok: boolean; text: string } | null;

function useSectionSave(section: Exclude<ContentSection, "coaching"> | "coaching") {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>(null);

  const save = (payload: unknown) => {
    setStatus(null);
    startTransition(async () => {
      const result = await saveContentSection(section, payload);
      setStatus(
        result.ok
          ? { ok: true, text: "Saved. The website now shows these changes." }
          : { ok: false, text: result.error },
      );
    });
  };

  return { pending, status, save };
}

const labelCls = "mb-1.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55";

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  maxLength = 120,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      <input
        type={type}
        className="field"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
  maxLength = 400,
  hint,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      <textarea
        className="field"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
      />
      {hint && <span className="mt-1.5 block text-[11px] leading-5 text-paper/35">{hint}</span>}
    </label>
  );
}

function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-paper/75">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[#d4b270]"
      />
      {label}
    </label>
  );
}

function ImageSelect({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const list = options.includes(value) ? options : [value, ...options];
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      <select className="field" value={value} onChange={(event) => onChange(event.target.value)}>
        {list.map((option) => (
          <option key={option} value={option}>
            {option.split("/").pop()}
          </option>
        ))}
      </select>
    </label>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-6 border border-white/10 bg-ink-soft/60 p-5 sm:p-7">
      <div className="border-b border-white/10 pb-4">
        <h2 className="font-heading text-lg font-semibold uppercase tracking-[0.08em] text-gold">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-paper/45">{description}</p>}
      </div>
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  );
}

function SaveBar({
  pending,
  status,
  onSave,
}: {
  pending: boolean;
  status: Status;
  onSave: () => void;
}) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
      <button
        type="button"
        onClick={onSave}
        disabled={pending}
        className="btn-gold px-6! py-3! disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
      {status && (
        <p role="status" className={`text-sm leading-6 ${status.ok ? "text-emerald-300" : "text-red-300"}`}>
          {status.ok ? "✓ " : ""}
          {status.text}
        </p>
      )}
    </div>
  );
}

/* ------------------------------- Gym & Hours ------------------------------ */

const WEEK_ROWS = [
  { index: 1, label: "Monday" },
  { index: 2, label: "Tuesday" },
  { index: 3, label: "Wednesday" },
  { index: 4, label: "Thursday" },
  { index: 5, label: "Friday" },
  { index: 6, label: "Saturday" },
  { index: 0, label: "Sunday" },
];

type DayInput = { open: string; close: string; closed: boolean };

function minutesToTimeInput(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function timeInputToMinutes(value: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

function dayToInput(day: ScheduleDay | undefined): DayInput {
  if (!day || day.open === null || day.close === null) {
    return { open: "05:00", close: "21:00", closed: true };
  }
  return { open: minutesToTimeInput(day.open), close: minutesToTimeInput(day.close), closed: false };
}

function EmailTestPanel({ status }: { status: EmailStatus }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const runTest = () => {
    setResult(null);
    startTransition(async () => {
      setResult(await sendTestInquiryEmail());
    });
  };

  return (
    <Panel
      title="Inquiry email notifications"
      description="Every Join form submission is saved to Inquiries and emailed to the address below."
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${status.configured ? "bg-emerald-400" : "bg-amber-400"}`}
        />
        {status.configured ? (
          <p className="max-w-2xl text-sm leading-6 text-paper/70">
            <span className="font-semibold text-emerald-300">Configured.</span> Notifications are sent from{" "}
            <span className="text-paper">{status.sender}</span> to{" "}
            <span className="text-paper">{status.recipient}</span>. The recipient follows the saved Email address
            above (or the INQUIRY_EMAIL env var when set).
          </p>
        ) : (
          <p className="max-w-2xl text-sm leading-6 text-paper/70">
            <span className="font-semibold text-amber-300">Not configured yet.</span> Missing{" "}
            {status.missing.join(" and ")} on this deployment. Add them in Vercel → Settings → Environment
            Variables, then redeploy. Until then, inquiries are still saved to Inquiries.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={runTest}
          disabled={pending}
          className="btn-ghost px-5! py-3! text-[10px]! disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send test email"}
        </button>
        {result && (
          <p role="status" className={`max-w-2xl text-sm leading-6 ${result.ok ? "text-emerald-300" : "text-red-300"}`}>
            {result.ok ? "✓ " : ""}
            {result.message}
          </p>
        )}
      </div>
    </Panel>
  );
}

function GymEditor({ gym, emailStatus }: { gym: GymInfo; emailStatus: EmailStatus }) {
  const { pending, status, save } = useSectionSave("gym");
  const [details, setDetails] = useState({
    location: gym.location,
    motto: gym.motto,
    address: gym.address,
    email: gym.email,
    phone: gym.phone,
    facebook: gym.facebook,
    messenger: gym.messenger,
  });
  const [days, setDays] = useState<DayInput[]>(() =>
    WEEK_ROWS.map((row) => dayToInput(gym.schedule[row.index])),
  );

  const setDetail = (key: keyof typeof details) => (value: string) =>
    setDetails((prev) => ({ ...prev, [key]: value }));
  const setDay = (rowIndex: number, patch: Partial<DayInput>) =>
    setDays((prev) => prev.map((day, index) => (index === rowIndex ? { ...day, ...patch } : day)));

  const onSave = () => {
    const schedule: ScheduleDay[] = Array.from({ length: 7 }, () => ({ open: null, close: null }));
    WEEK_ROWS.forEach((row, rowIndex) => {
      const day = days[rowIndex];
      schedule[row.index] = day.closed
        ? { open: null, close: null }
        : { open: timeInputToMinutes(day.open), close: timeInputToMinutes(day.close) };
    });
    save({ ...details, schedule });
  };

  return (
    <>
      <Panel title="Contact & location" description="Shown in the header areas, contact section, footer, map, and join page.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Location (city / province)" value={details.location} onChange={setDetail("location")} maxLength={80} />
          <TextField label="Motto (marquee + footer)" value={details.motto} onChange={setDetail("motto")} maxLength={160} />
          <TextField label="Email address" type="email" value={details.email} onChange={setDetail("email")} maxLength={120} />
          <TextField label="Phone / mobile (optional)" type="tel" value={details.phone} onChange={setDetail("phone")} maxLength={30} placeholder="09XX XXX XXXX" />
          <TextField label="Street address" value={details.address} onChange={setDetail("address")} maxLength={200} className="sm:col-span-2" />
          <TextField label="Facebook page URL" type="url" value={details.facebook} onChange={setDetail("facebook")} maxLength={300} />
          <TextField label="Messenger link (m.me)" type="url" value={details.messenger} onChange={setDetail("messenger")} maxLength={300} />
        </div>
        <p className="text-xs leading-6 text-paper/40">
          URLs must start with https://. A phone number adds tap-to-call links on the website and in search data. The address also drives the Google Map and &ldquo;Get directions&rdquo; link.
        </p>
      </Panel>

      <Panel
        title="Weekly opening hours"
        description="Used for the Open/Closed badge, the hours list on the contact section, and the home page. Times are Philippine time."
      >
        <div className="space-y-3">
          {WEEK_ROWS.map((row, rowIndex) => {
            const day = days[rowIndex];
            return (
              <div key={row.label} className="grid items-end gap-3 border-b border-white/8 pb-3 sm:grid-cols-[8rem_1fr_1fr_auto]">
                <span className="pb-3 font-heading text-sm font-semibold uppercase tracking-[0.12em] text-paper/75">
                  {row.label}
                </span>
                <label className="block">
                  <span className={labelCls}>Opens</span>
                  <input
                    type="time"
                    className="field disabled:opacity-30"
                    value={day.open}
                    disabled={day.closed}
                    onChange={(event) => setDay(rowIndex, { open: event.target.value })}
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>Closes</span>
                  <input
                    type="time"
                    className="field disabled:opacity-30"
                    value={day.close}
                    disabled={day.closed}
                    onChange={(event) => setDay(rowIndex, { close: event.target.value })}
                  />
                </label>
                <div className="pb-4">
                  <CheckField
                    label="Closed"
                    checked={day.closed}
                    onChange={(checked) => setDay(rowIndex, { closed: checked })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <EmailTestPanel status={emailStatus} />

      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* --------------------------------- Rates --------------------------------- */

type RateDraft = {
  name: string;
  price: string;
  unit: string;
  note: string;
  featuresText: string;
  featured: boolean;
};

function RatesEditor({ rates }: { rates: Rate[] }) {
  const { pending, status, save } = useSectionSave("rates");
  const [plans, setPlans] = useState<RateDraft[]>(() =>
    rates.map((rate) => ({
      name: rate.name,
      price: rate.price,
      unit: rate.unit,
      note: rate.note,
      featuresText: rate.features.join("\n"),
      featured: Boolean(rate.featured),
    })),
  );

  const update = (index: number, patch: Partial<RateDraft>) =>
    setPlans((prev) => prev.map((plan, i) => (i === index ? { ...plan, ...patch } : plan)));

  const onSave = () => {
    save(
      plans.map((plan, index) => ({
        value: rates[index]?.value,
        name: plan.name,
        price: plan.price,
        unit: plan.unit,
        note: plan.note,
        features: plan.featuresText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        featured: plan.featured,
      })),
    );
  };

  return (
    <>
      {plans.map((plan, index) => (
        <Panel
          key={index}
          title={`Plan ${index + 1}${plan.name ? ` — ${plan.name}` : ""}`}
          description="Shown on the home page, the Rates page, and the Join form."
        >
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Plan name" value={plan.name} onChange={(value) => update(index, { name: value })} maxLength={60} />
            <TextField label="Price" value={plan.price} onChange={(value) => update(index, { price: value })} maxLength={20} placeholder="₱850" />
            <TextField label="Unit" value={plan.unit} onChange={(value) => update(index, { unit: value })} maxLength={40} placeholder="per month" />
          </div>
          <TextAreaField label="Short description" rows={2} value={plan.note} onChange={(value) => update(index, { note: value })} maxLength={240} />
          <TextAreaField
            label="What's included"
            rows={4}
            value={plan.featuresText}
            onChange={(value) => update(index, { featuresText: value })}
            maxLength={900}
            hint="One feature per line. Shown on the Rates page."
          />
          <CheckField
            label="Mark as featured / most popular"
            checked={plan.featured}
            onChange={(checked) => update(index, { featured: checked })}
          />
        </Panel>
      ))}
      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* -------------------------------- Coaching ------------------------------- */

type SessionDraft = { name: string; price: string; unit: string; note: string };
type PackageDraft = { sessions: string; price: string; perSession: string; savings: string; featured: boolean };

function CoachingEditor({
  sessions,
  packages,
}: {
  sessions: CoachingSession[];
  packages: CoachingPackage[];
}) {
  const { pending, status, save } = useSectionSave("coaching");
  const [sessionDrafts, setSessionDrafts] = useState<SessionDraft[]>(() =>
    sessions.map((session) => ({
      name: session.name,
      price: session.price,
      unit: session.unit,
      note: session.note,
    })),
  );
  const [packageDrafts, setPackageDrafts] = useState<PackageDraft[]>(() =>
    packages.map((item) => ({
      sessions: item.sessions,
      price: item.price,
      perSession: item.perSession,
      savings: item.savings,
      featured: Boolean(item.featured),
    })),
  );

  const updateSession = (index: number, patch: Partial<SessionDraft>) =>
    setSessionDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const updatePackage = (index: number, patch: Partial<PackageDraft>) =>
    setPackageDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const onSave = () => {
    save({
      sessions: sessionDrafts.map((item, index) => ({ ...item, value: sessions[index]?.value })),
      packages: packageDrafts.map((item, index) => ({ ...item, value: packages[index]?.value })),
    });
  };

  return (
    <>
      <Panel title="Coaching sessions" description="Pay-per-session options shown on the Rates page and Join form.">
        <div className="grid gap-5 md:grid-cols-2">
          {sessionDrafts.map((session, index) => (
            <div key={index} className="space-y-4 border border-white/10 bg-ink p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Session {index + 1}</p>
              <TextField label="Session name" value={session.name} onChange={(value) => updateSession(index, { name: value })} maxLength={60} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Price" value={session.price} onChange={(value) => updateSession(index, { price: value })} maxLength={20} />
                <TextField label="Unit" value={session.unit} onChange={(value) => updateSession(index, { unit: value })} maxLength={40} />
              </div>
              <TextAreaField label="Short description" rows={2} value={session.note} onChange={(value) => updateSession(index, { note: value })} maxLength={240} />
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Coaching packages" description="Discounted multi-session packages shown on the Rates page and Join form.">
        <div className="grid gap-5 lg:grid-cols-3">
          {packageDrafts.map((item, index) => (
            <div key={index} className="space-y-4 border border-white/10 bg-ink p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Package {index + 1}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Sessions" type="number" value={item.sessions} onChange={(value) => updatePackage(index, { sessions: value })} maxLength={4} />
                <TextField label="Price" value={item.price} onChange={(value) => updatePackage(index, { price: value })} maxLength={20} />
              </div>
              <TextField label="Per-session price" value={item.perSession} onChange={(value) => updatePackage(index, { perSession: value })} maxLength={60} />
              <TextField label="Savings label" value={item.savings} onChange={(value) => updatePackage(index, { savings: value })} maxLength={40} placeholder="Save ₱200" />
              <CheckField label="Best value badge" checked={item.featured} onChange={(checked) => updatePackage(index, { featured: checked })} />
            </div>
          ))}
        </div>
        <p className="text-xs leading-6 text-paper/40">
          Keep the savings labels in the &ldquo;Save ₱…&rdquo; format — the home page highlights the largest saving.
        </p>
      </Panel>

      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* -------------------------------- Coaches -------------------------------- */

type CoachDraft = {
  name: string;
  image: string;
  gymYears: string;
  coachingYears: string;
  specialtiesText: string;
  intro: string;
};

function CoachesEditor({ coaches }: { coaches: Coach[] }) {
  const { pending, status, save } = useSectionSave("coaches");
  const [drafts, setDrafts] = useState<CoachDraft[]>(() =>
    coaches.map((coach) => ({
      name: coach.name,
      image: coach.image,
      gymYears: coach.gymYears,
      coachingYears: coach.coachingYears,
      specialtiesText: coach.specialties.join("\n"),
      intro: coach.intro,
    })),
  );

  const update = (index: number, patch: Partial<CoachDraft>) =>
    setDrafts((prev) => prev.map((coach, i) => (i === index ? { ...coach, ...patch } : coach)));
  const remove = (index: number) => setDrafts((prev) => prev.filter((_, i) => i !== index));
  const add = () =>
    setDrafts((prev) => [
      ...prev,
      { name: "", image: COACH_IMAGES[0], gymYears: "", coachingYears: "", specialtiesText: "", intro: "" },
    ]);

  const onSave = () => {
    save(
      drafts.map((coach) => ({
        name: coach.name,
        image: coach.image,
        gymYears: coach.gymYears,
        coachingYears: coach.coachingYears,
        specialties: coach.specialtiesText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        intro: coach.intro,
      })),
    );
  };

  return (
    <>
      <Panel title="Coaches" description="Shown on the home page, the About page, and the Join form.">
        <div className="space-y-5">
          {drafts.map((coach, index) => (
            <div key={index} className="space-y-4 border border-white/10 bg-ink p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">
                  Coach {String(index + 1).padStart(2, "0")}
                </p>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={drafts.length === 1}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-300 transition-colors hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Remove
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" value={coach.name} onChange={(value) => update(index, { name: value })} maxLength={80} />
                <ImageSelect
                  label="Photo"
                  value={coach.image}
                  options={COACH_IMAGES}
                  onChange={(value) => update(index, { image: value })}
                />
                <TextField label="Years in gym" value={coach.gymYears} onChange={(value) => update(index, { gymYears: value })} maxLength={10} />
                <TextField label="Years coaching" value={coach.coachingYears} onChange={(value) => update(index, { coachingYears: value })} maxLength={10} />
              </div>
              <TextAreaField
                label="Specialties"
                rows={4}
                value={coach.specialtiesText}
                onChange={(value) => update(index, { specialtiesText: value })}
                maxLength={900}
                hint="One specialty per line."
              />
              <TextAreaField label="Short intro" rows={3} value={coach.intro} onChange={(value) => update(index, { intro: value })} maxLength={400} />
              <div className="overflow-hidden border border-white/10 bg-black">
                <Image src={coach.image} alt="" width={640} height={360} className="h-36 w-full object-cover object-top" />
              </div>
            </div>
          ))}
          {drafts.length === 0 && <p className="text-sm text-paper/45">No coaches yet. Add one below.</p>}
        </div>
        <button type="button" onClick={add} className="btn-ghost self-start px-5! py-3! text-[10px]!" disabled={drafts.length >= 12}>
          + Add coach
        </button>
        <p className="text-xs leading-6 text-paper/40">
          Photos use the existing images on the site. Keep at least one coach.
        </p>
      </Panel>
      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* --------------------------------- Shakes -------------------------------- */

function ShakesEditor({ shakes }: { shakes: Shake[] }) {
  const { pending, status, save } = useSectionSave("shakes");
  const [drafts, setDrafts] = useState<Shake[]>(() => shakes.map((shake) => ({ ...shake })));

  const update = (index: number, patch: Partial<Shake>) =>
    setDrafts((prev) => prev.map((shake, i) => (i === index ? { ...shake, ...patch } : shake)));
  const remove = (index: number) => setDrafts((prev) => prev.filter((_, i) => i !== index));
  const add = () =>
    setDrafts((prev) => [
      ...prev,
      {
        name: "",
        price: "",
        protein: "",
        carbs: "",
        fat: "",
        calories: "",
        image: SHAKE_IMAGES[prev.length % SHAKE_IMAGES.length],
      },
    ]);

  const onSave = () => save(drafts);

  return (
    <>
      <Panel title="Protein shakes" description="Shown on the home page Fuel Station section.">
        <div className="grid gap-5 md:grid-cols-2">
          {drafts.map((shake, index) => (
            <div key={index} className="space-y-4 border border-white/10 bg-ink p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Shake {index + 1}</p>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-300 transition-colors hover:text-red-200"
                >
                  Remove
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" value={shake.name} onChange={(value) => update(index, { name: value })} maxLength={60} />
                <TextField label="Price" value={shake.price} onChange={(value) => update(index, { price: value })} maxLength={20} placeholder="₱150" />
                <ImageSelect
                  label="Photo"
                  value={shake.image}
                  options={SHAKE_IMAGES}
                  onChange={(value) => update(index, { image: value })}
                  className="sm:col-span-2"
                />
                <TextField label="Protein" value={shake.protein} onChange={(value) => update(index, { protein: value })} maxLength={20} />
                <TextField label="Carbs" value={shake.carbs} onChange={(value) => update(index, { carbs: value })} maxLength={20} />
                <TextField label="Fat" value={shake.fat} onChange={(value) => update(index, { fat: value })} maxLength={20} />
                <TextField label="Energy / calories" value={shake.calories} onChange={(value) => update(index, { calories: value })} maxLength={30} />
              </div>
            </div>
          ))}
          {drafts.length === 0 && <p className="text-sm text-paper/45">No shakes listed. Add one below.</p>}
        </div>
        <button type="button" onClick={add} className="btn-ghost self-start px-5! py-3! text-[10px]!" disabled={drafts.length >= 20}>
          + Add shake
        </button>
      </Panel>
      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* ------------------------------ Testimonials ----------------------------- */

function TestimonialsEditor({ testimonials }: { testimonials: Testimonial[] }) {
  const { pending, status, save } = useSectionSave("testimonials");
  const [drafts, setDrafts] = useState<Testimonial[]>(() => testimonials.map((item) => ({ ...item })));

  const update = (index: number, patch: Partial<Testimonial>) =>
    setDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const remove = (index: number) => setDrafts((prev) => prev.filter((_, i) => i !== index));
  const add = () => setDrafts((prev) => [...prev, { quote: "", name: "" }]);

  const onSave = () => save(drafts);

  return (
    <>
      <Panel title="Testimonials" description="Member quotes shown in the home page community section.">
        <div className="grid gap-5 md:grid-cols-2">
          {drafts.map((item, index) => (
            <div key={index} className="space-y-4 border border-white/10 bg-ink p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Quote {index + 1}</p>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-300 transition-colors hover:text-red-200"
                >
                  Remove
                </button>
              </div>
              <TextAreaField label="Quote" rows={4} value={item.quote} onChange={(value) => update(index, { quote: value })} maxLength={400} />
              <TextField
                label="Attribution"
                value={item.name}
                onChange={(value) => update(index, { name: value })}
                maxLength={80}
                placeholder="Member since 2024"
              />
            </div>
          ))}
          {drafts.length === 0 && <p className="text-sm text-paper/45">No testimonials yet. Add one below.</p>}
        </div>
        <button type="button" onClick={add} className="btn-ghost self-start px-5! py-3! text-[10px]!" disabled={drafts.length >= 20}>
          + Add testimonial
        </button>
      </Panel>
      <SaveBar pending={pending} status={status} onSave={onSave} />
    </>
  );
}

/* --------------------------------- Page ---------------------------------- */

export default function ContentEditor({
  content,
  section,
  emailStatus,
}: {
  content: SiteContent;
  section: ContentSection;
  emailStatus: EmailStatus;
}) {
  const activeTab = TABS.find((tab) => tab.id === section) ?? TABS[0];

  return (
    <div className="mt-8">
      <nav aria-label="Content sections" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = tab.id === section;
          return (
            <Link
              key={tab.id}
              href={`/admin/content?section=${tab.id}`}
              aria-current={active ? "page" : undefined}
              className={`border px-4 py-2 font-heading text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                active
                  ? "border-gold bg-gold text-ink"
                  : "border-white/15 text-paper/60 hover:border-gold/50 hover:text-gold"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <p className="mt-5 text-sm leading-6 text-paper/45">{activeTab.hint}</p>

      <div key={section}>
        {section === "gym" && <GymEditor gym={content.gym} emailStatus={emailStatus} />}
        {section === "rates" && <RatesEditor rates={content.rates} />}
        {section === "coaching" && (
          <CoachingEditor sessions={content.coachingSessions} packages={content.coachingPackages} />
        )}
        {section === "coaches" && <CoachesEditor coaches={content.coaches} />}
        {section === "shakes" && <ShakesEditor shakes={content.shakes} />}
        {section === "testimonials" && <TestimonialsEditor testimonials={content.testimonials} />}
      </div>
    </div>
  );
}
