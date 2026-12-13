import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { createOrGetTripShare, getSerializedTripForUser } from "@/services/trip.service";

const shareSchema = z.object({
  permission: z.enum(["VIEW", "EDIT"]).default("VIEW"),
});

const patchShareSchema = z.object({
  shareId: z.string(),
  isActive: z.boolean(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

    const { tripId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = shareSchema.safeParse(body);
    const permission = parsed.success ? parsed.data.permission : "VIEW";

    const share = await createOrGetTripShare(tripId, session.user.id, permission);
    if (!share) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ share, trip: updatedTrip }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create share link" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

    const { tripId } = await context.params;
    const body = await req.json();
    const parsed = patchShareSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

    await prisma.tripShare.updateMany({
      where: { id: parsed.data.shareId, trip: { id: tripId, userId: session.user.id } },
      data: { isActive: parsed.data.isActive },
    });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch {
    return NextResponse.json({ error: "Failed to update share settings" }, { status: 500 });
  }
}
