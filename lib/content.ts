// Single source of truth for business content — edit here, updates site-wide.

export const GYM = {
  name: "Aether Gym",
  location: "Tagudin, Ilocos Sur",
  tagline: "Forge Your Strength",
  motto: "Train Hard. Stay Focused. Be Unstoppable.",
  address: "PB Building Lacong, Tagudin, Ilocos Sur",
  email: "the.aether.ph@gmail.com",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/aether.gym.tagudin",
  messenger: process.env.NEXT_PUBLIC_MESSENGER_URL || "https://m.me/aether.gym.tagudin",
  hours: [
    { days: "Monday – Friday", time: "5:00 AM – 9:00 PM" },
    { days: "Saturday", time: "6:00 AM – 8:00 PM" },
    { days: "Sunday", time: "Closed" },
  ], // TODO: confirm real hours with the gym
  // Minutes from midnight (Asia/Manila), indexed 0 = Sunday … 6 = Saturday. Used by the live open/closed pill.
  schedule: [
    { open: null, close: null },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 5 * 60, close: 21 * 60 },
    { open: 6 * 60, close: 20 * 60 },
  ] as { open: number | null; close: number | null }[],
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

export const COACHING_SESSIONS = [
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

export const COACHING_PACKAGES = [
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

export const COACHES = [
  {
    name: "Marvin",
    image: "/images/coach-marvin.webp",
    gymYears: "3",
    coachingYears: "1",
    specialties: ["Weight Loss", "Muscle Building", "Strength Training", "Functional Training"],
    intro: "Build strength, master the fundamentals, and turn consistent work into visible progress.",
  },
  {
    name: "Joyce",
    image: "/images/coach-joyce.webp",
    gymYears: "8",
    coachingYears: "2",
    specialties: ["Functional Training", "Weight Loss", "Strength Training"],
    intro: "Personalized, sustainable training in a supportive space where you can move with confidence.",
  },
];

export const SHAKES = [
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

export const TESTIMONIALS = [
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
