import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripForUser } from "@/services/trip.service";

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

const createExpenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORY_VALUES),
  description: z.string().min(2).max(200),
  estimatedAmount: z.number().min(0).max(1000000).default(0),
  actualAmount: z.number().min(0).max(1000000).nullable().optional(),
  paidBy: z.string().max(80).nullable().optional(),
  splitBetween: z.array(z.string().max(80)).nullable().optional(),
  currency: z.string().min(3).max(5).default("INR"),
  dayNumber: z.number().int().min(1).max(30).nullable().optional(),
});

const patchExpenseSchema = z.object({
  expenseId: z.string(),
  category: z.enum(EXPENSE_CATEGORY_VALUES).optional(),
  actualAmount: z.number().min(0).max(1000000).nullable().optional(),
  estimatedAmount: z.number().min(0).max(1000000).optional(),
  description: z.string().min(2).max(200).optional(),
  paidBy: z.string().max(80).nullable().optional(),
  splitBetween: z.array(z.string().max(80)).nullable().optional(),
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
    if (!trip) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid expense" },
        { status: 400 }
      );
    }

    await prisma.expense.create({
      data: {
        tripId,
        category: parsed.data.category,
        description: parsed.data.description,
        estimatedAmount: parsed.data.estimatedAmount,
        actualAmount: parsed.data.actualAmount ?? null,
        paidBy: parsed.data.paidBy ?? null,
        splitBetween:
          parsed.data.splitBetween !== undefined
            ? (parsed.data.splitBetween as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        currency: parsed.data.currency,
        dayNumber: parsed.data.dayNumber ?? null,
      },
    });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add expense" }, { status: 500 });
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
    const parsed = patchExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid expense update" }, { status: 400 });
    }

    const existing = await prisma.expense.findFirst({
      where: { id: parsed.data.expenseId, trip: { id: tripId, userId: session.user.id } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    await prisma.expense.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.category !== undefined
          ? { category: parsed.data.category }
          : {}),
        ...(parsed.data.actualAmount !== undefined
          ? { actualAmount: parsed.data.actualAmount }
          : {}),
        ...(parsed.data.estimatedAmount !== undefined
          ? { estimatedAmount: parsed.data.estimatedAmount }
          : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.paidBy !== undefined ? { paidBy: parsed.data.paidBy } : {}),
        ...(parsed.data.splitBetween !== undefined
          ? {
              splitBetween:
                parsed.data.splitBetween === null
                  ? Prisma.JsonNull
                  : (parsed.data.splitBetween as unknown as Prisma.InputJsonValue),
            }
          : {}),
      },
    });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch {
    return NextResponse.json({ error: "Failed to update expense" }, { status: 500 });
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
    const expenseId = searchParams.get("expenseId");
    if (!expenseId) {
      return NextResponse.json({ error: "Missing expenseId" }, { status: 400 });
    }

    await prisma.expense.deleteMany({
      where: { id: expenseId, trip: { id: tripId, userId: session.user.id } },
    });

    const updatedTrip = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch {
    return NextResponse.json({ error: "Failed to delete expense" }, { status: 500 });
  }
}
