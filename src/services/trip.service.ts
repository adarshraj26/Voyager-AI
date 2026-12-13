import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import type { GeneratedTripBundle } from "@/lib/ai/itinerary-generator";
import type { BudgetTierType } from "@/lib/validation/trip.schema";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";
import { getDefaultParticipants } from "@/services/split.service";
import type { DocumentChecklistItem, SerializedTrip } from "@/types/trip";

function resolveCoverImage(destination: string, provided?: string): string {
  if (provided?.trim()) return provided.trim();
  const q = destination.toLowerCase();
  const match = CURATED_DESTINATIONS.find(
    (d) => q.includes(d.name.toLowerCase()) || q.includes(d.country.toLowerCase())
  );
  if (match) return match.imageUrl;
  return "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80";
}

function buildDefaultDocumentChecklist(destination: string): DocumentChecklistItem[] {
  return [
    {
      id: "doc-id",
      title: "Government-issued Photo ID (Aadhaar / Driving Licence / Voter ID / PAN)",
      category: "Identity",
      isChecked: false,
    },
    {
      id: "doc-passport",
      title: "Passport & e-Visa (for international visitors)",
      category: "Identity",
      isChecked: false,
      officialUrl: "https://indianvisaonline.gov.in/",
      note: "Not needed for Indian citizens on domestic trips; foreign nationals should verify e-Visa rules.",
    },
    {
      id: "doc-permit",
      title: `Inner Line / Protected Area Permit check for ${destination}`,
      category: "Permits & Entry",
      isChecked: false,
      note: "Required for select border regions such as Ladakh, Sikkim, Arunachal Pradesh, or Andaman restricted areas.",
    },
    {
      id: "doc-tickets",
      title: "IRCTC Train / Flight Tickets & Boarding Passes",
      category: "Transit",
      isChecked: false,
    },
    {
      id: "doc-hotel",
      title: "Hotel / Homestay Booking Confirmations",
      category: "Lodging",
      isChecked: false,
    },
    {
      id: "doc-insurance",
      title: "Travel & Medical Insurance Policy",
      category: "Insurance",
      isChecked: false,
    },
  ];
}

