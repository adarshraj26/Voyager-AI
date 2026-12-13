import { NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";

export async function GET(req: Request) {
  await connection();
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") ?? 9)));
    const search = searchParams.get("search")?.trim() ?? "";

    const where = {
      userId: session.user.id,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { destination: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, trips] = await Promise.all([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          budgets: {
            select: {
              budgetType: true,
              totalEstimatedCost: true,
              currency: true,
              isSelected: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      trips: trips.map((t) => ({
        ...t,
        startDate: t.startDate.toISOString(),
        endDate: t.endDate.toISOString(),
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("[api/trips GET] error:", error);
    return NextResponse.json({ error: "Failed to fetch trips" }, { status: 500 });
  }
}
