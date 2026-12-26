// Server-side validation for admin-edited site content.
// Same parsers run on save (errors shown to admin) and on read (invalid rows fall back to defaults).

import {
  COACH_IMAGES,
  DEFAULT_CONTENT,
  SHAKE_IMAGES,
  type Coach,
  type CoachingPackage,
  type CoachingSession,
  type GymInfo,
  type Rate,
  type ScheduleDay,
  type Shake,
  type Testimonial,
} from "@/lib/content";

export class ContentError extends Error {}

type Obj = Record<string, unknown>;

function obj(value: unknown, label: string): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ContentError(`${label} is invalid.`);
  }
  return value as Obj;
}

function text(value: unknown, label: string, max: number): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) throw new ContentError(`${label} is required.`);
  if (s.length > max) throw new ContentError(`${label} is too long (max ${max} characters).`);
  return s;
}

function list(value: unknown, label: string, maxItems: number): unknown[] {
  if (!Array.isArray(value)) throw new ContentError(`${label} is invalid.`);
  if (value.length > maxItems) throw new ContentError(`${label} has too many items (max ${maxItems}).`);
  return value;
}

function textList(value: unknown, label: string, maxItems: number, maxLen: number): string[] {
  return list(value, label, maxItems).map((item, index) => text(item, `${label} item ${index + 1}`, maxLen));
}

function bool(value: unknown): boolean {
  return value === true;
}

function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ContentError(`${label} is invalid.`);
  }
  return value;
}

function optionalPhone(value: unknown): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) return "";
  if (!/^[0-9+()\-\s.]{7,30}$/.test(s)) {
    throw new ContentError("Phone number is invalid — use digits, spaces, +, -, parentheses, and dots only.");
  }
  return s;
}

function webUrl(value: unknown, label: string): string {
  const s = text(value, label, 300);
  if (!/^https?:\/\/\S+$/i.test(s)) throw new ContentError(`${label} must start with https://`);
  return s;
}

export function parseGym(input: unknown): GymInfo {
  const o = obj(input, "Gym details");
  const scheduleRaw = list(o.schedule, "Schedule", 7);
  if (scheduleRaw.length !== 7) {
    throw new ContentError("Schedule must include all seven days (Sunday to Saturday).");
  }
  const schedule: ScheduleDay[] = scheduleRaw.map((item, index) => {
    const day = obj(item, `Schedule day ${index + 1}`);
    if (day.open === null && day.close === null) return { open: null, close: null };
    const open = integer(day.open, "Opening time", 0, 1439);
    const close = integer(day.close, "Closing time", 0, 1440);
    if (close <= open) throw new ContentError("Closing time must be after the opening time.");
    return { open, close };
  });

  return {
    ...DEFAULT_CONTENT.gym,
    location: text(o.location, "Location", 80),
    motto: text(o.motto, "Motto", 160),
    address: text(o.address, "Address", 200),
    email: text(o.email, "Email", 120),
    phone: optionalPhone(o.phone),
    facebook: webUrl(o.facebook, "Facebook page URL"),
    messenger: webUrl(o.messenger, "Messenger link"),
    schedule,
  };
}

const RATE_VALUES = ["walkin", "student", "regular"] as const;

export function parseRates(input: unknown): Rate[] {
  const items = list(input, "Rates", RATE_VALUES.length);
  if (items.length !== RATE_VALUES.length) {
    throw new ContentError(`Rates must have exactly ${RATE_VALUES.length} plans.`);
  }
  return items.map((item, index) => {
    const o = obj(item, `Plan ${index + 1}`);
    return {
      value: RATE_VALUES[index],
      name: text(o.name, `Plan ${index + 1} name`, 60),
      price: text(o.price, `Plan ${index + 1} price`, 20),
      unit: text(o.unit, `Plan ${index + 1} unit`, 40),
      note: text(o.note, `Plan ${index + 1} note`, 240),
      features: textList(o.features, `Plan ${index + 1} features`, 8, 120),
      featured: bool(o.featured),
    };
  });
}

const SESSION_VALUES = ["coaching", "coaching-duo"] as const;

