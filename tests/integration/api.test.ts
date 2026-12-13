import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { autocompleteDestination } from "@/lib/google-maps/places.service";
import { computeRouteLeg, mapTransportTextToRouteMode } from "@/lib/google-maps/routes.service";

// Mock auth and prisma for API authorization, expense tracking, and itinerary editing integration tests
vi.mock("@/lib/auth/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/database/prisma", () => ({
  isDatabaseConfigured: vi.fn(() => true),
  prisma: {
    trip: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
      update: vi.fn(),
    },
    itineraryDay: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    itineraryActivity: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    tripBudget: {
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    expense: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

vi.mock("@/services/trip.service", () => ({
  getSerializedTripForUser: vi.fn(async (tripId: string, userId: string) => ({
    id: tripId,
    userId,
    title: "Test Trip",
  })),
}));

import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/database/prisma";
import { GET as getTrip } from "@/app/api/trips/[tripId]/route";
import { POST as addExpense } from "@/app/api/trips/[tripId]/expenses/route";
import { PATCH as editActivity } from "@/app/api/trips/[tripId]/activities/route";

describe("Route calculation integration", () => {
  const originalKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = originalKey;
  });

  it("maps human transport text to Google Routes travelMode", () => {
    expect(mapTransportTextToRouteMode("Walk")).toBe("WALK");
    expect(mapTransportTextToRouteMode("Subway Metro")).toBe("TRANSIT");
    expect(mapTransportTextToRouteMode("Rental bike/scooty")).toBe("TWO_WHEELER");
    expect(mapTransportTextToRouteMode("Private Taxi")).toBe("DRIVE");
  });

  it("returns unavailable gracefully when GOOGLE_MAPS_SERVER_API_KEY is missing", async () => {
    delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
    const res = await computeRouteLeg({
      origin: { latitude: 35.0, longitude: 135.7 },
      destination: { latitude: 35.02, longitude: 135.75 },
      travelMode: "WALK",
    });
    expect(res.available).toBe(false);
    expect(res.source).toBe("unavailable");
  });

  it("returns Goa, India first when searching Goa without Google Maps key", async () => {
    delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 })
    );
    const res = await autocompleteDestination("Goa");
    expect(res.suggestions.length).toBeGreaterThan(0);
    expect(res.suggestions[0].name).toBe("Goa, India");
  });

  it("parses Google Routes API distance and duration when configured", async () => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = "test-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          routes: [
            {
              distanceMeters: 2450,
              duration: "900s",
              polyline: { encodedPolyline: "_p~iF~ps|U_ulLnnqC" },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const res = await computeRouteLeg({
      origin: { latitude: 35.0, longitude: 135.7 },
      destination: { latitude: 35.02, longitude: 135.75 },
      travelMode: "WALK",
    });
    expect(res.available).toBe(true);
    expect(res.distanceKm).toBe(2.45);
    expect(res.durationMinutes).toBe(15);
    expect(res.encodedPolyline).toBe("_p~iF~ps|U_ulLnnqC");
  });
});

describe("Trip authorization, expense tracking & itinerary editing routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated access to trip endpoints (401)", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const res = await getTrip(new Request("http://localhost/api/trips/t1"), {
      params: Promise.resolve({ tripId: "t1" }),
    });
    expect(res.status).toBe(401);
  });

  it("creates a custom expense only for the trip owner", async () => {
    vi.mocked(auth).mockResolvedValueOnce({ user: { id: "user-1" } } as never);
    vi.mocked(prisma.trip.findFirst).mockResolvedValueOnce({ id: "trip-1", userId: "user-1" } as never);

    const res = await addExpense(
      new Request("http://localhost/api/trips/trip-1/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "FOOD",
          description: "Ramen dinner",
          estimatedAmount: 25,
          actualAmount: 22,
          currency: "INR",
          dayNumber: 1,
        }),
      }),
      { params: Promise.resolve({ tripId: "trip-1" }) }
    );

    expect(res.status).toBe(201);
    expect(prisma.expense.create).toHaveBeenCalledTimes(1);
  });

  it("edits an itinerary activity and resyncs day & budget metrics", async () => {
    vi.mocked(auth).mockResolvedValueOnce({ user: { id: "user-1" } } as never);
    vi.mocked(prisma.itineraryActivity.findFirst).mockResolvedValueOnce({
      id: "act-1",
      itineraryDayId: "day-1",
      sequence: 1,
      itineraryDay: { activities: [{ id: "act-1", sequence: 1 }] },
    } as never);
    vi.mocked(prisma.itineraryDay.findUnique).mockResolvedValueOnce({
      id: "day-1",
      budgetType: "MEDIUM",
      activities: [{ estimatedCost: 35, distanceFromPrevKm: 1.2, travelDuration: 10 }],
    } as never);
    vi.mocked(prisma.trip.findUnique).mockResolvedValueOnce({
      id: "trip-1",
      travelers: 2,
      totalDays: 3,
      budgets: [
        {
          id: "bud-1",
          budgetType: "MEDIUM",
          breakdown: {
            flights: 0,
            accommodation: 300,
            transportation: 20,
            food: 35,
            activities: 0,
            shopping: 0,
            miscellaneous: 0,
          },
        },
      ],
      days: [{ activities: [{ category: "RESTAURANT", estimatedCost: 35 }] }],
    } as never);

    const res = await editActivity(
      new Request("http://localhost/api/trips/trip-1/activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityId: "act-1",
          isCompleted: true,
          notes: "Booked window table",
        }),
      }),
      { params: Promise.resolve({ tripId: "trip-1" }) }
    );

    expect(res.status).toBe(200);
    expect(prisma.itineraryActivity.update).toHaveBeenCalled();
    expect(prisma.tripBudget.update).toHaveBeenCalled();
  });
});
