import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";
import { checkRateLimit } from "@/lib/ai/rate-limiter";
import { getSerializedTripForUser } from "@/services/trip.service";
import { computeDayMetrics, normalizeAndValidateSchedule } from "@/services/itinerary.service";
import { recalculateBreakdownFromActivities } from "@/services/budget.service";
import { aiActivitySchema } from "@/lib/validation/itinerary.schema";
import type { BudgetBreakdown } from "@/types/trip";

const assistantInputSchema = z.object({
  message: z.string().min(2).max(1200),
});

const assistantActionSchema = z.object({
  reply: z.string().min(2),
  mutation: z
    .discriminatedUnion("type", [
      z.object({
        type: z.literal("NONE"),
      }),
      z.object({
        type: z.literal("SWITCH_BUDGET_TIER"),
        tier: z.enum(["LOW", "MEDIUM", "HIGH"]),
      }),
      z.object({
        type: z.literal("ADD_ACTIVITY"),
        dayNumber: z.number().int().min(1),
        placeName: z.string().min(2),
        category: z
          .enum(["ATTRACTION", "RESTAURANT", "HOTEL", "TRANSIT", "MARKET", "ACTIVITY"])
          .default("ACTIVITY"),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        duration: z.number().int().min(15).max(480).default(60),
        estimatedCost: z.number().min(0).default(0),
        transportMode: z.string().default("Walk"),
        description: z.string().min(2),
      }),
      z.object({
        type: z.literal("REPLACE_ACTIVITY"),
        activityId: z.string(),
        newPlaceName: z.string().min(2),
        category: z
          .enum(["ATTRACTION", "RESTAURANT", "HOTEL", "TRANSIT", "MARKET", "ACTIVITY"])
          .default("ACTIVITY"),
        estimatedCost: z.number().min(0).default(0),
        description: z.string().min(2),
      }),
      z.object({
        type: z.literal("REMOVE_ACTIVITY"),
        activityId: z.string(),
      }),
      z.object({
        type: z.literal("REPLAN_DAYS"),
        days: z
          .array(
            z.object({
              dayNumber: z.number().int().min(1),
              title: z.string().min(2).max(160),
              description: z.string().max(500).default(""),
              activities: z.array(aiActivitySchema).min(1),
            })
          )
          .min(1),
      }),
    ])
    .default({ type: "NONE" }),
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

    const rate = checkRateLimit(`chat:${session.user.id}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const { tripId } = await context.params;
    const trip = await getSerializedTripForUser(tripId, session.user.id);
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = assistantInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid message." }, { status: 400 });
    }

    const ai = getAIProvider();
    if (!ai.isConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_API_KEY_MISSING",
          error:
            "GEMINI_API_KEY is not configured in .env. Add your Gemini API key to use the AI Travel Assistant.",
        },
        { status: 503 }
      );
    }

    const activeDays = trip.days.filter((d) => d.budgetType === trip.selectedBudgetTier);
    const activeBudget = trip.budgets.find((b) => b.budgetType === trip.selectedBudgetTier);
    const activeStays = trip.accommodations.filter(
      (a) => a.budgetType === trip.selectedBudgetTier
    );

    const tripContext = {
      destination: trip.destination,
      dates: `${trip.startDate.slice(0, 10)} to ${trip.endDate.slice(0, 10)}`,
      travelers: trip.travelers,
      currency: trip.currency,
      selectedBudgetTier: trip.selectedBudgetTier,
      budgets: trip.budgets.map((b) => ({
        tier: b.budgetType,
        total: b.totalEstimatedCost,
        breakdown: b.breakdown,
      })),
      accommodations: activeStays.map((s) => ({
        name: s.name,
        address: s.address,
        pricePerNight: s.priceEstimate,
      })),
      weather: trip.weatherSummary?.daily ?? [],
      preferences: trip.preferences,
      days: activeDays.map((d) => ({
        dayNumber: d.dayNumber,
        date: d.date.slice(0, 10),
        title: d.title,
        weatherNote: d.weatherNote,
        activities: d.activities.map((a) => ({
          id: a.id,
          placeName: a.placeName,
          category: a.category,
          startTime: a.startTime,
          endTime: a.endTime,
          estimatedCost: a.estimatedCost,
          transportMode: a.transportMode,
        })),
      })),
    };

    const recentChats = trip.chats.slice(-8).map((c) => `${c.role}: ${c.message}`).join("\n");

    const aiDecision = await ai.generateStructuredJson({
      systemPrompt: `You are Voyager AI's context-aware travel assistant for a specific user trip.
You MUST answer using the exact TRIP_CONTEXT provided (dates, suggested stays, exact activities, IDs, weather, and budget totals).
Never give generic boilerplate unrelated to their itinerary, and NEVER claim a hotel or flight is already booked (always refer to accommodations as suggested stays).

ITINERARY MODIFICATION & HINGLISH VOICE RULES:
1. Fluently understand BOTH English AND Hinglish / Hindi voice-transcribed commands (for example: "Kal subah Fort ke baad Baga Beach daal do", "Swap Day 2 dinner to pure veg near Calangute", "Day 3 ko thoda relaxed kar do", "Aaj shaam ko sunset viewpoint add karo", "Budget thoda kam kar do").
2. Interpret relative Indian time words using TRIP_CONTEXT: "aaj" = Day 1, "kal" = Day 2 (or next day), "subah" = 08:30–11:30, "dopahar" = 12:30–15:30, "shaam" = 16:30–19:00, "raat" = 19:30–21:30, "pure veg"/"shudh shakahari" = strict Vegetarian restaurant, "sasta" = lower budget. Reply in warm natural English or matching Hinglish if the user wrote/spoke Hinglish!
3. If the user asks to modify, shift, reschedule, or re-plan one or more days — OR informs you of a schedule/stay change (for example: "I'm staying 23rd and 24th night in South Goa and moving to North Goa on Day 3 morning", "make Day 2 relaxed", "swap Day 2 and Day 3", "replace Day 3 for rain", or "reduce budget by 20%") — you MUST return mutation.type = "REPLAN_DAYS" containing every dayNumber that needs updating with its full new title, description, and chronological activities array!
4. Each activity inside REPLAN_DAYS must include: name, category ("ATTRACTION"|"RESTAURANT"|"HOTEL"|"TRANSIT"|"MARKET"|"ACTIVITY"), address, startTime ("HH:MM"), endTime ("HH:MM"), durationMinutes, distanceFromPrevKm, travelDurationMinutes, transportMode, estimatedCost (in ${trip.currency}), openingHours ("Hours unverified" unless known from TRIP_CONTEXT), hoursVerified (false for new unverified places), sourceStatus ("UNVERIFIED_ESTIMATE"), description, recommendationReason.
5. For single-stop edits (adding 1 restaurant, replacing 1 attraction, removing 1 stop), you may use ADD_ACTIVITY, REPLACE_ACTIVITY, or REMOVE_ACTIVITY.
6. For budget tier switches, use SWITCH_BUDGET_TIER.
7. Only use mutation: { "type": "NONE" } when the user is purely asking a question without requesting or implying any schedule/itinerary change.
Return JSON strictly matching { "reply": string, "mutation": ... }.`,
      userPrompt: `TRIP_CONTEXT:
${JSON.stringify(tripContext)}

RECENT_CHAT_HISTORY:
${recentChats || "None"}

USER_QUESTION:
${parsed.data.message}`,
      schema: assistantActionSchema,
      maxRetries: 1,
      temperature: 0.35,
    });

    // Persist user message and apply optional mutation atomically
    let appliedMutationLabel: string | null = null;
    const mut = aiDecision.mutation;

    await prisma.tripChat.create({
      data: {
        tripId,
        role: "USER",
        message: parsed.data.message,
      },
    });

    if (mut.type === "SWITCH_BUDGET_TIER") {
      const targetTier = mut.tier;
      await prisma.$transaction([
        prisma.trip.update({
          where: { id: tripId },
          data: { selectedBudgetTier: targetTier },
        }),
        prisma.tripBudget.updateMany({ where: { tripId }, data: { isSelected: false } }),
        prisma.tripBudget.updateMany({
          where: { tripId, budgetType: targetTier },
          data: { isSelected: true },
        }),
      ]);
      appliedMutationLabel = `Switched active plan to ${targetTier} budget tier`;
    } else if (mut.type === "ADD_ACTIVITY") {
      const targetDay = activeDays.find((d) => d.dayNumber === mut.dayNumber);
      if (targetDay) {
        const maxSeq = targetDay.activities.reduce((m, a) => Math.max(m, a.sequence), 0);
        await prisma.itineraryActivity.create({
          data: {
            itineraryDayId: targetDay.id,
            placeName: mut.placeName,
            category: mut.category,
            address: "Suggested by AI Assistant (verify exact address)",
            startTime: mut.startTime,
            endTime: mut.endTime,
            duration: mut.duration,
            estimatedCost: mut.estimatedCost,
            transportMode: mut.transportMode,
            description: mut.description,
            sourceStatus: "UNVERIFIED_ESTIMATE",
            hoursVerified: false,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              mut.placeName
            )}`,
            sequence: maxSeq + 1,
          },
        });
        await resyncDayBudgetAfterAssistant(tripId, targetDay.id, activeBudget?.id);
        appliedMutationLabel = `Added "${mut.placeName}" to Day ${targetDay.dayNumber}`;
      }
    } else if (mut.type === "REPLACE_ACTIVITY") {
      const act = await prisma.itineraryActivity.findFirst({
        where: {
          id: mut.activityId,
          itineraryDay: { tripId },
        },
      });
      if (act) {
        await prisma.itineraryActivity.update({
          where: { id: act.id },
          data: {
            placeName: mut.newPlaceName,
            category: mut.category,
            estimatedCost: mut.estimatedCost,
            description: mut.description,
            sourceStatus: "UNVERIFIED_ESTIMATE",
            hoursVerified: false,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              mut.newPlaceName
            )}`,
          },
        });
        await resyncDayBudgetAfterAssistant(tripId, act.itineraryDayId, activeBudget?.id);
        appliedMutationLabel = `Replaced activity with "${mut.newPlaceName}"`;
      }
    } else if (mut.type === "REMOVE_ACTIVITY") {
      const act = await prisma.itineraryActivity.findFirst({
        where: {
          id: mut.activityId,
          itineraryDay: { tripId },
        },
      });
      if (act) {
        await prisma.itineraryActivity.delete({ where: { id: act.id } });
        await resyncDayBudgetAfterAssistant(tripId, act.itineraryDayId, activeBudget?.id);
        appliedMutationLabel = `Removed "${act.placeName}" from itinerary`;
      }
    } else if (mut.type === "REPLAN_DAYS") {
      const updatedDayNumbers: number[] = [];

      await prisma.$transaction(
        async (tx) => {
          for (const replan of mut.days) {
            const targetDay = activeDays.find((d) => d.dayNumber === replan.dayNumber);
            if (!targetDay) continue;

            const normalized = normalizeAndValidateSchedule(replan.activities);
            const metrics = computeDayMetrics(
              normalized.map((a) => ({
                estimatedCost: a.estimatedCost,
                distanceFromPrevKm: a.distanceFromPrevKm,
                travelDuration: a.travelDurationMinutes,
              }))
            );

            await tx.itineraryActivity.deleteMany({
              where: { itineraryDayId: targetDay.id },
            });

            await tx.itineraryActivity.createMany({
              data: normalized.map((act, idx) => ({
                itineraryDayId: targetDay.id,
                placeName: act.name,
                category: act.category,
                address: act.address || "Address unverified",
                latitude: null,
                longitude: null,
                placeId: null,
                startTime: act.startTime,
                endTime: act.endTime,
                duration: act.durationMinutes,
                distanceFromPrevKm: act.distanceFromPrevKm,
                transportMode: act.transportMode,
                travelDuration: act.travelDurationMinutes,
                estimatedCost: act.estimatedCost,
                openingHours: act.openingHours || "Hours unverified",
                hoursVerified: false,
                sourceStatus: "UNVERIFIED_ESTIMATE",
                googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  act.name
                )}`,
                description: act.description,
                recommendationReason: act.recommendationReason,
                sequence: idx + 1,
              })),
            });

            await tx.itineraryDay.update({
              where: { id: targetDay.id },
              data: {
                title: replan.title,
                description: replan.description,
                estimatedDayCost: metrics.estimatedDayCost,
                totalDistanceKm: metrics.totalDistanceKm,
                totalTravelMinutes: metrics.totalTravelMinutes,
              },
            });

            updatedDayNumbers.push(targetDay.dayNumber);
          }
        },
        { maxWait: 20000, timeout: 60000 }
      );

      if (updatedDayNumbers.length > 0 && activeBudget) {
        const refreshedTrip = await prisma.trip.findUnique({
          where: { id: tripId },
          include: {
            days: {
              where: { budgetType: trip.selectedBudgetTier },
              include: { activities: true },
            },
          },
        });
        if (refreshedTrip) {
          const recalculated = recalculateBreakdownFromActivities({
            days: refreshedTrip.days,
            existingBreakdown: activeBudget.breakdown,
            travelers: trip.travelers,
            totalDays: trip.totalDays,
          });
          await prisma.tripBudget.update({
            where: { id: activeBudget.id },
            data: {
              breakdown: recalculated.breakdown as unknown as Prisma.InputJsonValue,
              totalEstimatedCost: recalculated.totalEstimatedCost,
            },
          });
        }
        appliedMutationLabel = `Updated Day ${updatedDayNumbers.sort((a, b) => a - b).join(", ")} in your itinerary`;
      }
    }

    await prisma.tripChat.create({
      data: {
        tripId,
        role: "ASSISTANT",
        message: aiDecision.reply,
        metadata: appliedMutationLabel ? { appliedMutationLabel } : Prisma.JsonNull,
      },
    });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({
      reply: aiDecision.reply,
      appliedMutationLabel,
      trip: updatedTrip,
    });
  } catch (error) {
    console.error("[assistant POST] error:", error);
    return NextResponse.json(
      { error: "AI Assistant could not respond right now." },
      { status: 500 }
    );
  }
}

async function resyncDayBudgetAfterAssistant(
  tripId: string,
  dayId: string,
  budgetId?: string
) {
  const day = await prisma.itineraryDay.findUnique({
    where: { id: dayId },
    include: { activities: true },
  });
  if (!day) return;

  const metrics = computeDayMetrics(day.activities);
  await prisma.itineraryDay.update({
    where: { id: day.id },
    data: {
      estimatedDayCost: metrics.estimatedDayCost,
      totalDistanceKm: metrics.totalDistanceKm,
      totalTravelMinutes: metrics.totalTravelMinutes,
    },
  });

  if (!budgetId) return;
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      budgets: true,
      days: { where: { budgetType: day.budgetType }, include: { activities: true } },
    },
  });
  const budgetRow = trip?.budgets.find((b) => b.id === budgetId);
  if (!trip || !budgetRow) return;

  const recalculated = recalculateBreakdownFromActivities({
    days: trip.days,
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