export function parseCoachingSessions(input: unknown): CoachingSession[] {
  const items = list(input, "Coaching sessions", SESSION_VALUES.length);
  if (items.length !== SESSION_VALUES.length) {
    throw new ContentError(`Coaching sessions must have exactly ${SESSION_VALUES.length} options.`);
  }
  return items.map((item, index) => {
    const o = obj(item, `Session ${index + 1}`);
    return {
      value: SESSION_VALUES[index],
      name: text(o.name, `Session ${index + 1} name`, 60),
      price: text(o.price, `Session ${index + 1} price`, 20),
      unit: text(o.unit, `Session ${index + 1} unit`, 40),
      note: text(o.note, `Session ${index + 1} note`, 240),
    };
  });
}

const PACKAGE_VALUES = ["coaching-8", "coaching-16", "coaching-20"] as const;

export function parseCoachingPackages(input: unknown): CoachingPackage[] {
  const items = list(input, "Coaching packages", PACKAGE_VALUES.length);
  if (items.length !== PACKAGE_VALUES.length) {
    throw new ContentError(`Coaching packages must have exactly ${PACKAGE_VALUES.length} options.`);
  }
  return items.map((item, index) => {
    const o = obj(item, `Package ${index + 1}`);
    const sessions = text(o.sessions, `Package ${index + 1} sessions`, 4);
    if (!/^\d+$/.test(sessions)) throw new ContentError(`Package ${index + 1} sessions must be a number.`);
    return {
      value: PACKAGE_VALUES[index],
      sessions,
      price: text(o.price, `Package ${index + 1} price`, 20),
      perSession: text(o.perSession, `Package ${index + 1} per-session price`, 60),
      savings: text(o.savings, `Package ${index + 1} savings`, 40),
      featured: bool(o.featured),
    };
  });
}

export function parseCoaches(input: unknown): Coach[] {
  const items = list(input, "Coaches", 12);
  if (items.length === 0) throw new ContentError("Keep at least one coach.");
  return items.map((item, index) => {
    const o = obj(item, `Coach ${index + 1}`);
    const image = text(o.image, `Coach ${index + 1} photo`, 200);
    if (!COACH_IMAGES.includes(image)) {
      throw new ContentError(`Coach ${index + 1} photo must be one of the existing site images.`);
    }
    return {
      name: text(o.name, `Coach ${index + 1} name`, 80),
      image,
      gymYears: text(o.gymYears, `Coach ${index + 1} years in gym`, 10),
      coachingYears: text(o.coachingYears, `Coach ${index + 1} years coaching`, 10),
      specialties: textList(o.specialties, `Coach ${index + 1} specialties`, 12, 60),
      intro: text(o.intro, `Coach ${index + 1} intro`, 400),
    };
  });
}

export function parseShakes(input: unknown): Shake[] {
  const items = list(input, "Shakes", 20);
  return items.map((item, index) => {
    const o = obj(item, `Shake ${index + 1}`);
    const image = text(o.image, `Shake ${index + 1} photo`, 200);
    if (!SHAKE_IMAGES.includes(image)) {
      throw new ContentError(`Shake ${index + 1} photo must be one of the existing shake images.`);
    }
    return {
      name: text(o.name, `Shake ${index + 1} name`, 60),
      price: text(o.price, `Shake ${index + 1} price`, 20),
      protein: text(o.protein, `Shake ${index + 1} protein`, 20),
      carbs: text(o.carbs, `Shake ${index + 1} carbs`, 20),
      fat: text(o.fat, `Shake ${index + 1} fat`, 20),
      calories: text(o.calories, `Shake ${index + 1} calories`, 30),
      image,
    };
  });
}

export function parseTestimonials(input: unknown): Testimonial[] {
  const items = list(input, "Testimonials", 20);
  return items.map((item, index) => {
    const o = obj(item, `Testimonial ${index + 1}`);
    return {
      quote: text(o.quote, `Testimonial ${index + 1} quote`, 400),
      name: text(o.name, `Testimonial ${index + 1} name`, 80),
    };
  });
}
