import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getAIProvider } from "@/lib/ai/gemini.provider";
import {
  searchPlacesAroundHotel,
  type PlaceCandidate,
} from "@/lib/google-maps/places.service";
import { analyzeHotelBookingUrl } from "@/lib/utilities/hotel-link-parser";
import { getSerializedTripForUser } from "@/services/trip.service";

const postSchema = z.object({
  accommodationId: z.string().min(1).optional(),
  hotelName: z.string().max(160).optional(),
  hotelUrl: z.string().max(1000).optional(),
  areaOrCity: z.string().max(160).optional(),
  bookingSource: z.string().max(80).optional(),
  nightlyCost: z.number().min(0).max(500000).optional(),
});

const CATEGORY_VALUES = [
  "BEACH",
  "MARKET",
  "RESTAURANT",
  "ATTRACTION",
  "HIDDEN_GEM",
] as const;

function normalizeCategory(
  val: unknown
): (typeof CATEGORY_VALUES)[number] {
  const s = String(val ?? "").toUpperCase().trim();
  if (s.includes("BEACH") || s.includes("NATURE") || s.includes("WATER")) return "BEACH";
  if (s.includes("MARKET") || s.includes("SHOP") || s.includes("BAZAAR")) return "MARKET";
  if (s.includes("RESTAURANT") || s.includes("CAFE") || s.includes("FOOD") || s.includes("SHACK") || s.includes("DINING")) return "RESTAURANT";
  if (s.includes("HIDDEN") || s.includes("GEM") || s.includes("SUNSET")) return "HIDDEN_GEM";
  return "ATTRACTION";
}

