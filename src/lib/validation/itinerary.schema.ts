import { z } from "zod";

export const aiActivitySchema = z.object({
  name: z.string().min(1).max(160),
  category: z
    .enum(["ATTRACTION", "RESTAURANT", "HOTEL", "TRANSIT", "MARKET", "ACTIVITY"])
    .default("ATTRACTION"),
  address: z.string().max(300).default("Address unverified"),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  placeId: z.string().max(200).nullable().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24h format"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24h format"),
  durationMinutes: z.number().int().min(10).max(720),
  distanceFromPrevKm: z.number().min(0).max(1000).default(0),
  travelDurationMinutes: z.number().int().min(0).max(600).default(0),
  transportMode: z.string().min(1).max(60).default("Walk"),
  estimatedCost: z.number().min(0).max(100000).default(0),
  openingHours: z.string().max(200).default("Hours unverified"),
  hoursVerified: z.boolean().default(false),
  sourceStatus: z
    .enum(["VERIFIED_PLACE", "UNVERIFIED_ESTIMATE", "USER_ADDED"])
    .default("UNVERIFIED_ESTIMATE"),
  description: z.string().min(4).max(600),
  recommendationReason: z.string().max(400).default("Matches your travel preferences"),
});

export const aiDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(30),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(2).max(160),
  description: z.string().max(500).default(""),
  weatherNote: z.string().max(300).optional(),
  activities: z.array(aiActivitySchema).min(1),
});

export const aiAccommodationSchema = z.object({
  name: z.string().min(2).max(160),
  address: z.string().max(300).default("Central area (exact address unverified)"),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  placeId: z.string().max(200).nullable().optional(),
  pricePerNightEstimate: z.number().min(0).max(50000),
  category: z.enum(["BUDGET", "MID_RANGE", "PREMIUM"]),
  distanceToCenterKm: z.number().min(0).max(200).nullable().optional(),
  rating: z.number().min(0).max(5).nullable().optional(),
  bookingUrl: z.string().max(500).nullable().optional(),
  description: z.string().max(400).default(""),
});

export const aiBudgetTierPlanSchema = z.object({
  overview: z.object({
    summary: z.string().min(10).max(800),
    highlights: z.array(z.string()).min(1).max(8),
    accommodationStyle: z.string().max(120),
    transportationStyle: z.string().max(120),
    diningStyle: z.string().max(120),
    activitiesStyle: z.string().max(120),
  }),
  flightsEstimate: z.number().min(0).max(200000).default(0),
  shoppingEstimate: z.number().min(0).max(100000).default(0),
  miscEstimate: z.number().min(0).max(100000).default(0),
  accommodations: z.array(aiAccommodationSchema).min(1).max(4),
  days: z.array(aiDaySchema).min(1),
});

export const aiPackingItemSchema = z.object({
  itemName: z.string().min(2).max(120),
  category: z.string().min(2).max(60),
  quantity: z.number().int().min(1).max(20).default(1),
  reason: z.string().max(240).optional(),
});

export const aiGeneratedTripSchema = z.object({
  tripOverview: z.object({
    title: z.string().min(3).max(160),
    summary: z.string().min(10).max(800),
    bestLocalTips: z.array(z.string()).max(8).default([]),
    rainyDayAlternatives: z.array(z.string()).max(6).default([]),
    emergencyInfo: z.object({
      police: z.string().default("Check local emergency number"),
      ambulance: z.string().default("Check local emergency number"),
      fire: z.string().default("Check local emergency number"),
      generalNotes: z.string().default("Verify local emergency numbers upon arrival."),
    }),
    visaAdvisoryUrl: z
      .string()
      .default("https://www.iatatravelcentre.com/"),
    visaNote: z
      .string()
      .default("Visa and entry requirements depend on your passport nationality. Verify via official embassy or IATA resources."),
  }),
  budgetPlans: z.object({
    LOW: aiBudgetTierPlanSchema,
    MEDIUM: aiBudgetTierPlanSchema,
    HIGH: aiBudgetTierPlanSchema,
  }),
  packingList: z.array(aiPackingItemSchema).min(4).max(35),
});

export type AIActivity = z.infer<typeof aiActivitySchema>;
export type AIDay = z.infer<typeof aiDaySchema>;
export type AIAccommodation = z.infer<typeof aiAccommodationSchema>;
export type AIBudgetTierPlan = z.infer<typeof aiBudgetTierPlanSchema>;
export type AIGeneratedTrip = z.infer<typeof aiGeneratedTripSchema>;
