import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";
import { computeDayMetrics } from "@/services/itinerary.service";
import { recalculateBreakdownFromActivities } from "@/services/budget.service";
import { getSerializedTripForUser } from "@/services/trip.service";
import type { BudgetBreakdown } from "@/types/trip";

const planBRequestSchema = z.object({
  dayId: z.string().min(1),
  mode: z.enum(["RAIN_PROOF", "LESS_PACKED"]),
});

const CATEGORY_ENUM = [
  "ATTRACTION",
  "RESTAURANT",
  "HOTEL",
  "TRANSIT",
  "MARKET",
  "ACTIVITY",
] as const;

function normalizeActivityCategory(val: unknown): (typeof CATEGORY_ENUM)[number] {
  const s = String(val ?? "").toUpperCase().trim();
  if (s.includes("RESTAURANT") || s.includes("CAFE") || s.includes("FOOD")) return "RESTAURANT";
  if (s.includes("HOTEL") || s.includes("STAY")) return "HOTEL";
  if (s.includes("TRANSIT")) return "TRANSIT";
  if (s.includes("MARKET") || s.includes("SHOP") || s.includes("MALL")) return "MARKET";
  if (s.includes("ATTRACTION") || s.includes("MUSEUM") || s.includes("FORT") || s.includes("HERITAGE")) return "ATTRACTION";
  return "ACTIVITY";
}

