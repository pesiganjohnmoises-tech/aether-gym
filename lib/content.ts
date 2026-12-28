// Default site content — the single source of truth for fallbacks.
// The admin panel stores overrides in the `site_content` table (see lib/content-store.ts).

export type ScheduleDay = { open: number | null; close: number | null };

export type GymInfo = {
  name: string;
  location: string;
  tagline: string;
  motto: string;
  address: string;
  email: string;
  phone: string;
  facebook: string;
  messenger: string;
  schedule: ScheduleDay[];
};

export type Rate = {
  name: string;
  price: string;
  unit: string;
  note: string;
  value: string;
  features: string[];
  featured?: boolean;
};

export type CoachingSession = {
  name: string;
  price: string;
  unit: string;
  note: string;
  value: string;
};

export type CoachingPackage = {
  sessions: string;
  price: string;
  perSession: string;
  savings: string;
  value: string;
  featured?: boolean;
};

export type Coach = {
  name: string;
  image: string;
  gymYears: string;
  coachingYears: string;
  specialties: string[];
  intro: string;
};

export type Shake = {
  name: string;
  price: string;
  protein: string;
  carbs: string;
  fat: string;
  calories: string;
  image: string;
};

export type Testimonial = {
  quote: string;
  name: string;
};

export type SiteContent = {
  gym: GymInfo;
  rates: Rate[];
  coachingSessions: CoachingSession[];
  coachingPackages: CoachingPackage[];
  coaches: Coach[];
  shakes: Shake[];
  testimonials: Testimonial[];
};

// Existing imagery available for pickers in the admin panel.
export const COACH_IMAGES = [
  "/images/coach-marvin.webp",
  "/images/coach-joyce.webp",
  "/images/coach-jericho.webp",
  "/images/hero-athlete.webp",
  "/images/dumbbell-rack.webp",
  "/images/plates-bw.webp",
];

export const SHAKE_IMAGES = [
  "/images/shake-double-choco.webp",
  "/images/shake-strawberry.webp",
  "/images/shake-choco-banana.webp",
  "/images/shake-oreo.webp",
  "/images/shake-biscoff.webp",
];

export const GYM: GymInfo = {
  name: "Aether Gym",
  location: "Tagudin, Ilocos Sur",
  tagline: "Forge Your Strength",
  motto: "Train Hard. Stay Focused. Be Unstoppable.",
  address: "PB Building Lacong, Tagudin, Ilocos Sur",
  email: "the.aether.ph@gmail.com",
  phone: "", // optional — set in /admin → Gym & Hours to show call/text links
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/aether.gym.tagudin",
  messenger: process.env.NEXT_PUBLIC_MESSENGER_URL || "https://m.me/aether.gym.tagudin",
  // Minutes from midnight (Asia/Manila), indexed 0 = Sunday … 6 = Saturday. Used by the live open/closed pill.
  schedule: [
    { open: null, close: null },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 6 * 60, close: 20 * 60 },
  ],
};

export const RATES: Rate[] = [
  {
    name: "Walk-in",
    price: "₱70",
    unit: "per session",
    note: "No commitment. One full session, pay as you train.",
    value: "walkin",
    features: ["Full gym access", "No monthly contract", "All open hours"],
  },
  {
    name: "Student Monthly",
    price: "₱800",
    unit: "per month",
    note: "An affordable way to stay consistent all semester.",
    value: "student",
    features: ["Full gym access", "All open hours", "Valid student ID required"],
  },
  {
    name: "Regular Monthly",
    price: "₱850",
    unit: "per month",
    note: "Your strongest routine starts with one simple plan.",
    value: "regular",
    features: ["Full gym access", "All open hours", "Best for consistency"],
    featured: true,
  },
];

export const COACHING_SESSIONS: CoachingSession[] = [
  {
    name: "1-on-1 Coaching",
    price: "₱400",
    unit: "per session",
    note: "Focused guidance built around your goals and current fitness level.",
    value: "coaching",
  },
  {
    name: "Duo Session",
    price: "₱500",
    unit: "₱250 per person",
    note: "Train with a partner and get personalized coaching together.",
    value: "coaching-duo",
  },
];

export const COACHING_PACKAGES: CoachingPackage[] = [
  {
    sessions: "8",
    price: "₱3,000",
    perSession: "₱375 per session",
    savings: "Save ₱200",
    value: "coaching-8",
  },
  {
    sessions: "16",
    price: "₱3,500",
    perSession: "₱218.75 per session",
    savings: "Save ₱2,500",
    value: "coaching-16",
  },
  {
    sessions: "20",
    price: "₱3,900",
    perSession: "₱195 per session",
    savings: "Save ₱4,100",
    value: "coaching-20",
    featured: true,
  },
];

