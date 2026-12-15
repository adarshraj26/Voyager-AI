import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { optimizeDaySequence } from "@/services/route-optimizer";
import { resyncDayAndBudget } from "@/services/day-sync.service";
import { getSerializedTripForUser } from "@/services/trip.service";

const optimizeRequestSchema = z.object({
  dayId: z.string().min(1),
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
    const raw = await req.json();
    const parsed = optimizeRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid dayId" }, { status: 400 });
    }

    const day = await prisma.itineraryDay.findFirst({
      where: {
        id: parsed.data.dayId,
        trip: { id: tripId, userId: session.user.id },
      },
      include: { activities: { orderBy: { sequence: "asc" } } },
    });

    if (!day) {
      return NextResponse.json({ error: "Itinerary day not found" }, { status: 404 });
    }

    const result = optimizeDaySequence(
      day.activities.map((a) => ({
        id: a.id,
        placeName: a.placeName,
        category: a.category,
        startTime: a.startTime,
        endTime: a.endTime,
        duration: a.duration,
        latitude: a.latitude,
        longitude: a.longitude,
        travelDuration: a.travelDuration,
        distanceFromPrevKm: a.distanceFromPrevKm,
        transportMode: a.transportMode,
      }))
    );

    if (result.patches.length > 0) {
      await prisma.$transaction(
        result.patches.map((p) =>
          prisma.itineraryActivity.update({
            where: { id: p.id },
            data: {
              sequence: p.sequence,
              startTime: p.startTime,
              endTime: p.endTime,
              travelDuration: p.travelDuration,
              distanceFromPrevKm: p.distanceFromPrevKm,
            },
          })
        )
      );
      await resyncDayAndBudget(tripId, day.id);
    }

    const trip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({
      trip,
      beforeDistanceKm: result.beforeDistanceKm,
      afterDistanceKm: result.afterDistanceKm,
      savedKm: result.savedKm,
      savedMinutes: result.savedMinutes,
      reordered: result.reordered,
    });
  } catch (error) {
    console.error("[optimize-route POST] error:", error);
    return NextResponse.json(
      { error: "Failed to optimize day route" },
      { status: 500 }
    );
  }
}
