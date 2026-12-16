import { z } from "zod";

export const BUDGET_TIERS = ["LOW", "MEDIUM", "HIGH"] as const;
export type BudgetTierType = (typeof BUDGET_TIERS)[number];

export const TRIP_TYPES = ["solo", "couple", "family", "friends"] as const;
export type TripType = (typeof TRIP_TYPES)[number];

export const TRAVEL_PACES = ["Relaxed", "Balanced", "Packed"] as const;
export type TravelPace = (typeof TRAVEL_PACES)[number];

export const TRANSPORT_PREFERENCES = [
  "Public transport",
  "Taxi",
  "Rental car",
  "Rental bike/scooty",
  "Walking",
] as const;

export const FOOD_PREFERENCES = [
  "No preference",
  "Mixed (Veg & Non-Veg)",
  "Vegetarian",
  "Vegan",
  "Non-vegetarian",
  "Jain",
] as const;

export const INTEREST_OPTIONS = [
  "Adventure",
  "Nature",
  "Mountains",
  "Beaches",
  "Historical places",
  "Culture",
  "Food and restaurants",
  "Shopping",
  "Nightlife",
  "Photography",
  "Museums",
  "Spiritual places",
  "Relaxation",
  "Wildlife",
  "Family-friendly activities",
] as const;

export const CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "AED", symbol: "AED", name: "UAE Dirham" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc" },
] as const;

export const INTERCITY_TRAVEL_MODES = [
  "Plane / Flight",
  "Train (IRCTC)",
  "Bus (Sleeper / Volvo)",
  "By Road (Car)",
  "By Road (Bike / Road Trip)",
  "Other",
] as const;

export function getSuggestedStartingZones(destination: string): string[] {
  const lower = destination.toLowerCase();
  if (lower.includes("goa")) {
    return ["North Goa", "South Goa", "Old Goa", "Panaji & Fontainhas"];
  }
  if (lower.includes("jaipur")) {
    return ["Amber & Old City", "Hawa Mahal & Johari Bazaar", "Nahargarh & Jal Mahal"];
  }
  if (lower.includes("udaipur")) {
    return ["Old City & Lake Pichola", "Fateh Sagar", "Sajjangarh Hills"];
  }
  if (lower.includes("munnar") || lower.includes("alleppey") || lower.includes("kerala")) {
    return ["Kochi", "Munnar Tea Hills", "Alleppey Backwaters", "Thekkady"];
  }
  if (lower.includes("manali") || lower.includes("solang") || lower.includes("kasol")) {
    return ["Old Manali", "Mall Road & Hadimba", "Solang Valley", "Kasol & Tosh"];
  }
  if (lower.includes("ladakh") || lower.includes("leh")) {
    return ["Leh Town & Monasteries", "Nubra Valley", "Pangong Lake"];
  }
  if (lower.includes("rishikesh") || lower.includes("haridwar")) {
    return ["Tapovan & Laxman Jhula", "Triveni Ghat", "Har Ki Pauri (Haridwar)"];
  }
  if (lower.includes("varanasi")) {
    return ["Dashashwamedh & Old Ghats", "Assi Ghat", "Sarnath"];
  }
  if (lower.includes("coorg") || lower.includes("mysuru")) {
    return ["Madikeri (Coorg)", "Kushalnagar", "Mysuru Palace Area"];
  }
  if (lower.includes("mumbai")) {
    return ["South Mumbai (Colaba/Fort)", "Bandra & Juhu", "Powai"];
  }
  if (lower.includes("delhi")) {
    return ["Old Delhi", "New Delhi & India Gate", "South Delhi (Hauz Khas/Qutub)"];
  }
  return ["City Center / Main Hub", "Heritage / Old Town", "Scenic / Coastal Side"];
}

export const destinationItemSchema = z.object({
  name: z.string().min(2).max(120),
  country: z.string().max(100).optional(),
  placeId: z.string().max(200).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  formattedAddress: z.string().max(240).optional(),
  photoUrl: z.string().max(1000).optional(),
  description: z.string().max(500).optional(),
});

export const zoneNightsSchema = z.object({
  zone: z.string().min(1).max(120),
  nights: z.number().int().min(1).max(30),
});

export const tripPreferencesSchema = z.object({
  originCity: z.string().max(120).optional().default(""),
  arrivalTransportMode: z.string().max(80).optional().default("Train (IRCTC)"),
  startingZone: z.string().max(160).optional().default(""),
  zoneNightsBreakdown: z.array(zoneNightsSchema).optional().default([]),
  interests: z.array(z.string()).default(["Culture", "Food and restaurants"]),
  pace: z.enum(TRAVEL_PACES).default("Balanced"),
  transportPreference: z.string().default("Public transport"),
  foodPreference: z.string().default("No preference"),
  accommodationPreference: z.string().max(120).optional().default(""),
  accessibilityRequirements: z.string().max(300).optional().default(""),
  placesToAvoid: z.string().max(300).optional().default(""),
  specialRequests: z.string().max(500).optional().default(""),
  visitedHubs: z.array(z.string().max(80)).max(30).optional(),
  completedTripIds: z.array(z.string().max(80)).max(100).optional(),
});

export const createTripInputSchema = z
  .object({
    title: z.string().min(2).max(140).optional(),
    destination: z.string().min(2, "Please select a destination").max(120),
    destinations: z.array(destinationItemSchema).min(1).optional(),
    country: z.string().max(100).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    coverImage: z.string().max(1000).optional(),
    startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Invalid start date",
    }),
    endDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Invalid end date",
    }),
    adults: z.number().int().min(1).max(20).default(2),
    children: z.number().int().min(0).max(15).default(0),
    infants: z.number().int().min(0).max(10).default(0),
    tripType: z.enum(TRIP_TYPES).default("couple"),
    selectedBudgetTier: z.enum(BUDGET_TIERS).default("MEDIUM"),
    customBudget: z.number().positive().max(10000000).nullable().optional(),
    currency: z.string().min(3).max(5).default("INR"),
    preferences: tripPreferencesSchema,
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    if (end < start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Return date must be on or after departure date",
      });
    }
    const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > 30) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Trips cannot exceed 30 days per itinerary",
      });
    }
  });

export type CreateTripInput = z.infer<typeof createTripInputSchema>;
export type DestinationItem = z.infer<typeof destinationItemSchema>;
export type TripPreferencesInput = z.infer<typeof tripPreferencesSchema>;

export function calculateTripDays(startDate: string | Date, endDate: string | Date): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  if (endUtc < startUtc) return 0;
  return Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
}

export function validateDateRange(startDate: string, endDate: string): {
  valid: boolean;
  days: number;
  error?: string;
} {
  if (!startDate || !endDate) {
    return { valid: false, days: 0, error: "Both departure and return dates are required" };
  }
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { valid: false, days: 0, error: "Invalid date format" };
  }
  const days = calculateTripDays(start, end);
  if (days <= 0) {
    return { valid: false, days: 0, error: "Return date must be on or after departure date" };
  }
  if (days > 30) {
    return { valid: false, days, error: "Trips are limited to a maximum of 30 days" };
  }
  return { valid: true, days };
}
