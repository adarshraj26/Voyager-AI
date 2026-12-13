import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";

const addPackingSchema = z.object({
  itemName: z.string().min(1).max(120),
  category: z.string().min(1).max(60).default("Essentials"),
  quantity: z.number().int().min(1).max(50).default(1),
  reason: z.string().max(240).optional(),
});

const togglePackingSchema = z.object({
  itemId: z.string(),
  isPacked: z.boolean(),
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
    const trip = await prisma.trip.findFirst({ where: { id: tripId, userId: session.user.id } });
    if (!trip) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

    const body = await req.json();
    const parsed = addPackingSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid packing item" }, { status: 400 });

    const created = await prisma.packingItem.create({
      data: {
        tripId,
        itemName: parsed.data.itemName,
        category: parsed.data.category,
        quantity: parsed.data.quantity,
        reason: parsed.data.reason ?? null,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add packing item" }, { status: 500 });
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
    const parsed = togglePackingSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

    await prisma.packingItem.updateMany({
      where: { id: parsed.data.itemId, trip: { id: tripId, userId: session.user.id } },
      data: { isPacked: parsed.data.isPacked },
    });

    return NextResponse.json({ ok: true, itemId: parsed.data.itemId, isPacked: parsed.data.isPacked });
  } catch {
    return NextResponse.json({ error: "Failed to update packing item" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ tripId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

    const { tripId } = await context.params;
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId");
    if (!itemId) return NextResponse.json({ error: "Missing itemId" }, { status: 400 });

    await prisma.packingItem.deleteMany({
      where: { id: itemId, trip: { id: tripId, userId: session.user.id } },
    });

    return NextResponse.json({ ok: true, itemId });
  } catch {
    return NextResponse.json({ error: "Failed to delete packing item" }, { status: 500 });
  }
}
