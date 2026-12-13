import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripByShareToken } from "@/services/trip.service";
import type { TravelInfoBundle } from "@/types/trip";

const voteSchema = z.object({
  activityId: z.string().min(1),
  voterName: z.string().trim().min(1).max(40),
  vote: z.enum(["MUST_DO", "MAYBE", "SKIP"]).nullable(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const { token } = await context.params;
    const share = await prisma.tripShare.findUnique({
      where: { shareToken: token },
      include: { trip: true },
    });

    if (!share || !share.isActive || share.permission !== "EDIT") {
      return NextResponse.json(
        { error: "Collaborative voting is not enabled for this share link." },
        { status: 403 }
      );
    }
    if (share.expiresAt && share.expiresAt < new Date()) {
      return NextResponse.json({ error: "Share link has expired." }, { status: 410 });
    }

    const body = await req.json();
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid vote payload" },
        { status: 400 }
      );
    }

    const activityExists = await prisma.itineraryActivity.findFirst({
      where: {
        id: parsed.data.activityId,
        itineraryDay: { tripId: share.tripId },
      },
      select: { id: true },
    });
    if (!activityExists) {
      return NextResponse.json({ error: "Activity not found in trip" }, { status: 404 });
    }

    const currentInfo = ((share.trip.travelInfo as TravelInfoBundle | null) ??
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
      where: { id: share.tripId },
      data: {
        travelInfo: {
          ...currentInfo,
          activityVotes: votes,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    const refreshed = await getSerializedTripByShareToken(token);
    return NextResponse.json({ trip: refreshed?.trip });
  } catch (error) {
    console.error("[share vote POST]", error);
    return NextResponse.json({ error: "Failed to save vote" }, { status: 500 });
  }
}
