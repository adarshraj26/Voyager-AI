import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";

const scanRequestSchema = z.object({
  imageDataUrl: z.string().min(40).max(5_500_000),
});

const EXPENSE_CATEGORIES = [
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

function normalizeExpenseCategory(val: unknown): (typeof EXPENSE_CATEGORIES)[number] {
  const s = String(val ?? "").toUpperCase().trim();
  if (s.includes("FLIGHT") || s.includes("AIR")) return "FLIGHTS";
  if (s.includes("TRAIN") || s.includes("RAIL") || s.includes("IRCTC")) return "TRAIN";
  if (s.includes("BUS")) return "BUS";
  if (s.includes("FUEL") || s.includes("PETROL") || s.includes("DIESEL") || s.includes("TOLL") || s.includes("ROAD")) return "ROAD_TRIP";
  if (s.includes("HOTEL") || s.includes("STAY") || s.includes("HOSTEL") || s.includes("RESORT")) return "ACCOMMODATION";
  if (s.includes("CAB") || s.includes("TAXI") || s.includes("AUTO") || s.includes("SCOOTY") || s.includes("RENTAL") || s.includes("TRANSPORT") || s.includes("UBER") || s.includes("OLA")) return "TRANSPORTATION";
  if (s.includes("FOOD") || s.includes("RESTAURANT") || s.includes("CAFE") || s.includes("DINING") || s.includes("MEAL") || s.includes("TEA") || s.includes("COFFEE")) return "FOOD";
  if (s.includes("TICKET") || s.includes("ENTRY") || s.includes("ACTIVIT") || s.includes("TOUR") || s.includes("PARK")) return "ACTIVITIES";
  if (s.includes("SHOP") || s.includes("MARKET") || s.includes("STORE")) return "SHOPPING";
  return "MISCELLANEOUS";
}

const receiptScanResultSchema = z.object({
  merchant: z.string().min(1).max(120).default("Receipt Purchase"),
  description: z.string().min(2).max(160),
  amount: z.coerce.number().min(0).max(5_000_000),
  currency: z.string().min(3).max(6).default("INR"),
  category: z.preprocess(normalizeExpenseCategory, z.enum(EXPENSE_CATEGORIES)),
  dayHint: z.string().max(40).optional(),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  notes: z.string().max(240).optional(),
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
      select: { id: true, destination: true, currency: true },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const raw = await req.json();
    const parsed = scanRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please upload a valid receipt image (under 4 MB)." },
        { status: 400 }
      );
    }

    const match = parsed.data.imageDataUrl.match(
      /^data:(image\/(?:png|jpeg|jpg|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/i
    );
    if (!match) {
      return NextResponse.json(
        { error: "Unsupported image format. Please use JPG, PNG, or WEBP." },
        { status: 400 }
      );
    }

    const ai = getAIProvider();
    if (!ai.isConfigured()) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is required in .env to scan receipts with Vision." },
        { status: 503 }
      );
    }

    const extracted = await ai.generateStructuredJson({
      schema: receiptScanResultSchema,
      images: [
        {
          mimeType: match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase(),
          dataBase64: match[2],
        },
      ],
      systemPrompt: `You are Voyager AI's travel receipt scanner for a trip to ${trip.destination} (default currency: ${trip.currency}).
Extract the merchant, concise expense description, final paid grand total, currency code, and closest expense category from the uploaded bill/ticket/receipt photo.
Never invent a price that isn't visible; if unclear set confidence to LOW.`,
      userPrompt: `Inspect this travel bill/receipt/ticket image and return ONLY valid JSON:
{
  "merchant": "Merchant or Vendor Name",
  "description": "Concise 2-6 word expense description (e.g., 'Dinner at Gunpowder Assagao' or 'Scooty Fuel Fill')",
  "amount": 1250,
  "currency": "${trip.currency}",
  "category": "FLIGHTS | TRAIN | BUS | ROAD_TRIP | ACCOMMODATION | TRANSPORTATION | FOOD | ACTIVITIES | SHOPPING | MISCELLANEOUS",
  "confidence": "HIGH | MEDIUM | LOW",
  "notes": "Brief note on what total or line items were read"
}`,
      temperature: 0.1,
    });

    return NextResponse.json({ scan: extracted });
  } catch (error) {
    console.error("[scan-receipt POST] error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to scan receipt image",
      },
      { status: 500 }
    );
  }
}
