import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSerializedTripForUser } from "@/services/trip.service";
import { BUDGET_TIERS } from "@/lib/validation/trip.schema";

const patchTripSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  selectedBudgetTier: z.enum(BUDGET_TIERS).optional(),
  customBudget: z.number().positive().nullable().optional(),
  currency: z.string().min(3).max(5).optional(),
  isPublic: z.boolean().optional(),
  participants: z.array(z.string().min(1).max(60)).min(1).max(20).optional(),
  upiIds: z.record(z.string().min(1).max(60), z.string().max(100)).optional(),
  documentChecklist: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        category: z.string(),
        isChecked: z.boolean(),
        officialUrl: z.string().optional(),
        note: z.string().optional(),
        attachments: z
          .array(
            z.object({
              id: z.string(),
              fileName: z.string(),
              fileUrl: z.string(),
              fileType: z.string(),
              uploadedAt: z.string(),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export async function GET(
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
    const trip = await getSerializedTripForUser(tripId, session.user.id);
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    return NextResponse.json({ trip });
  } catch (error) {
    console.error("[api/trips/[tripId] GET] error:", error);
    return NextResponse.json({ error: "Failed to load trip" }, { status: 500 });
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
    const existing = await prisma.trip.findFirst({
      where: { id: tripId, userId: session.user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchTripSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const isChecklistOnly =
      parsed.data.documentChecklist !== undefined &&
      parsed.data.title === undefined &&
      parsed.data.selectedBudgetTier === undefined &&
      parsed.data.customBudget === undefined &&
      parsed.data.currency === undefined &&
      parsed.data.isPublic === undefined &&
      parsed.data.participants === undefined &&
      parsed.data.upiIds === undefined;

    const existingTravelInfo =
      existing.travelInfo && typeof existing.travelInfo === "object"
        ? (existing.travelInfo as Record<string, unknown>)
        : {};

    await prisma.$transaction(async (tx) => {
      await tx.trip.update({
        where: { id: tripId },
        data: {
          ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
          ...(parsed.data.selectedBudgetTier !== undefined
            ? { selectedBudgetTier: parsed.data.selectedBudgetTier }
            : {}),
          ...(parsed.data.customBudget !== undefined
            ? { customBudget: parsed.data.customBudget }
            : {}),
          ...(parsed.data.currency !== undefined ? { currency: parsed.data.currency } : {}),
          ...(parsed.data.isPublic !== undefined ? { isPublic: parsed.data.isPublic } : {}),
          ...(parsed.data.participants !== undefined
            ? {
                participants: parsed.data.participants as unknown as Prisma.InputJsonValue,
              }
            : {}),
          ...(parsed.data.upiIds !== undefined
            ? {
                travelInfo: {
                  ...existingTravelInfo,
                  upiIds: parsed.data.upiIds,
                } as unknown as Prisma.InputJsonValue,
              }
            : {}),
          ...(parsed.data.documentChecklist !== undefined
            ? {
                documentChecklist: parsed.data
                  .documentChecklist as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
      });

      if (parsed.data.selectedBudgetTier) {
        await tx.tripBudget.updateMany({
          where: { tripId },
          data: { isSelected: false },
        });
        await tx.tripBudget.updateMany({
          where: { tripId, budgetType: parsed.data.selectedBudgetTier },
          data: { isSelected: true },
        });
      }
    });

    if (isChecklistOnly) {
      return NextResponse.json({ ok: true, documentChecklist: parsed.data.documentChecklist });
    }

    const updated = await getSerializedTripForUser(tripId, session.user.id);
    return NextResponse.json({ trip: updated });
  } catch (error) {
    console.error("[api/trips/[tripId] PATCH] error:", error);
    return NextResponse.json({ error: "Failed to update trip" }, { status: 500 });
  }
}

export async function DELETE(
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
    const deleted = await prisma.trip.deleteMany({
      where: { id: tripId, userId: session.user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[api/trips/[tripId] DELETE] error:", error);
    return NextResponse.json({ error: "Failed to delete trip" }, { status: 500 });
  }
}
