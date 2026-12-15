import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";
import { cascadeShiftSchedule } from "@/services/route-optimizer";
import { resyncDayAndBudget } from "@/services/day-sync.service";
import { getSerializedTripForUser } from "@/services/trip.service";

const rescheduleRequestSchema = z.object({
  dayId: z.string().min(1),
  anchorActivityId: z.string().min(1),
  newStartTime: z.string().regex(/^\d{2}:\d{2}$/),
  newEndTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  reason: z.string().max(240).optional(),
});

function normalizeTime(val: unknown, fallback: string): string {
  const match = String(val ?? "").trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const aiRescheduleItemSchema = z.object({
  id: z.string().min(1),
  placeName: z.string().min(2).max(160),
  startTime: z.preprocess((v) => normalizeTime(v, "10:00"), z.string().regex(/^\d{2}:\d{2}$/)),
  endTime: z.preprocess((v) => normalizeTime(v, "11:00"), z.string().regex(/^\d{2}:\d{2}$/)),
  duration: z.coerce.number().int().min(15).max(480).default(60),
  description: z.string().min(2).max(500).optional(),
  keep: z.boolean().default(true),
});

const aiRescheduleResponseSchema = z.object({
  changeSummary: z.string().min(5).max(320),
  updates: z.array(aiRescheduleItemSchema).min(1),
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
    const parsed = rescheduleRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reschedule request" },
        { status: 400 }
      );
    }

    const day = await prisma.itineraryDay.findFirst({
      where: {
        id: parsed.data.dayId,
        trip: { id: tripId, userId: session.user.id },
      },
      include: {
        trip: { select: { destination: true } },
        activities: { orderBy: { sequence: "asc" } },
      },
    });

    if (!day) {
      return NextResponse.json({ error: "Itinerary day not found" }, { status: 404 });
    }

    const anchor = day.activities.find((a) => a.id === parsed.data.anchorActivityId);
    if (!anchor) {
      return NextResponse.json({ error: "Anchor activity not found" }, { status: 404 });
    }

    const ai = getAIProvider();
    let changeSummary = `Shifted "${anchor.placeName}" to ${parsed.data.newStartTime} and cascaded subsequent stops cleanly.`;

    if (ai.isConfigured()) {
      try {
        const aiResult = await ai.generateStructuredJson({
          schema: aiRescheduleResponseSchema,
          systemPrompt: `You are Voyager AI's Smart Schedule Cascade Engine for ${day.trip.destination}.
The user's transport or activity timing changed! Intelligently adjust EVERY activity after the shifted anchor stop so the day stays realistic:
- Lock the anchor activity ("${anchor.placeName}", id: "${anchor.id}") to startTime "${parsed.data.newStartTime}"${parsed.data.newEndTime ? ` and endTime "${parsed.data.newEndTime}"` : ""}.
- Keep stops BEFORE the anchor untouched.
- Cascade stops AFTER the anchor with realistic transit buffers (travelDuration).
- Handle meal realism: if an arrival shift pushes "Breakfast" into afternoon (after 11:30), rename it cleanly to "Brunch / Quick Coffee" or merge it; adjust lunch/dinner times appropriately.
- Respect operating hours / daylight: if the day starts much later (e.g., 11:00 instead of 08:00), slightly trim long durations or set keep=false on at most 1-2 lower-priority stops only if necessary so attractions don't run past closing or midnight.
- Return exact existing IDs for every activity.`,
          userPrompt: `Day ${day.dayNumber} (${day.title})
Reason / Change: ${parsed.data.reason ?? `Shifted "${anchor.placeName}" from ${anchor.startTime} to ${parsed.data.newStartTime}`}
Current Schedule:
${JSON.stringify(
  day.activities.map((a) => ({
    id: a.id,
    placeName: a.placeName,
    category: a.category,
    startTime: a.startTime,
    endTime: a.endTime,
    duration: a.duration,
    travelDuration: a.travelDuration,
    openingHours: a.openingHours,
    description: a.description,
  }))
)}

Return ONLY valid JSON:
{
  "changeSummary": "1 crisp sentence summarizing how timings and meals were adjusted",
  "updates": [
    {
      "id": "existing activity id",
      "placeName": "Same name or adapted meal name",
      "startTime": "11:00",
      "endTime": "11:45",
      "duration": 45,
      "description": "Updated description if meal/duration adapted",
      "keep": true
    }
  ]
}`,
          temperature: 0.2,
        });

        const validIds = new Set(day.activities.map((a) => a.id));
        const usable = aiResult.updates.filter((u) => validIds.has(u.id));

        if (usable.length > 0) {
          await prisma.$transaction(async (tx) => {
            for (const u of usable) {
              if (!u.keep && u.id !== anchor.id) {
                await tx.itineraryActivity.delete({ where: { id: u.id } });
              } else {
                await tx.itineraryActivity.update({
                  where: { id: u.id },
                  data: {
                    placeName: u.placeName,
                    startTime: u.id === anchor.id ? parsed.data.newStartTime : u.startTime,
                    endTime:
                      u.id === anchor.id && parsed.data.newEndTime
                        ? parsed.data.newEndTime
                        : u.endTime,
                    duration: u.duration,
                    ...(u.description ? { description: u.description } : {}),
                  },
                });
              }
            }
          });
          changeSummary = aiResult.changeSummary;
          await resyncDayAndBudget(tripId, day.id);
          const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
          return NextResponse.json({ trip: updatedTrip, changeSummary });
        }
      } catch (aiErr) {
        console.warn("[reschedule-day] AI cascade failed; falling back to deterministic shift:", aiErr);
      }
    }

    // Deterministic fallback cascade
    const shifted = cascadeShiftSchedule(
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
      })),
      anchor.id,
      parsed.data.newStartTime,
      parsed.data.newEndTime
    );

    await prisma.$transaction(
      shifted.map((s) =>
        prisma.itineraryActivity.update({
          where: { id: s.id },
          data: {
            startTime: s.startTime,
            endTime: s.endTime,
            duration: s.duration,
          },
        })
      )
    );

    await resyncDayAndBudget(tripId, day.id);
    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip, changeSummary });
  } catch (error) {
    console.error("[reschedule-day POST] error:", error);
    return NextResponse.json(
      { error: "Failed to reschedule day activities" },
      { status: 500 }
    );
  }
}
