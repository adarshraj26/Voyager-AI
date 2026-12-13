import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";
import { fetchPublicTravelSourceContent } from "@/lib/utilities/spot-extractor";

const extractRequestSchema = z.object({
  sourceUrl: z.string().max(1000).optional(),
  rawText: z.string().max(6000).optional(),
});

const CATEGORY_ENUM = [
  "ATTRACTION",
  "RESTAURANT",
  "MARKET",
  "ACTIVITY",
] as const;

function normalizeCategory(val: unknown): (typeof CATEGORY_ENUM)[number] {
  const s = String(val ?? "").toUpperCase().trim();
  if (s.includes("RESTAURANT") || s.includes("CAFE") || s.includes("FOOD") || s.includes("BAR")) {
    return "RESTAURANT";
  }
  if (s.includes("MARKET") || s.includes("SHOP") || s.includes("BAZAAR")) {
    return "MARKET";
  }
  if (s.includes("BEACH") || s.includes("ACTIVITY") || s.includes("TREK") || s.includes("SUNSET")) {
    return "ACTIVITY";
  }
  return "ATTRACTION";
}

function normalizeTime(val: unknown, fallback: string): string {
  const match = String(val ?? "").trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const extractedSpotSchema = z.object({
  placeName: z.string().min(2).max(140),
  category: z.preprocess(normalizeCategory, z.enum(CATEGORY_ENUM)),
  zone: z.string().min(2).max(90).default("Main Zone"),
  suggestedDayNumber: z.coerce.number().int().min(1).max(30).default(1),
  suggestedStartTime: z.preprocess(
    (v) => normalizeTime(v, "11:00"),
    z.string().regex(/^\d{2}:\d{2}$/)
  ),
  suggestedEndTime: z.preprocess(
    (v) => normalizeTime(v, "12:30"),
    z.string().regex(/^\d{2}:\d{2}$/)
  ),
  estimatedCost: z.coerce.number().min(0).max(100000).default(0),
  recommendedMode: z.string().max(60).default("Cab / Scooty"),
  whyMentioned: z.string().min(3).max(260),
});

const extractorResponseSchema = z.object({
  sourceTitle: z.string().min(2).max(180),
  spots: z.array(extractedSpotSchema).min(1).max(12),
});

export interface ExtractedTravelSpot {
  id: string;
  placeName: string;
  category: "ATTRACTION" | "RESTAURANT" | "MARKET" | "ACTIVITY";
  zone: string;
  suggestedDayNumber: number;
  suggestedStartTime: string;
  suggestedEndTime: string;
  estimatedCost: number;
  recommendedMode: string;
  whyMentioned: string;
  googleMapsUrl: string;
}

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
      include: {
        days: {
          orderBy: { dayNumber: "asc" },
          take: 14,
        },
      },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const raw = await req.json();
    const parsed = extractRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    const sourceUrl = parsed.data.sourceUrl?.trim() || "";
    const rawText = parsed.data.rawText?.trim() || "";
    if (!sourceUrl && !rawText) {
      return NextResponse.json(
        { error: "Paste a YouTube/blog/Reel link or travel captions text." },
        { status: 400 }
      );
    }

    const fetched = sourceUrl ? await fetchPublicTravelSourceContent(sourceUrl) : null;
    if (!rawText && fetched && !fetched.title && !fetched.snippet) {
      return NextResponse.json(
        {
          error:
            "That link didn't expose readable captions publicly (some Instagram/private pages require login). Paste the Reel caption or place list in the text box below and extract!",
        },
        { status: 422 }
      );
    }

    const ai = getAIProvider();
    if (!ai.isConfigured()) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env." },
        { status: 503 }
      );
    }

    const dayOutline = trip.days
      .filter((d) => d.budgetType === trip.selectedBudgetTier)
      .map((d) => `Day ${d.dayNumber}: ${d.title}`)
      .join(" | ");

    const result = await ai.generateStructuredJson({
      schema: extractorResponseSchema,
      systemPrompt: `You extract real visitable places (cafes, beaches, markets, attractions, viewpoints, hidden gems) from travel vlogs, Instagram Reel captions, or blog snippets for a trip to ${trip.destination} (${trip.totalDays} days, Currency: ${trip.currency}).
Match each extracted spot to the best sub-zone (e.g., "South Goa", "North Goa", "Old Goa", "Old City") and best matching day number (1 to ${trip.totalDays}) based on the current itinerary: ${dayOutline}.`,
      userPrompt: `Source Platform: ${fetched?.platform ?? "Pasted Travel Notes"}
URL: ${fetched?.normalizedUrl ?? (sourceUrl || "None")}
Page / Video Title: ${fetched?.title ?? "N/A"}
Extracted Page Snippet: ${fetched?.snippet ?? "N/A"}
User Pasted Captions / List: ${rawText || "None"}

Return ONLY valid JSON matching these exact keys:
{
  "sourceTitle": "Short title summarizing the reel/vlog/list",
  "spots": [
    {
      "placeName": "Specific Place / Cafe / Beach Name",
      "category": "ATTRACTION | RESTAURANT | MARKET | ACTIVITY",
      "zone": "Sub-zone name (e.g. South Goa, North Goa, Panjim)",
      "suggestedDayNumber": 1,
      "suggestedStartTime": "16:30",
      "suggestedEndTime": "18:00",
      "estimatedCost": 400,
      "recommendedMode": "Rental scooty / Cab",
      "whyMentioned": "Why it stood out in the reel/blog/notes"
    }
  ]
}`,
      temperature: 0.25,
    });

    const spots: ExtractedTravelSpot[] = result.spots.map((s, idx) => ({
      id: `spot-${idx}-${s.placeName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      placeName: s.placeName,
      category: s.category,
      zone: s.zone,
      suggestedDayNumber: Math.min(Math.max(1, s.suggestedDayNumber), trip.totalDays),
      suggestedStartTime: s.suggestedStartTime,
      suggestedEndTime: s.suggestedEndTime,
      estimatedCost: s.estimatedCost,
      recommendedMode: s.recommendedMode,
      whyMentioned: s.whyMentioned,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${s.placeName} ${s.zone} ${trip.destination}`
      )}`,
    }));

    return NextResponse.json({
      sourceTitle: result.sourceTitle,
      platform: fetched?.platform ?? "Pasted List",
      spots,
    });
  } catch (error) {
    console.error("[extract-spots POST]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to extract spots from source.",
      },
      { status: 500 }
    );
  }
}