function normalizeTimeHHMM(val: unknown, fallback: string): string {
  const s = String(val ?? "").trim();
  const match = s.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const nearbyRecommendationSchema = z.object({
  placeName: z.string().min(2).max(140),
  category: z.preprocess(normalizeCategory, z.enum(CATEGORY_VALUES)),
  distanceLabel: z.string().min(1).max(80).default("Nearby"),
  travelTimeMin: z.coerce.number().int().min(1).max(240).default(15),
  recommendedMode: z.string().min(1).max(60).default("Scooty / Cab"),
  bestTimeToVisit: z.string().min(1).max(90).default("Daytime"),
  suggestedStartTime: z.preprocess(
    (v) => normalizeTimeHHMM(v, "10:00"),
    z.string().regex(/^\d{2}:\d{2}$/)
  ),
  suggestedEndTime: z.preprocess(
    (v) => normalizeTimeHHMM(v, "11:30"),
    z.string().regex(/^\d{2}:\d{2}$/)
  ),
  estimatedCost: z.coerce.number().min(0).max(100000).default(0),
  whyRecommended: z.string().min(4).max(320),
});

const hotelNearbyResponseSchema = z.object({
  neighborhoodSummary: z.string().min(8).max(600),
  recommendations: z.array(nearbyRecommendationSchema).min(3).max(12),
});

export interface NearbyHotelRecommendation {
  id: string;
  placeName: string;
  category: "BEACH" | "MARKET" | "RESTAURANT" | "ATTRACTION" | "HIDDEN_GEM";
  activityCategory: "ATTRACTION" | "RESTAURANT" | "MARKET" | "ACTIVITY";
  distanceLabel: string;
  travelTimeMin: number;
  recommendedMode: string;
  bestTimeToVisit: string;
  suggestedStartTime: string;
  suggestedEndTime: string;
  estimatedCost: number;
  whyRecommended: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  hoursVerified: boolean;
  sourceStatus: "VERIFIED_PLACE" | "UNVERIFIED_ESTIMATE";
  googleMapsUrl: string;
}

function mapToActivityCategory(
  category: NearbyHotelRecommendation["category"]
): "ATTRACTION" | "RESTAURANT" | "MARKET" | "ACTIVITY" {
  if (category === "RESTAURANT") return "RESTAURANT";
  if (category === "MARKET") return "MARKET";
  if (category === "BEACH" || category === "HIDDEN_GEM") return "ACTIVITY";
  return "ATTRACTION";
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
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
      include: { accommodations: true },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const raw = await req.json();
    const parsed = postSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid hotel request" },
        { status: 400 }
      );
    }

    let hotelName = parsed.data.hotelName?.trim() || "";
    const rawHotelUrl = parsed.data.hotelUrl?.trim() || "";
    let areaOrCity = parsed.data.areaOrCity?.trim() || trip.destination;
    let bookingSource = parsed.data.bookingSource?.trim() || "External App";
    const nightlyCost = parsed.data.nightlyCost ?? 0;

    let savedHotel = parsed.data.accommodationId
      ? trip.accommodations.find(
          (a) => a.id === parsed.data.accommodationId && !a.isEstimatedPrice
        ) ?? trip.accommodations.find((a) => a.id === parsed.data.accommodationId)
      : undefined;

    const linkInfo = rawHotelUrl ? await analyzeHotelBookingUrl(rawHotelUrl) : null;

    if (!savedHotel && hotelName) {
      savedHotel = trip.accommodations.find(
        (a) =>
          !a.isEstimatedPrice &&
          a.name.trim().toLowerCase() === hotelName.toLowerCase()
      );
    }

    const needsAddressHeal = Boolean(
      savedHotel &&
        /goa,\s*rajasthan/i.test(savedHotel.address) &&
        trip.destination.toLowerCase().includes("goa")
    );

    if (savedHotel) {
      hotelName = savedHotel.name;
      areaOrCity = needsAddressHeal
        ? trip.destination
        : savedHotel.address || trip.destination;
    } else {
      if (!hotelName && linkInfo?.extractedName) {
        hotelName = linkInfo.extractedName;
      }
      if (!hotelName) {
        return NextResponse.json(
          { error: "Please enter the hotel name or paste a valid hotel/Maps link." },
          { status: 400 }
        );
      }
      if (linkInfo?.platform && bookingSource === "External App") {
        bookingSource = linkInfo.platform;
      }
      if (
        linkInfo?.extractedLocality &&
        areaOrCity.toLowerCase() === trip.destination.toLowerCase() &&
        linkInfo.extractedLocality.length > areaOrCity.length
      ) {
        areaOrCity = linkInfo.extractedLocality;
      }
    }

    const searchResult = await searchPlacesAroundHotel({
      hotelName,
      areaOrCity,
      hintLat: needsAddressHeal
        ? null
        : (savedHotel?.latitude ?? linkInfo?.latitude ?? null),
      hintLng: needsAddressHeal
        ? null
        : (savedHotel?.longitude ?? linkInfo?.longitude ?? null),
    });

    if (savedHotel && (needsAddressHeal || linkInfo)) {
      savedHotel = await prisma.accommodation.update({
        where: { id: savedHotel.id },
        data: {
          address: searchResult.resolvedAddress || areaOrCity || savedHotel.address,
          latitude: searchResult.resolvedLat ?? savedHotel.latitude,
          longitude: searchResult.resolvedLng ?? savedHotel.longitude,
          bookingUrl: linkInfo?.normalizedUrl ?? savedHotel.bookingUrl,
        },
      });
    }

    if (!savedHotel) {
      const totalStay = nightlyCost * Math.max(1, trip.totalDays - 1);
      const stayCategory =
        nightlyCost >= 6500 ? "PREMIUM" : nightlyCost >= 2500 ? "MID_RANGE" : "BUDGET";

      savedHotel = await prisma.accommodation.create({
        data: {
          tripId: trip.id,
          budgetType: trip.selectedBudgetTier,
          name: hotelName,
          address: searchResult.resolvedAddress || areaOrCity,
          latitude: searchResult.resolvedLat,
          longitude: searchResult.resolvedLng,
          placeId: searchResult.hotelCandidate?.placeId ?? null,
          priceEstimate: nightlyCost,
          totalStayEstimate: totalStay,
          category: stayCategory,
          rating: searchResult.hotelCandidate?.rating ?? null,
          bookingUrl:
            linkInfo?.normalizedUrl ??
            searchResult.hotelCandidate?.googleMapsUrl ??
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${hotelName} ${areaOrCity}`
            )}`,
          description: `User-booked stay (${bookingSource}) in ${areaOrCity}${
            linkInfo?.extractedDescription ? ` — ${linkInfo.extractedDescription}` : ""
          }`,
          isEstimatedPrice: false,
        },
      });
    }

    const allCandidates: PlaceCandidate[] = [
      ...searchResult.nearbyCandidates.beachesAndNature,
      ...searchResult.nearbyCandidates.marketsAndShopping,
      ...searchResult.nearbyCandidates.foodAndCafes,
      ...searchResult.nearbyCandidates.attractions,
    ];

    const ai = getAIProvider();
    let neighborhoodSummary = `Places to explore around ${hotelName} (${areaOrCity}).`;
    let recommendations: NearbyHotelRecommendation[] = [];

    if (ai.isConfigured()) {
      const prefs = (trip.preferences ?? {}) as Record<string, unknown>;
      const foodPref = String(prefs.foodPreference ?? "No preference");
      const transportPref = String(prefs.transportPreference ?? "Local transit / Scooty");

      const candidateSummary =
        allCandidates.length > 0
          ? JSON.stringify(
              allCandidates.slice(0, 18).map((c) => ({
                name: c.name,
                address: c.formattedAddress,
                hours: c.openingHours ?? "Unverified",
                rating: c.rating ?? null,
              }))
            )
          : "No live Google Places results returned; recommend genuine, well-known nearby spots around that specific neighborhood and clearly note approximate travel times.";

      const aiResult = await ai.generateStructuredJson({
        schema: hotelNearbyResponseSchema,
        systemPrompt: `You are Voyager AI, a hyper-local Indian travel concierge.
The user already booked their stay at "${hotelName}" in "${areaOrCity}" (Trip: ${trip.destination}, Currency: ${trip.currency}, Budget Tier: ${trip.selectedBudgetTier}, Food preference: ${foodPref}, Transport: ${transportPref}).
Suggest 8 to 10 realistic nearby places to visit from this hotel across beaches/nature, local markets/shopping, restaurants/cafes, attractions, and sunset/hidden gems.
Rules:
- Keep recommendations genuinely near "${areaOrCity}" (avoid recommending places hours away across the state unless iconic).
- Prefer verified candidate places if provided in context.
- Use 24-hour HH:MM format for suggestedStartTime and suggestedEndTime.
- Express estimatedCost in ${trip.currency}.`,
        userPrompt: `Booked Hotel: ${hotelName}
Location/Area: ${searchResult.resolvedAddress}
Booking Link Context: ${linkInfo?.normalizedUrl ?? savedHotel.bookingUrl ?? "None"}${
          linkInfo?.extractedDescription ? ` | Details: ${linkInfo.extractedDescription}` : ""
        }
Verified Nearby Candidates: ${candidateSummary}

Return ONLY valid JSON matching this exact structure and exact property names:
{
  "neighborhoodSummary": "1-2 sentences describing what staying at this hotel unlocks nearby.",
  "recommendations": [
    {
      "placeName": "Exact Beach, Market, Cafe, or Attraction Name",
      "category": "BEACH | MARKET | RESTAURANT | ATTRACTION | HIDDEN_GEM",
      "distanceLabel": "1.5 km from hotel",
      "travelTimeMin": 6,
      "recommendedMode": "Rental scooty / Cab / Walk",
      "bestTimeToVisit": "16:30 – 18:30 (Sunset & shacks)",
      "suggestedStartTime": "16:30",
      "suggestedEndTime": "18:30",
      "estimatedCost": 300,
      "whyRecommended": "1-2 crisp sentences on why it fits this stay."
    }
  ]
}
Include 8 to 10 items in "recommendations" covering beaches, markets, restaurants/cafes, attractions, and hidden gems near ${areaOrCity}.`,
        temperature: 0.35,
      });

      neighborhoodSummary = aiResult.neighborhoodSummary;
      const hotelLat = savedHotel.latitude ?? searchResult.resolvedLat;
      const hotelLng = savedHotel.longitude ?? searchResult.resolvedLng;

      recommendations = aiResult.recommendations.map((rec, idx) => {
        const lowerName = rec.placeName.toLowerCase();
        const matched = allCandidates.find(
          (c) =>
            c.name.toLowerCase().includes(lowerName) ||
            lowerName.includes(c.name.toLowerCase())
        );

        const distKm =
          matched && hotelLat !== null && hotelLng !== null
            ? haversineKm(hotelLat, hotelLng, matched.latitude, matched.longitude)
            : null;

        return {
          id: `rec-${idx}-${rec.placeName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          placeName: matched?.name ?? rec.placeName,
          category: rec.category,
          activityCategory: mapToActivityCategory(rec.category),
          distanceLabel: distKm !== null ? `${distKm} km from hotel` : rec.distanceLabel,
          travelTimeMin: rec.travelTimeMin,
          recommendedMode: rec.recommendedMode,
          bestTimeToVisit: rec.bestTimeToVisit,
          suggestedStartTime: rec.suggestedStartTime,
          suggestedEndTime: rec.suggestedEndTime,
          estimatedCost: rec.estimatedCost,
          whyRecommended: rec.whyRecommended,
          address: matched?.formattedAddress ?? `Near ${areaOrCity}`,
          latitude: matched?.latitude ?? null,
          longitude: matched?.longitude ?? null,
          openingHours: matched?.openingHours ?? null,
          hoursVerified: Boolean(matched?.hoursVerified),
          sourceStatus: matched ? "VERIFIED_PLACE" : "UNVERIFIED_ESTIMATE",
          googleMapsUrl:
            matched?.googleMapsUrl ??
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${rec.placeName} ${areaOrCity}`
            )}`,
        };
      });
    } else if (allCandidates.length > 0) {
      recommendations = allCandidates.slice(0, 10).map((c, idx) => ({
        id: `place-${idx}-${c.placeId}`,
        placeName: c.name,
        category: c.types?.includes("restaurant") || c.types?.includes("cafe")
          ? "RESTAURANT"
          : "ATTRACTION",
        activityCategory: "ATTRACTION",
        distanceLabel: "Near hotel",
        travelTimeMin: 15,
        recommendedMode: "Cab / Scooty",
        bestTimeToVisit: c.openingHours ? "During open hours" : "Daytime",
        suggestedStartTime: "10:00",
        suggestedEndTime: "11:30",
        estimatedCost: 0,
        whyRecommended: `Verified Google Place near ${hotelName}.`,
        address: c.formattedAddress,
        latitude: c.latitude,
        longitude: c.longitude,
        openingHours: c.openingHours ?? null,
        hoursVerified: c.hoursVerified,
        sourceStatus: "VERIFIED_PLACE",
        googleMapsUrl:
          c.googleMapsUrl ??
          `https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`,
      }));
    } else {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in .env to generate AI nearby places for your booked hotel.",
        },
        { status: 503 }
      );
    }

    const updatedTrip = await getSerializedTripForUser(trip.id, session.user.id);

    return NextResponse.json({
      trip: updatedTrip,
      hotel: savedHotel,
      neighborhoodSummary,
      recommendations,
      mapsVerified: searchResult.mapsAvailable,
    });
  } catch (err) {
    console.error("[hotel-nearby POST]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to find nearby suggestions for your booked hotel.",
      },
      { status: 500 }
    );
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
    const trip = await prisma.trip.findFirst({
      where: { id: tripId, userId: session.user.id },
    });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const accommodationId = searchParams.get("accommodationId");
    if (!accommodationId) {
      return NextResponse.json(
        { error: "Missing accommodationId" },
        { status: 400 }
      );
    }

    await prisma.accommodation.deleteMany({
      where: {
        id: accommodationId,
        tripId: trip.id,
        isEstimatedPrice: false,
      },
    });

    const updatedTrip = await getSerializedTripForUser(trip.id, session.user.id);
    return NextResponse.json({ trip: updatedTrip });
  } catch (err) {
    console.error("[hotel-nearby DELETE]", err);
    return NextResponse.json(
      { error: "Failed to remove booked hotel" },
      { status: 500 }
    );
  }
}
