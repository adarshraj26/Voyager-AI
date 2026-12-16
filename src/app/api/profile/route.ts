import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { tripPreferencesSchema } from "@/lib/validation/trip.schema";
import { computePassportStats } from "@/lib/utilities/passport";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  image: z.string().url().max(500).nullable().optional(),
  preferredCurrency: z.string().min(3).max(5).optional(),
  preferredLanguage: z.string().min(2).max(10).optional(),
  defaultPreferences: tripPreferencesSchema.partial().optional(),
});

async function loadUserPassportPayload(userId: string) {
  const [user, trips] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        preferredCurrency: true,
        preferredLanguage: true,
        defaultPreferences: true,
        createdAt: true,
      },
    }),
    prisma.trip.findMany({
      where: {
        userId,
        status: { not: "ARCHIVED" },
      },
      orderBy: { startDate: "desc" },
      select: {
        id: true,
        title: true,
        destination: true,
        startDate: true,
        endDate: true,
        totalDays: true,
        selectedBudgetTier: true,
        days: {
          select: {
            budgetType: true,
            totalDistanceKm: true,
            activities: {
              select: { isCompleted: true },
            },
          },
        },
      },
    }),
  ]);

  if (!user) return null;

  const prefs =
    user.defaultPreferences && typeof user.defaultPreferences === "object"
      ? (user.defaultPreferences as {
          interests?: string[];
          pace?: string;
          transportPreference?: string;
          foodPreference?: string;
          visitedHubs?: string[];
          completedTripIds?: string[];
        })
      : null;

  const stats = computePassportStats({
    userId: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    defaultPreferences: prefs,
    trips,
  });

  return {
    user: {
      ...user,
      createdAt: user.createdAt.toISOString(),
    },
    stats,
  };
}

export async function GET() {
  await connection();
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const payload = await loadUserPassportPayload(session.user.id);
    if (!payload) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("[api/profile GET] error:", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { defaultPreferences: true },
    });

    const currentPrefs =
      existing?.defaultPreferences && typeof existing.defaultPreferences === "object"
        ? (existing.defaultPreferences as Record<string, unknown>)
        : {};

    const mergedPrefs = parsed.data.defaultPreferences
      ? { ...currentPrefs, ...parsed.data.defaultPreferences }
      : undefined;

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.image !== undefined ? { image: parsed.data.image } : {}),
        ...(parsed.data.preferredCurrency !== undefined
          ? { preferredCurrency: parsed.data.preferredCurrency }
          : {}),
        ...(parsed.data.preferredLanguage !== undefined
          ? { preferredLanguage: parsed.data.preferredLanguage }
          : {}),
        ...(mergedPrefs !== undefined
          ? { defaultPreferences: mergedPrefs as Prisma.InputJsonValue }
          : {}),
      },
    });

    const payload = await loadUserPassportPayload(session.user.id);
    if (!payload) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("[api/profile PATCH] error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
