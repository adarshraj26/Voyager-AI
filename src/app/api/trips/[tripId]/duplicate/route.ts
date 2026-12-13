import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { isDatabaseConfigured } from "@/lib/database/prisma";
import { duplicateTripForUser } from "@/services/trip.service";

export async function POST(
  _req: Request,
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
    const newTripId = await duplicateTripForUser(tripId, session.user.id);
    if (!newTripId) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    return NextResponse.json({ tripId: newTripId }, { status: 201 });
  } catch (error) {
    console.error("[api/trips/[tripId]/duplicate POST] error:", error);
    return NextResponse.json({ error: "Failed to duplicate trip" }, { status: 500 });
  }
}
