import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripForUser } from "@/services/trip.service";
import type { TravelInfoBundle } from "@/types/trip";

const voteSchema = z.object({
  activityId: z.string().min(1),
  voterName: z.string().trim().min(1).max(40),
  vote: z.enum(["MUST_DO", "MAYBE", "SKIP"]).nullable(),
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
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid vote" },
        { status: 400 }
      );
    }

    const currentInfo = ((trip.travelInfo as TravelInfoBundle | null) ??
      {}) as TravelInfoBundle;
    const votes = { ...(currentInfo.activityVotes ?? {}) };
    const actVotes = { ...(votes[parsed.data.activityId] ?? {}) };

    if (parsed.data.vote === null) {
      delete actVotes[parsed.data.voterName];
    } else {
      actVotes[parsed.data.voterName] = parsed.data.vote;
    }
    votes[parsed.data.activityId] = actVotes;

    await prisma.trip.update({
      where: { id: trip.id },
      data: {
        travelInfo: {
          ...currentInfo,
          activityVotes: votes,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    const updatedTrip = await getSerializedTripForUser(trip.id, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch (error) {
    console.error("[trip vote POST]", error);
    return NextResponse.json({ error: "Failed to save vote" }, { status: 500 });
  }
}
