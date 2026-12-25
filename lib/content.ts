// Single source of truth for business content — edit here, updates site-wide.

export const GYM = {
  name: "Aether Gym",
  location: "Tagudin, Ilocos Sur",
  tagline: "Forge Your Strength",
  address: "Tagudin, Ilocos Sur, Philippines", // TODO: exact street address
  phone: "+63 900 000 0000", // TODO: real number
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "#",
  hours: [
    { days: "Monday – Friday", time: "5:00 AM – 9:00 PM" },
    { days: "Saturday", time: "6:00 AM – 8:00 PM" },
    { days: "Sunday", time: "Closed" },
  ], // TODO: confirm real hours
};

export type Rate = {
  name: string;
  price: string;
  unit: string;
  note: string;
  featured?: boolean;
};

export const RATES: Rate[] = [
  {
    name: "Student Monthly",
    price: "₱800",
    unit: "per month",
    note: "Valid student ID required. Full access to all equipment.",
  },
  {
    name: "Regular Monthly",
    price: "₱850",
    unit: "per month",
    note: "Full access to all equipment and open-gym hours.",
  },
  {
    name: "Walk-in",
    price: "₱70",
    unit: "per session",
    note: "No commitment. One full session, pay as you train.",
  },
];

export const COACHING_NOTE =
  "Personal coaching rates depend on the program and number of sessions. Send us an inquiry and we'll build a plan that fits your goals and budget.";

export const AMENITIES = [
  { title: "Free Weights", desc: "Full rack of dumbbells, barbells, plates, and benches for every lift." },
  { title: "Cardio Zone", desc: "Treadmills and cardio machines to warm up or burn out." },
  { title: "Machines", desc: "Cable machines and station equipment for targeted training." },
  { title: "Coaching", desc: "Personal coaching and program design for beginners to competitors." },
  { title: "Community", desc: "A friendly, no-ego space where everyone trains together." },
  { title: "Affordable", desc: "The best-value membership in Tagudin — student rates included." },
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