export async function saveGeneratedTrip(
  userId: string,
  bundle: GeneratedTripBundle
): Promise<string> {
  const { input, totalDays, travelers, coordinates, weather, places, rawAI, tiers } =
    bundle;
  const nights = Math.max(1, totalDays - 1);
  const coverImage = resolveCoverImage(input.destination, input.coverImage);

  // Wake Neon serverless compute before opening the interactive transaction
  await prisma.$queryRaw`SELECT 1`;

  const createdTrip = await prisma.$transaction(
    async (tx) => {
      const trip = await tx.trip.create({
        data: {
          userId,
          title: input.title?.trim() || rawAI.tripOverview.title,
          destination: input.destination,
          destinations: (input.destinations ?? [{ name: input.destination }]) as Prisma.InputJsonValue,
          country: input.country ?? coordinates?.country ?? null,
          latitude: coordinates?.latitude ?? null,
          longitude: coordinates?.longitude ?? null,
          coverImage,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          totalDays,
          adults: input.adults,
          children: input.children,
          infants: input.infants,
          travelers,
          tripType: input.tripType,
          selectedBudgetTier: input.selectedBudgetTier,
          customBudget: input.customBudget ?? null,
          currency: input.currency,
          preferences: input.preferences as Prisma.InputJsonValue,
          weatherSummary: weather as unknown as Prisma.InputJsonValue,
          travelInfo: {
            ...rawAI.tripOverview,
            emergencyInfo: {
              ...rawAI.tripOverview.emergencyInfo,
              hospitals: places.hospitals.map((h) => ({
                name: h.name,
                address: h.formattedAddress,
                googleMapsUrl: h.googleMapsUrl,
              })),
              policeStations: places.policeStations.map((p) => ({
                name: p.name,
                address: p.formattedAddress,
                googleMapsUrl: p.googleMapsUrl,
              })),
              pharmacies: places.pharmacies.map((ph) => ({
                name: ph.name,
                address: ph.formattedAddress,
                googleMapsUrl: ph.googleMapsUrl,
              })),
            },
          } as unknown as Prisma.InputJsonValue,
          documentChecklist: buildDefaultDocumentChecklist(
            input.destination
          ) as unknown as Prisma.InputJsonValue,
          participants: getDefaultParticipants(
            null,
            travelers
          ) as unknown as Prisma.InputJsonValue,
          status: "READY",
        },
      });

      const tierKeys: BudgetTierType[] = ["LOW", "MEDIUM", "HIGH"];

      await tx.tripBudget.createMany({
        data: tierKeys.map((tierKey) => ({
          tripId: trip.id,
          budgetType: tierKey,
          totalEstimatedCost: tiers[tierKey].budget.totalEstimatedCost,
          currency: input.currency,
          breakdown: tiers[tierKey].budget.breakdown as unknown as Prisma.InputJsonValue,
          overview: tiers[tierKey].plan.overview as unknown as Prisma.InputJsonValue,
          isSelected: tierKey === input.selectedBudgetTier,
        })),
      });

      const accommodationRows = tierKeys.flatMap((tierKey) =>
        tiers[tierKey].plan.accommodations.map((stay) => ({
          tripId: trip.id,
          budgetType: tierKey,
          name: stay.name,
          address: stay.address,
          latitude: stay.latitude ?? null,
          longitude: stay.longitude ?? null,
          placeId: stay.placeId ?? null,
          priceEstimate: stay.pricePerNightEstimate,
          totalStayEstimate: Math.round(stay.pricePerNightEstimate * nights * 100) / 100,
          category: stay.category,
          distanceToCenterKm: stay.distanceToCenterKm ?? null,
          rating: stay.rating ?? null,
          bookingUrl: stay.bookingUrl ?? null,
          description: stay.description,
          isEstimatedPrice: true,
        }))
      );
      if (accommodationRows.length > 0) {
        await tx.accommodation.createMany({ data: accommodationRows });
      }

      for (const tierKey of tierKeys) {
        for (const day of tiers[tierKey].days) {
          await tx.itineraryDay.create({
            data: {
              tripId: trip.id,
              budgetType: tierKey,
              dayNumber: day.dayNumber,
              date: new Date(day.date),
              title: day.title,
              description: day.description,
              weatherNote: day.weatherNote ?? null,
              totalDistanceKm: day.totalDistanceKm,
              totalTravelMinutes: day.totalTravelMinutes,
              estimatedDayCost: day.estimatedDayCost,
              activities: {
                createMany: {
                  data: day.activities.map((act, idx) => ({
                    placeName: act.name,
                    category: act.category,
                    address: act.address,
                    latitude: act.latitude ?? null,
                    longitude: act.longitude ?? null,
                    placeId: act.placeId ?? null,
                    photoUrl: act.photoUrl ?? null,
                    startTime: act.startTime,
                    endTime: act.endTime,
                    duration: act.durationMinutes,
                    distanceFromPrevKm: act.distanceFromPrevKm,
                    transportMode: act.transportMode,
                    travelDuration: act.travelDurationMinutes,
                    estimatedCost: act.estimatedCost,
                    priceLevel: act.priceLevel ?? null,
                    openingHours: act.openingHours,
                    hoursVerified: act.hoursVerified,
                    sourceStatus: act.sourceStatus,
                    googleMapsUrl: act.googleMapsUrl ?? null,
                    description: act.description,
                    recommendationReason: act.recommendationReason,
                    sequence: idx + 1,
                  })),
                },
              },
            },
          });
        }
      }

      // Seed initial category expenses from selected tier breakdown
      const selectedBreakdown = tiers[input.selectedBudgetTier].budget.breakdown;
      const arrivalMode = (input.preferences.arrivalTransportMode || "").toLowerCase();
      const intercityCategory: "FLIGHTS" | "TRAIN" | "BUS" | "ROAD_TRIP" | "TRANSPORTATION" =
        arrivalMode.includes("train")
          ? "TRAIN"
          : arrivalMode.includes("bus")
            ? "BUS"
            : arrivalMode.includes("road")
              ? "ROAD_TRIP"
              : arrivalMode.includes("plane") || arrivalMode.includes("flight")
                ? "FLIGHTS"
                : "TRANSPORTATION";
      const intercityLabel =
        intercityCategory === "TRAIN"
          ? "Estimated IRCTC train tickets"
          : intercityCategory === "BUS"
            ? "Estimated intercity Volvo / sleeper bus"
            : intercityCategory === "ROAD_TRIP"
              ? "Estimated highway fuel, tolls & road trip"
              : intercityCategory === "FLIGHTS"
                ? "Estimated flights / airfare"
                : "Estimated intercity arrival transit";

      const categoryPairs: Array<[
        "FLIGHTS" | "TRAIN" | "BUS" | "ROAD_TRIP" | "ACCOMMODATION" | "TRANSPORTATION" | "FOOD" | "ACTIVITIES" | "SHOPPING" | "MISCELLANEOUS",
        string,
        number
      ]> = [
        [intercityCategory, intercityLabel, selectedBreakdown.flights],
        ["ACCOMMODATION", "Estimated lodging total", selectedBreakdown.accommodation],
        ["TRANSPORTATION", "Estimated local transit", selectedBreakdown.transportation],
        ["FOOD", "Estimated dining & meals", selectedBreakdown.food],
        ["ACTIVITIES", "Estimated attractions & tickets", selectedBreakdown.activities],
        ["SHOPPING", "Estimated shopping allowance", selectedBreakdown.shopping],
        ["MISCELLANEOUS", "Miscellaneous & contingency", selectedBreakdown.miscellaneous],
      ];

      const expenseRows = categoryPairs
        .filter(([, , estimatedAmount]) => estimatedAmount > 0)
        .map(([category, description, estimatedAmount]) => ({
          tripId: trip.id,
          category,
          description,
          estimatedAmount,
          actualAmount: null,
          currency: input.currency,
        }));
      if (expenseRows.length > 0) {
        await tx.expense.createMany({ data: expenseRows });
      }

      if (rawAI.packingList.length > 0) {
        await tx.packingItem.createMany({
          data: rawAI.packingList.map((item) => ({
            tripId: trip.id,
            itemName: item.itemName,
            category: item.category,
            quantity: item.quantity,
            reason: item.reason ?? null,
            isPacked: false,
          })),
        });
      }

      return trip;
    },
    { maxWait: 20000, timeout: 60000 }
  );

  return createdTrip.id;
}