function normalizeTime(val: unknown, fallback: string): string {
  const match = String(val ?? "").trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const planBActivitySchema = z.object({
  placeName: z.string().min(2).max(150),
  category: z.preprocess(normalizeActivityCategory, z.enum(CATEGORY_ENUM)),
  address: z.string().max(260).default("Local cluster"),
  startTime: z.preprocess((v) => normalizeTime(v, "10:00"), z.string().regex(/^\d{2}:\d{2}$/)),
  endTime: z.preprocess((v) => normalizeTime(v, "11:30"), z.string().regex(/^\d{2}:\d{2}$/)),
  duration: z.coerce.number().int().min(15).max(480).default(75),
  estimatedCost: z.coerce.number().min(0).max(200000).default(0),
  transportMode: z.string().max(60).default("Cab"),
  travelDuration: z.coerce.number().int().min(0).max(240).default(15),
  distanceFromPrevKm: z.coerce.number().min(0).max(200).default(3),
  description: z.string().min(4).max(400),
  recommendationReason: z.string().max(280).default("Plan B optimization"),
});

const planBResponseSchema = z.object({
  dayTitle: z.string().min(3).max(120),
  dayDescription: z.string().min(5).max(320),
  swapSummary: z.string().min(5).max(320),
  activities: z.array(planBActivitySchema).min(2).max(10),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const { tripId } = await context.params;
    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId: session.user.id },
      include: {
        budgets: true,
        accommodations: true,
      },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const raw = await req.json();
    const parsed = planBRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Plan B request" },
        { status: 400 }
      );
    }

    const day = await prisma.itineraryDay.findFirst({
      where: { id: parsed.data.dayId, tripId: trip.id },
      include: { activities: { orderBy: { sequence: "asc" } } },
    });
    if (!day) {
      return NextResponse.json({ error: "Day not found" }, { status: 404 });
    }

    const ai = getAIProvider();
    if (!ai.isConfigured()) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env for Plan B optimization." },
        { status: 503 }
      );
    }

    const prefs = (trip.preferences ?? {}) as Record<string, unknown>;
    const foodPref = String(prefs.foodPreference ?? "No preference");
    const transportPref = String(prefs.transportPreference ?? "Cab / Auto");
    const currentScheduleJson = JSON.stringify(
      day.activities.map((a) => ({
        placeName: a.placeName,
        category: a.category,
        startTime: a.startTime,
        endTime: a.endTime,
        estimatedCost: a.estimatedCost,
        description: a.description,
      }))
    );

    const modeInstructions =
      parsed.data.mode === "RAIN_PROOF"
        ? `Convert Day ${day.dayNumber} into a RAIN-PROOF indoor & sheltered schedule:
- Replace exposed beaches, outdoor treks, or open forts with authentic indoor heritage houses, museums, cozy sheltered cafes, covered spice/craft markets, cooking workshops, galleries, or wellness spots in the SAME zone of ${trip.destination}.
- Keep existing hotel check-in/out or meal break anchors where sensible, using sheltered Cab/Auto transit.`
        : `Convert Day ${day.dayNumber} into a LESS PACKED, RELAXED schedule:
- Reduce rushing and crowded peak-hour bottlenecks: keep 3-4 unhurried highlights + leisurely meals (morning/afternoon/evening breathing room) in the SAME zone of ${trip.destination}.
- Prefer off-peak morning slots or scenic less-crowded alternatives nearby.`;

    const aiPlan = await ai.generateStructuredJson({
      schema: planBResponseSchema,
      systemPrompt: `You are Voyager AI's Plan B Schedule Optimizer for ${trip.destination} (Currency: ${trip.currency}, Budget Tier: ${day.budgetType}, Food: ${foodPref}, Transport: ${transportPref}).
${modeInstructions}
Keep nearby stops geographically clustered so travel durations stay realistic.`,
      userPrompt: `Day ${day.dayNumber} (${day.date.toISOString().slice(0, 10)}) — Current title: "${day.title}"
Weather note: ${day.weatherNote ?? "Standard seasonal conditions"}
Current Activities:
${currentScheduleJson}

Return ONLY valid JSON with exact property names:
{
  "dayTitle": "Updated crisp day title",
  "dayDescription": "1-2 sentences explaining the updated flow",
  "swapSummary": "1 sentence summarizing what changed for Plan B",
  "activities": [
    {
      "placeName": "Venue Name",
      "category": "ATTRACTION | RESTAURANT | HOTEL | TRANSIT | MARKET | ACTIVITY",
      "address": "Area / Locality, ${trip.destination}",
      "startTime": "09:30",
      "endTime": "11:00",
      "duration": 90,
      "estimatedCost": 350,
      "transportMode": "Cab",
      "travelDuration": 15,
      "distanceFromPrevKm": 3.5,
      "description": "Concise description",
      "recommendationReason": "Why this fits Plan B"
    }
  ]
}`,
      temperature: 0.35,
    });

    await prisma.$transaction(async (tx) => {
      await tx.itineraryActivity.deleteMany({
        where: { itineraryDayId: day.id },
      });

      await tx.itineraryActivity.createMany({
        data: aiPlan.activities.map((act, index) => ({
          itineraryDayId: day.id,
          placeName: act.placeName,
          category: act.category,
          address: act.address,
          startTime: act.startTime,
          endTime: act.endTime,
          duration: act.duration,
          estimatedCost: act.estimatedCost,
          transportMode: act.transportMode,
          travelDuration: index === 0 ? 0 : act.travelDuration,
          distanceFromPrevKm: index === 0 ? 0 : act.distanceFromPrevKm,
          description: act.description,
          recommendationReason: act.recommendationReason,
          hoursVerified: false,
          sourceStatus: "UNVERIFIED_ESTIMATE",
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${act.placeName} ${trip.destination}`
          )}`,
          sequence: index + 1,
        })),
      });

      const metrics = computeDayMetrics(
        aiPlan.activities.map((a, idx) => ({
          estimatedCost: a.estimatedCost,
          distanceFromPrevKm: idx === 0 ? 0 : a.distanceFromPrevKm,
          travelDuration: idx === 0 ? 0 : a.travelDuration,
        }))
      );

      await tx.itineraryDay.update({
        where: { id: day.id },
        data: {
          title: aiPlan.dayTitle,
          description: aiPlan.dayDescription,
          estimatedDayCost: metrics.estimatedDayCost,
          totalDistanceKm: metrics.totalDistanceKm,
          totalTravelMinutes: metrics.totalTravelMinutes,
        },
      });
    });

    const refreshedDays = await prisma.itineraryDay.findMany({
      where: { tripId: trip.id, budgetType: day.budgetType },
      include: { activities: true },
    });
    const budgetRow = trip.budgets.find((b) => b.budgetType === day.budgetType);
    if (budgetRow) {
      const recalculated = recalculateBreakdownFromActivities({
        days: refreshedDays,
        existingBreakdown: budgetRow.breakdown as unknown as BudgetBreakdown,
        travelers: trip.travelers,
        totalDays: trip.totalDays,
      });
      await prisma.tripBudget.update({
        where: { id: budgetRow.id },
        data: {
          breakdown: recalculated.breakdown as unknown as Prisma.InputJsonValue,
          totalEstimatedCost: recalculated.totalEstimatedCost,
        },
      });
    }

    const updatedTrip = await getSerializedTripForUser(trip.id, session.user.id);
    return NextResponse.json({
      trip: updatedTrip,
      swapSummary: aiPlan.swapSummary,
    });
  } catch (error) {
    console.error("[plan-b POST]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to apply Plan B optimization.",
      },
      { status: 500 }
    );
  }
}
