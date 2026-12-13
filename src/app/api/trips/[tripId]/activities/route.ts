import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { computeDayMetrics } from "@/services/itinerary.service";
import { recalculateBreakdownFromActivities } from "@/services/budget.service";
import { getSerializedTripForUser } from "@/services/trip.service";
import type { BudgetBreakdown } from "@/types/trip";

const addActivitySchema = z.object({
  itineraryDayId: z.string(),
  placeName: z.string().min(2).max(160),
  category: z
    .enum(["ATTRACTION", "RESTAURANT", "HOTEL", "TRANSIT", "MARKET", "ACTIVITY"])
    .default("ACTIVITY"),
  address: z.string().max(300).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  duration: z.number().int().min(10).max(720).default(60),
  estimatedCost: z.number().min(0).max(100000).default(0),
  transportMode: z.string().max(60).default("Walk"),
  description: z.string().min(2).max(600),
  notes: z.string().max(400).optional(),
  latitude: z.number().finite().optional(),
  longitude: z.number().finite().optional(),
  googleMapsUrl: z.string().url().max(500).optional(),
  openingHours: z.string().max(300).optional(),
  hoursVerified: z.boolean().optional(),
  recommendationReason: z.string().max(400).optional(),
  sourceStatus: z
    .enum(["VERIFIED_PLACE", "UNVERIFIED_ESTIMATE", "USER_ADDED"])
    .optional(),
});

const patchActivitySchema = z.object({
  activityId: z.string(),
  placeName: z.string().min(2).max(160).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  duration: z.number().int().min(10).max(720).optional(),
  estimatedCost: z.number().min(0).max(100000).optional(),
  transportMode: z.string().max(60).optional(),
  description: z.string().max(600).optional(),
  notes: z.string().max(400).nullable().optional(),
  isCompleted: z.boolean().optional(),
  moveDirection: z.enum(["UP", "DOWN"]).optional(),
});

async function resyncDayAndBudget(tripId: string, itineraryDayId: string) {
  const day = await prisma.itineraryDay.findUnique({
    where: { id: itineraryDayId },
    include: { activities: { orderBy: { sequence: "asc" } } },
  });
  if (!day) return;

  const metrics = computeDayMetrics(day.activities);
  await prisma.itineraryDay.update({
    where: { id: itineraryDayId },
    data: {
      estimatedDayCost: metrics.estimatedDayCost,
      totalDistanceKm: metrics.totalDistanceKm,
      totalTravelMinutes: metrics.totalTravelMinutes,
    },
  });

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      budgets: true,
      days: {
        where: { budgetType: day.budgetType },
        include: { activities: true },
      },
    },
  });

  if (!trip) return;
  const budgetRow = trip.budgets.find((b) => b.budgetType === day.budgetType);
  if (!budgetRow) return;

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
    });
    if (!trip) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

    const body = await req.json();
    const parsed = addActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid activity data" },
        { status: 400 }
      );
    }

    const day = await prisma.itineraryDay.findFirst({
      where: { id: parsed.data.itineraryDayId, tripId },
      include: { activities: true },
    });
    if (!day) return NextResponse.json({ error: "Itinerary day not found" }, { status: 404 });

    const maxSeq = day.activities.reduce((m, a) => Math.max(m, a.sequence), 0);

    await prisma.itineraryActivity.create({
      data: {
        itineraryDayId: day.id,
        placeName: parsed.data.placeName,
        category: parsed.data.category,
        address: parsed.data.address ?? "Custom user location",
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        duration: parsed.data.duration,
        estimatedCost: parsed.data.estimatedCost,
        transportMode: parsed.data.transportMode,
        description: parsed.data.description,
        notes: parsed.data.notes ?? null,
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
        openingHours: parsed.data.openingHours ?? null,
        hoursVerified: parsed.data.hoursVerified ?? false,
        recommendationReason: parsed.data.recommendationReason ?? null,
        sourceStatus: parsed.data.sourceStatus ?? "USER_ADDED",
        googleMapsUrl:
          parsed.data.googleMapsUrl ??
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            parsed.data.placeName
          )}`,
        sequence: maxSeq + 1,
      },
    });

    await resyncDayAndBudget(tripId, day.id);
    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip }, { status: 201 });
  } catch (error) {
    console.error("[activities POST] error:", error);
    return NextResponse.json({ error: "Failed to add activity" }, { status: 500 });
  }
}

export async function PATCH(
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
    const body = await req.json();
    const parsed = patchActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid activity update" },
        { status: 400 }
      );
    }

    const activity = await prisma.itineraryActivity.findFirst({
      where: {
        id: parsed.data.activityId,
        itineraryDay: { trip: { id: tripId, userId: session.user.id } },
      },
      include: {
        itineraryDay: {
          include: { activities: { orderBy: { sequence: "asc" } } },
        },
      },
    });

    if (!activity) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    if (parsed.data.moveDirection) {
      const siblings = activity.itineraryDay.activities;
      const idx = siblings.findIndex((s) => s.id === activity.id);
      const swapIdx = parsed.data.moveDirection === "UP" ? idx - 1 : idx + 1;
      if (swapIdx >= 0 && swapIdx < siblings.length) {
        const neighbor = siblings[swapIdx];
        await prisma.$transaction([
          prisma.itineraryActivity.update({
            where: { id: activity.id },
            data: { sequence: neighbor.sequence },
          }),
          prisma.itineraryActivity.update({
            where: { id: neighbor.id },
            data: { sequence: activity.sequence },
          }),
        ]);
      }
    } else {
      await prisma.itineraryActivity.update({
        where: { id: activity.id },
        data: {
          ...(parsed.data.placeName !== undefined
            ? { placeName: parsed.data.placeName }
            : {}),
          ...(parsed.data.startTime !== undefined
            ? { startTime: parsed.data.startTime }
            : {}),
          ...(parsed.data.endTime !== undefined ? { endTime: parsed.data.endTime } : {}),
          ...(parsed.data.duration !== undefined ? { duration: parsed.data.duration } : {}),
          ...(parsed.data.estimatedCost !== undefined
            ? { estimatedCost: parsed.data.estimatedCost }
            : {}),
          ...(parsed.data.transportMode !== undefined
            ? { transportMode: parsed.data.transportMode }
            : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
          ...(parsed.data.isCompleted !== undefined
            ? { isCompleted: parsed.data.isCompleted }
            : {}),
        },
      });
    }

    await resyncDayAndBudget(tripId, activity.itineraryDayId);
    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch (error) {
    console.error("[activities PATCH] error:", error);
    return NextResponse.json({ error: "Failed to update activity" }, { status: 500 });
  }
}

export async function DELETE(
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
    const { searchParams } = new URL(req.url);
    const activityId = searchParams.get("activityId");
    if (!activityId) {
      return NextResponse.json({ error: "Missing activityId" }, { status: 400 });
    }

    const activity = await prisma.itineraryActivity.findFirst({
      where: {
        id: activityId,
        itineraryDay: { trip: { id: tripId, userId: session.user.id } },
      },
    });
    if (!activity) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    await prisma.itineraryActivity.delete({ where: { id: activity.id } });
    await resyncDayAndBudget(tripId, activity.itineraryDayId);
    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch (error) {
    console.error("[activities DELETE] error:", error);
    return NextResponse.json({ error: "Failed to remove activity" }, { status: 500 });
  }
}