export async function getSerializedTripForUser(
  tripId: string,
  userId: string
): Promise<SerializedTrip | null> {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, userId },
    include: {
      budgets: true,
      days: {
        orderBy: [{ budgetType: "asc" }, { dayNumber: "asc" }],
        include: {
          activities: {
            orderBy: { sequence: "asc" },
          },
        },
      },
      accommodations: true,
      expenses: { orderBy: { createdAt: "asc" } },
      packingItems: { orderBy: [{ category: "asc" }, { itemName: "asc" }] },
      chats: { orderBy: { createdAt: "asc" } },
      shares: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!trip) return null;
  return serializeTripRecord(trip);
}

export async function getSerializedTripByShareToken(
  shareToken: string
): Promise<{ trip: SerializedTrip; permission: "VIEW" | "EDIT" } | null> {
  const share = await prisma.tripShare.findUnique({
    where: { shareToken },
    include: {
      trip: {
        include: {
          budgets: true,
          days: {
            orderBy: [{ budgetType: "asc" }, { dayNumber: "asc" }],
            include: {
              activities: {
                orderBy: { sequence: "asc" },
              },
            },
          },
          accommodations: true,
          expenses: { orderBy: { createdAt: "asc" } },
          packingItems: { orderBy: [{ category: "asc" }, { itemName: "asc" }] },
          chats: { orderBy: { createdAt: "asc" } },
          shares: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!share || !share.isActive) return null;
  if (share.expiresAt && share.expiresAt < new Date()) return null;

  return {
    trip: serializeTripRecord(share.trip),
    permission: share.permission,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeTripRecord(trip: any): SerializedTrip {
  return {
    ...trip,
    startDate: trip.startDate.toISOString(),
    endDate: trip.endDate.toISOString(),
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    days: (trip.days ?? []).map((d: any) => ({
      ...d,
      date: d.date.toISOString(),
      createdAt: d.createdAt?.toISOString?.(),
      updatedAt: d.updatedAt?.toISOString?.(),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expenses: (trip.expenses ?? []).map((e: any) => ({
      ...e,
      date: e.date ? e.date.toISOString() : null,
      createdAt: e.createdAt?.toISOString?.(),
      updatedAt: e.updatedAt?.toISOString?.(),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    chats: (trip.chats ?? []).map((c: any) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    shares: (trip.shares ?? []).map((s: any) => ({
      ...s,
      expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
      createdAt: s.createdAt?.toISOString?.(),
    })),
  };
}

export async function duplicateTripForUser(tripId: string, userId: string): Promise<string | null> {
  const existing = await prisma.trip.findFirst({
    where: { id: tripId, userId },
    include: {
      budgets: true,
      days: { include: { activities: true } },
      accommodations: true,
      expenses: true,
      packingItems: true,
    },
  });

  if (!existing) return null;

  const copy = await prisma.$transaction(async (tx) => {
    const newTrip = await tx.trip.create({
      data: {
        userId,
        title: `${existing.title} (Copy)`,
        destination: existing.destination,
        destinations: existing.destinations ?? Prisma.JsonNull,
        country: existing.country,
        latitude: existing.latitude,
        longitude: existing.longitude,
        coverImage: existing.coverImage,
        startDate: existing.startDate,
        endDate: existing.endDate,
        totalDays: existing.totalDays,
        adults: existing.adults,
        children: existing.children,
        infants: existing.infants,
        travelers: existing.travelers,
        tripType: existing.tripType,
        selectedBudgetTier: existing.selectedBudgetTier,
        customBudget: existing.customBudget,
        currency: existing.currency,
        preferences: existing.preferences as Prisma.InputJsonValue,
        weatherSummary: existing.weatherSummary ?? Prisma.JsonNull,
        travelInfo: existing.travelInfo ?? Prisma.JsonNull,
        documentChecklist: existing.documentChecklist ?? Prisma.JsonNull,
        status: existing.status,
      },
    });

    for (const b of existing.budgets) {
      await tx.tripBudget.create({
        data: {
          tripId: newTrip.id,
          budgetType: b.budgetType,
          totalEstimatedCost: b.totalEstimatedCost,
          currency: b.currency,
          breakdown: b.breakdown as Prisma.InputJsonValue,
          overview: b.overview ?? Prisma.JsonNull,
          isSelected: b.isSelected,
        },
      });
    }

    for (const stay of existing.accommodations) {
      await tx.accommodation.create({
        data: {
          tripId: newTrip.id,
          budgetType: stay.budgetType,
          name: stay.name,
          address: stay.address,
          latitude: stay.latitude,
          longitude: stay.longitude,
          placeId: stay.placeId,
          priceEstimate: stay.priceEstimate,
          totalStayEstimate: stay.totalStayEstimate,
          category: stay.category,
          distanceToCenterKm: stay.distanceToCenterKm,
          rating: stay.rating,
          bookingUrl: stay.bookingUrl,
          description: stay.description,
          isEstimatedPrice: stay.isEstimatedPrice,
        },
      });
    }

    for (const day of existing.days) {
      const newDay = await tx.itineraryDay.create({
        data: {
          tripId: newTrip.id,
          budgetType: day.budgetType,
          dayNumber: day.dayNumber,
          date: day.date,
          title: day.title,
          description: day.description,
          weatherNote: day.weatherNote,
          totalDistanceKm: day.totalDistanceKm,
          totalTravelMinutes: day.totalTravelMinutes,
          estimatedDayCost: day.estimatedDayCost,
        },
      });
      for (const act of day.activities) {
        await tx.itineraryActivity.create({
          data: {
            itineraryDayId: newDay.id,
            placeName: act.placeName,
            category: act.category,
            address: act.address,
            latitude: act.latitude,
            longitude: act.longitude,
            placeId: act.placeId,
            photoUrl: act.photoUrl,
            startTime: act.startTime,
            endTime: act.endTime,
            duration: act.duration,
            distanceFromPrevKm: act.distanceFromPrevKm,
            transportMode: act.transportMode,
            travelDuration: act.travelDuration,
            estimatedCost: act.estimatedCost,
            priceLevel: act.priceLevel,
            openingHours: act.openingHours,
            hoursVerified: act.hoursVerified,
            sourceStatus: act.sourceStatus,
            googleMapsUrl: act.googleMapsUrl,
            description: act.description,
            recommendationReason: act.recommendationReason,
            notes: act.notes,
            isCompleted: false,
            sequence: act.sequence,
          },
        });
      }
    }

    for (const exp of existing.expenses) {
      await tx.expense.create({
        data: {
          tripId: newTrip.id,
          category: exp.category,
          description: exp.description,
          estimatedAmount: exp.estimatedAmount,
          actualAmount: exp.actualAmount,
          currency: exp.currency,
          dayNumber: exp.dayNumber,
          date: exp.date,
        },
      });
    }

    for (const item of existing.packingItems) {
      await tx.packingItem.create({
        data: {
          tripId: newTrip.id,
          itemName: item.itemName,
          category: item.category,
          quantity: item.quantity,
          reason: item.reason,
          isPacked: false,
        },
      });
    }

    return newTrip;
  });

  return copy.id;
}

export async function createOrGetTripShare(
  tripId: string,
  userId: string,
  permission: "VIEW" | "EDIT" = "VIEW"
) {
  const trip = await prisma.trip.findFirst({ where: { id: tripId, userId } });
  if (!trip) return null;

  const shareToken = crypto.randomBytes(16).toString("hex");
  return prisma.tripShare.create({
    data: {
      tripId,
      shareToken,
      permission,
      isActive: true,
    },
  });
}
