import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { tripPreferencesSchema } from "@/lib/validation/trip.schema";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  image: z.string().url().max(500).nullable().optional(),
  preferredCurrency: z.string().min(3).max(5).optional(),
  preferredLanguage: z.string().min(2).max(10).optional(),
  defaultPreferences: tripPreferencesSchema.optional(),
});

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

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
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
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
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

    const user = await prisma.user.update({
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
        ...(parsed.data.defaultPreferences !== undefined
          ? { defaultPreferences: parsed.data.defaultPreferences }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        preferredCurrency: true,
        preferredLanguage: true,
        defaultPreferences: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("[api/profile PATCH] error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
