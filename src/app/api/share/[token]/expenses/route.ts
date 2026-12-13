import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripByShareToken } from "@/services/trip.service";

const EXPENSE_CATEGORY_VALUES = [
  "FLIGHTS",
  "TRAIN",
  "BUS",
  "ROAD_TRIP",
  "ACCOMMODATION",
  "TRANSPORTATION",
  "FOOD",
  "ACTIVITIES",
  "SHOPPING",
  "MISCELLANEOUS",
] as const;

const createSharedExpenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORY_VALUES),
  description: z.string().min(2).max(200),
  estimatedAmount: z.number().min(0).max(1000000).default(0),
  actualAmount: z.number().min(0).max(1000000).nullable().optional(),
  paidBy: z.string().trim().min(1).max(80),
  splitBetween: z.array(z.string().max(80)).nullable().optional(),
  currency: z.string().min(3).max(5).default("INR"),
  dayNumber: z.number().int().min(1).max(30).nullable().optional(),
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
        { error: "Collaborative expense tracking is not enabled on this link." },
        { status: 403 }
      );
    }
    if (share.expiresAt && share.expiresAt < new Date()) {
      return NextResponse.json({ error: "Share link has expired." }, { status: 410 });
    }

    const body = await req.json();
    const parsed = createSharedExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid expense" },
        { status: 400 }
      );
    }

    await prisma.expense.create({
      data: {
        tripId: share.tripId,
        category: parsed.data.category,
        description: parsed.data.description,
        estimatedAmount: parsed.data.estimatedAmount,
        actualAmount: parsed.data.actualAmount ?? parsed.data.estimatedAmount,
        paidBy: parsed.data.paidBy,
        splitBetween: parsed.data.splitBetween
          ? (parsed.data.splitBetween as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        currency: share.trip.currency,
        dayNumber: parsed.data.dayNumber ?? null,
      },
    });

    const refreshed = await getSerializedTripByShareToken(token);
    return NextResponse.json({ trip: refreshed?.trip }, { status: 201 });
  } catch (error) {
    console.error("[share expenses POST]", error);
    return NextResponse.json({ error: "Failed to log group expense" }, { status: 500 });
  }
}