export const COACHES: Coach[] = [
  {
    name: "Marvin",
    image: "/images/coach-marvin.webp",
    gymYears: "4",
    coachingYears: "2",
    specialties: ["Weight Loss", "Muscle Building", "Strength Training", "Functional Training"],
    intro: "Build strength, master the fundamentals, and turn consistent work into visible progress.",
  },
  {
    name: "Joyce",
    image: "/images/coach-joyce.webp",
    gymYears: "9",
    coachingYears: "3",
    specialties: ["Functional Training", "Weight Loss", "Strength Training"],
    intro: "Personalized, sustainable training in a supportive space where you can move with confidence.",
  },
  {
    name: "Jericho",
    image: "/images/coach-jericho.webp",
    gymYears: "2",
    coachingYears: "3",
    specialties: ["Strength and Conditioning", "Hybrid Athletic Training", "Functional Training"],
    intro: "With 2 years and 3 months of gym experience, Jericho focuses on strength and conditioning, hybrid athletic training, and functional training.",
  },
];

export const SHAKES: Shake[] = [
  {
    name: "Double Choco",
    price: "₱100",
    protein: "26.6g",
    carbs: "3.0g",
    fat: "7.5g",
    calories: "309.9 kcal",
    image: "/images/shake-double-choco.webp",
  },
  {
    name: "Strawberry Milkshake",
    price: "₱130",
    protein: "36g",
    carbs: "26g",
    fat: "2.5g",
    calories: "273.5 kcal",
    image: "/images/shake-strawberry.webp",
  },
  {
    name: "Choco Banana",
    price: "₱150",
    protein: "42.2g",
    carbs: "73.2g",
    fat: "8.6g",
    calories: "536 kcal",
    image: "/images/shake-choco-banana.webp",
  },
  {
    name: "Oreo",
    price: "₱150",
    protein: "37.6g",
    carbs: "41.6g",
    fat: "8g",
    calories: "389.4 kcal",
    image: "/images/shake-oreo.webp",
  },
  {
    name: "Biscoff",
    price: "₱150",
    protein: "37.8g",
    carbs: "42g",
    fat: "7.8g",
    calories: "391.6 kcal",
    image: "/images/shake-biscoff.webp",
  },
];

export const AMENITIES = [
  { icon: "dumbbell", title: "Free Weights", desc: "Dumbbells, barbells, plates, and benches for every lift." },
  { icon: "pulse", title: "Cardio Zone", desc: "Warm up, build endurance, or finish strong with cardio." },
  { icon: "machine", title: "Training Machines", desc: "Cable and station equipment for focused, controlled training." },
  { icon: "coach", title: "Personal Coaching", desc: "Programs and one-on-one guidance shaped around your goals." },
  { icon: "users", title: "Real Community", desc: "A friendly, no-ego space where every lifter belongs." },
  { icon: "wallet", title: "Honest Pricing", desc: "Straightforward walk-in, student, and monthly rates." },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote: "Best gym in town. The community keeps you coming back and the rates are fair.",
    name: "Member since 2024",
  },
  {
    quote: "As a student I love the ₱800 rate. Everything I need for my lifts is here.",
    name: "College student",
  },
  {
    quote: "Walked in for ₱70 to try it, signed up the same week. No regrets.",
    name: "Regular member",
  },
];

export const DEFAULT_CONTENT: SiteContent = {
  gym: GYM,
  rates: RATES,
  coachingSessions: COACHING_SESSIONS,
  coachingPackages: COACHING_PACKAGES,
  coaches: COACHES,
  shakes: SHAKES,
  testimonials: TESTIMONIALS,
};

/** "5:00 AM", "9:00 PM" */
export function formatTime(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Display order: Monday → Sunday (indexes into the 0 = Sunday schedule array).
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/**
 * Turns the weekly schedule into display rows like
 * { days: "Monday – Friday", time: "5:00 AM – 9:00 PM" }, grouping consecutive days.
 */
export function hoursFor(schedule: ScheduleDay[]): { days: string; time: string }[] {
  const rows: { days: string; time: string }[] = [];
  let start = 0;
  for (let i = 1; i <= WEEK_ORDER.length; i += 1) {
    const first = schedule[WEEK_ORDER[start]];
    const next = i < WEEK_ORDER.length ? schedule[WEEK_ORDER[i]] : null;
    const same = next !== null && next.open === first.open && next.close === first.close;
    if (!same) {
      const last = WEEK_ORDER[i - 1];
      const days = i - start === 1 ? DAY_NAMES[WEEK_ORDER[start]] : `${DAY_NAMES[WEEK_ORDER[start]]} – ${DAY_NAMES[last]}`;
      const time = first && first.open !== null && first.close !== null ? `${formatTime(first.open)} – ${formatTime(first.close)}` : "Closed";
      rows.push({ days, time });
      start = i;
    }
  }
  return rows;
}

/** "Marvin", "Marvin and Joyce", "Marvin, Joyce, and Jericho" */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}
