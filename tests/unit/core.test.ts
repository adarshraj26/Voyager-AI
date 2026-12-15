import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  calculateTripDays,
  createTripInputSchema,
  getSuggestedStartingZones,
  validateDateRange,
} from "@/lib/validation/trip.schema";
import { aiGeneratedTripSchema } from "@/lib/validation/itinerary.schema";
import {
  calculateTierBudgetFromPlan,
  recalculateBreakdownFromActivities,
} from "@/services/budget.service";
import {
  computeDayMetrics,
  normalizeAndValidateSchedule,
} from "@/services/itinerary.service";
import { calculateGroupSettlements } from "@/services/split.service";
import { getIndiaSeasonalAdvisories } from "@/lib/utilities/india-advisories";
import { formatTripForWhatsApp } from "@/lib/utilities/whatsapp-summary";
import { matchCuratedIndianDestinations } from "@/lib/google-maps/places.service";
import { parseHotelUrlStructure } from "@/lib/utilities/hotel-link-parser";
import { buildTripIcsContent } from "@/lib/utilities/ics-export";
import { getIndiaArrivalHubGuide } from "@/lib/utilities/india-arrival-hub";
import { computeTripWrappedStats } from "@/lib/utilities/wrapped-stats";
import { cascadeShiftSchedule, optimizeDaySequence } from "@/services/route-optimizer";

describe("Authentication password helpers", () => {
  it("hashes and verifies matching passwords while rejecting mismatches", async () => {
    const hash = await hashPassword("VoyagerPass!2026");
    expect(hash).not.toBe("VoyagerPass!2026");
    expect(await verifyPassword("VoyagerPass!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });
});

describe("Trip creation & date validation", () => {
  it("calculates inclusive trip days accurately", () => {
    expect(calculateTripDays("2026-06-01", "2026-06-05")).toBe(5);
    expect(calculateTripDays("2026-06-01", "2026-06-01")).toBe(1);
    expect(calculateTripDays("2026-06-10", "2026-06-05")).toBe(0);
  });

  it("rejects inverted date ranges and trips over 30 days", () => {
    expect(validateDateRange("2026-06-10", "2026-06-05").valid).toBe(false);
    expect(validateDateRange("2026-06-01", "2026-07-15").valid).toBe(false);
    expect(validateDateRange("2026-06-01", "2026-06-07")).toEqual({
      valid: true,
      days: 7,
    });
  });

  it("validates complete createTripInputSchema payload", () => {
    const valid = createTripInputSchema.safeParse({
      destination: "Jaipur, India",
      startDate: "2026-10-01",
      endDate: "2026-10-05",
      adults: 2,
      children: 1,
      infants: 0,
      tripType: "family",
      selectedBudgetTier: "MEDIUM",
      currency: "INR",
      preferences: {
        originCity: "Mumbai",
        arrivalTransportMode: "Train (IRCTC)",
        startingZone: "South Goa",
        interests: ["Culture", "Food and restaurants"],
        pace: "Balanced",
        transportPreference: "Rental bike/scooty",
        foodPreference: "Mixed (Veg & Non-Veg)",
      },
    });
    expect(valid.success).toBe(true);
    expect(getSuggestedStartingZones("Goa, India")).toContain("South Goa");
    expect(getSuggestedStartingZones("Goa, India")).toContain("Old Goa");
    expect(getSuggestedStartingZones("Goa, India")).toContain("North Goa");

    const invalidDates = createTripInputSchema.safeParse({
      destination: "Jaipur, India",
      startDate: "2026-10-10",
      endDate: "2026-10-05",
      preferences: {},
    });
    expect(invalidDates.success).toBe(false);
  });
});

describe("Activity scheduling & budget calculations", () => {
  it("sorts out-of-order activities and resolves overlapping start times", () => {
    const normalized = normalizeAndValidateSchedule([
      {
        name: "Lunch",
        category: "RESTAURANT",
        address: "Center",
        startTime: "10:30",
        endTime: "11:30",
        durationMinutes: 60,
        distanceFromPrevKm: 1.5,
        travelDurationMinutes: 15,
        transportMode: "Walk",
        estimatedCost: 25,
        openingHours: "10:00-22:00",
        hoursVerified: true,
        sourceStatus: "VERIFIED_PLACE",
        description: "Local lunch spot",
        recommendationReason: "Nearby",
      },
      {
        name: "Temple",
        category: "ATTRACTION",
        address: "Hilltop",
        startTime: "09:00",
        endTime: "11:00",
        durationMinutes: 120,
        distanceFromPrevKm: 0,
        travelDurationMinutes: 0,
        transportMode: "Walk",
        estimatedCost: 10,
        openingHours: "08:00-17:00",
        hoursVerified: true,
        sourceStatus: "VERIFIED_PLACE",
        description: "Historic temple",
        recommendationReason: "Iconic",
      },
    ]);

    expect(normalized[0].name).toBe("Temple");
    expect(normalized[1].name).toBe("Lunch");
    // Temple ends at 11:00 + 15m travel buffer => Lunch pushed to 11:15
    expect(normalized[1].startTime).toBe("11:15");
    expect(normalized[1].endTime).toBe("12:15");
  });

  it("computes day metrics and calculates tier budgets from underlying items", () => {
    const metrics = computeDayMetrics([
      { estimatedCost: 15, distanceFromPrevKm: 0, travelDuration: 0 },
      { estimatedCost: 30, distanceFromPrevKm: 2.4, travelDuration: 12 },
    ]);
    expect(metrics).toEqual({
      estimatedDayCost: 45,
      totalDistanceKm: 2.4,
      totalTravelMinutes: 12,
    });

    const summary = calculateTierBudgetFromPlan({
      totalDays: 4,
      travelers: 2,
      plan: {
        overview: {
          summary: "Balanced 4-day itinerary",
          highlights: ["Temples"],
          accommodationStyle: "Boutique",
          transportationStyle: "Public",
          diningStyle: "Local",
          activitiesStyle: "Balanced",
        },
        flightsEstimate: 800,
        shoppingEstimate: 100,
        miscEstimate: 50,
        accommodations: [
          {
            name: "Hotel Central",
            address: "123 Main",
            pricePerNightEstimate: 150,
            category: "MID_RANGE",
            description: "Central stay",
          },
        ],
        days: [
          {
            dayNumber: 1,
            date: "2026-10-01",
            title: "Arrival",
            description: "Explore",
            activities: [
              {
                name: "Lunch",
                category: "RESTAURANT",
                address: "Addr",
                startTime: "12:00",
                endTime: "13:00",
                durationMinutes: 60,
                distanceFromPrevKm: 0,
                travelDurationMinutes: 0,
                transportMode: "Walk",
                estimatedCost: 40,
                openingHours: "Hours unverified",
                hoursVerified: false,
                sourceStatus: "UNVERIFIED_ESTIMATE",
                description: "Meal",
                recommendationReason: "Good",
              },
              {
                name: "Museum",
                category: "ATTRACTION",
                address: "Addr",
                startTime: "14:00",
                endTime: "16:00",
                durationMinutes: 120,
                distanceFromPrevKm: 1,
                travelDurationMinutes: 10,
                transportMode: "Metro",
                estimatedCost: 25,
                openingHours: "Hours unverified",
                hoursVerified: false,
                sourceStatus: "UNVERIFIED_ESTIMATE",
                description: "Art",
                recommendationReason: "Culture",
              },
            ],
          },
        ],
      },
    });

    // 3 nights * 150 = 450 accommodation + 800 flights + 40 food + 25 activities + 100 shopping + 50 misc = 1465
    expect(summary.totalEstimatedCost).toBe(1465);
    expect(summary.costPerPerson).toBe(732.5);

    const updated = recalculateBreakdownFromActivities({
      days: [{ activities: [{ category: "RESTAURANT", estimatedCost: 60 }] }],
      existingBreakdown: summary.breakdown,
      travelers: 2,
      totalDays: 4,
    });
    expect(updated.breakdown.food).toBe(60);
    expect(updated.breakdown.activities).toBe(0);
    expect(updated.totalEstimatedCost).toBe(1460);
  });
});

describe("Itinerary JSON validation schema", () => {
  it("rejects malformed AI JSON missing required budget plans", () => {
    const res = aiGeneratedTripSchema.safeParse({
      tripOverview: { title: "Bad", summary: "Too short" },
      budgetPlans: {},
      packingList: [],
    });
    expect(res.success).toBe(false);
  });
});

describe("Group expense splitting, India advisories & WhatsApp formatter", () => {
  it("calculates Splitwise-style minimum settlements accurately", () => {
    const result = calculateGroupSettlements(
      [
        {
          id: "e1",
          tripId: "t1",
          category: "ACCOMMODATION",
          description: "South Goa Resort",
          estimatedAmount: 6000,
          actualAmount: 6000,
          paidBy: "Aarav",
          splitBetween: ["Aarav", "Riya", "Kabir"],
          currency: "INR",
          dayNumber: 1,
          date: null,
        },
        {
          id: "e2",
          tripId: "t1",
          category: "TRANSPORTATION",
          description: "Scooty Rental",
          estimatedAmount: 1500,
          actualAmount: 1500,
          paidBy: "Riya",
          splitBetween: ["Aarav", "Riya", "Kabir"],
          currency: "INR",
          dayNumber: 1,
          date: null,
        },
      ],
      ["Aarav", "Riya", "Kabir"]
    );

    // Total = 7500 -> 2500 each. Aarav paid 6000 (+3500), Riya paid 1500 (-1000), Kabir paid 0 (-2500)
    expect(result.totalTrackedSpend).toBe(7500);
    expect(result.settlements).toEqual([
      { from: "Kabir", to: "Aarav", amount: 2500 },
      { from: "Riya", to: "Aarav", amount: 1000 },
    ]);
  });

  it("detects monsoon, peak season, winter closure & ILP advisories for India", () => {
    const goaJuly = getIndiaSeasonalAdvisories({
      destination: "Goa, India",
      startDate: "2027-07-10",
      endDate: "2027-07-14",
    });
    expect(goaJuly.some((a) => a.category === "MONSOON")).toBe(true);

    const ladakhDec = getIndiaSeasonalAdvisories({
      destination: "Leh & Ladakh, India",
      startDate: "2026-12-20",
      endDate: "2026-12-26",
    });
    expect(ladakhDec.some((a) => a.category === "WINTER_CLOSURE")).toBe(true);
    expect(ladakhDec.some((a) => a.category === "PERMIT")).toBe(true);
  });

  it("formats a clean WhatsApp itinerary summary", () => {
    const text = formatTripForWhatsApp({
      id: "t1",
      userId: "u1",
      title: "Goa Winter Escape",
      destination: "Goa, India",
      destinations: null,
      country: "India",
      latitude: 15.2993,
      longitude: 74.124,
      coverImage: null,
      startDate: "2026-12-23T00:00:00.000Z",
      endDate: "2026-12-26T00:00:00.000Z",
      totalDays: 4,
      adults: 2,
      children: 0,
      infants: 0,
      travelers: 2,
      tripType: "couple",
      selectedBudgetTier: "LOW",
      customBudget: null,
      currency: "INR",
      preferences: {
        originCity: "Mumbai",
        arrivalTransportMode: "Train (IRCTC)",
        startingZone: "South Goa",
        zoneNightsBreakdown: [],
        interests: ["Beaches"],
        pace: "Balanced",
        transportPreference: "Rental bike/scooty",
        foodPreference: "Mixed (Veg & Non-Veg)",
        accommodationPreference: "",
        accessibilityRequirements: "",
        placesToAvoid: "",
        specialRequests: "",
      },
      weatherSummary: null,
      travelInfo: null,
      documentChecklist: null,
      participants: ["You", "Riya"],
      status: "READY",
      isPublic: false,
      createdAt: "2026-12-12T00:00:00.000Z",
      updatedAt: "2026-12-12T00:00:00.000Z",
      budgets: [
        {
          id: "b1",
          tripId: "t1",
          budgetType: "LOW",
          totalEstimatedCost: 12000,
          currency: "INR",
          breakdown: {
            flights: 2000,
            accommodation: 4000,
            transportation: 1500,
            food: 2500,
            activities: 1000,
            shopping: 500,
            miscellaneous: 500,
          },
          overview: null,
          isSelected: true,
        },
      ],
      days: [
        {
          id: "d1",
          tripId: "t1",
          budgetType: "LOW",
          dayNumber: 1,
          date: "2026-12-23T00:00:00.000Z",
          title: "Arrival in South Goa",
          description: null,
          weatherNote: null,
          totalDistanceKm: 12,
          totalTravelMinutes: 30,
          estimatedDayCost: 1200,
          activities: [
            {
              id: "a1",
              itineraryDayId: "d1",
              placeName: "Colva Beach",
              category: "ATTRACTION",
              address: "South Goa",
              latitude: null,
              longitude: null,
              placeId: null,
              photoUrl: null,
              startTime: "16:00",
              endTime: "18:00",
              duration: 120,
              distanceFromPrevKm: 0,
              transportMode: "Rental bike/scooty",
              travelDuration: 0,
              estimatedCost: 0,
              priceLevel: null,
              openingHours: null,
              hoursVerified: false,
              sourceStatus: "UNVERIFIED_ESTIMATE",
              googleMapsUrl: null,
              description: "Sunset walk",
              recommendationReason: null,
              notes: null,
              isCompleted: false,
              sequence: 1,
            },
          ],
        },
      ],
      accommodations: [],
      expenses: [],
      packingItems: [],
      chats: [],
      shares: [],
    });

    expect(text).toContain("*Goa Winter Escape*");
    expect(text).toContain("Mumbai → Goa, India (Train (IRCTC))");
    expect(text).toContain("Colva Beach");
  });

  it("disambiguates Goa, India and Colva, South Goa without falling back to Goa, Rajasthan", () => {
    const goaMatches = matchCuratedIndianDestinations("Goa, India");
    expect(goaMatches.length).toBeGreaterThan(0);
    expect(goaMatches[0].name).toBe("Goa, India");
    expect(goaMatches[0].formattedAddress).not.toContain("Rajasthan");

    const colvaMatches = matchCuratedIndianDestinations("Colva, South Goa");
    expect(colvaMatches[0].name).toBe("Colva, South Goa, India");
    expect(colvaMatches[0].latitude).toBeCloseTo(15.2799, 2);
  });

  it("extracts hotel name, platform, and coordinates from booking and Google Maps URLs", () => {
    const agoda = parseHotelUrlStructure(
      "https://www.agoda.com/williams-beach-resort/hotel/goa-in.html"
    );
    expect(agoda?.platform).toBe("Agoda");
    expect(agoda?.extractedName).toBe("Williams Beach Resort");
    expect(agoda?.extractedLocality).toBe("Goa, India");

    const gmaps = parseHotelUrlStructure(
      "https://www.google.com/maps/place/Williams+Beach+Resort/@15.2804,73.9221,17z"
    );
    expect(gmaps?.platform).toBe("Google Maps");
    expect(gmaps?.extractedName).toBe("Williams Beach Resort");
    expect(gmaps?.latitude).toBeCloseTo(15.2804, 4);
    expect(gmaps?.longitude).toBeCloseTo(73.9221, 4);

    // Reject localhost/SSRF URLs
    expect(parseHotelUrlStructure("http://127.0.0.1:3000/secret")).toBeNull();
  });

  it("generates zone-aware India arrival hub & last-mile guides", () => {
    const southGoa = getIndiaArrivalHubGuide({
      destination: "Goa, India",
      originCity: "Mumbai",
      arrivalTransportMode: "Train (IRCTC)",
      startingZone: "South Goa",
    });
    expect(southGoa.recommendedHubs[0].name).toContain("Madgaon Junction");
    expect(southGoa.originSummary).toContain("Mumbai");

    const northGoa = getIndiaArrivalHubGuide({
      destination: "Goa, India",
      originCity: "Bengaluru",
      arrivalTransportMode: "Flight",
      startingZone: "North Goa",
    });
    expect(northGoa.recommendedHubs[0].name).toContain("Thivim");
  });

  it("builds valid RFC-5545 ICS calendar content from itinerary activities", () => {
    const ics = buildTripIcsContent({
      id: "t1",
      userId: "u1",
      title: "Goa Test Trip",
      destination: "Goa, India",
      destinations: [],
      country: "India",
      latitude: null,
      longitude: null,
      coverImage: null,
      startDate: "2026-12-23T00:00:00.000Z",
      endDate: "2026-12-25T00:00:00.000Z",
      totalDays: 2,
      adults: 2,
      children: 0,
      infants: 0,
      travelers: 2,
      tripType: "couple",
      selectedBudgetTier: "LOW",
      customBudget: null,
      currency: "INR",
      preferences: {
        originCity: "Mumbai",
        arrivalTransportMode: "Train (IRCTC)",
        startingZone: "South Goa",
        zoneNightsBreakdown: [],
        interests: [],
        pace: "Balanced",
        transportPreference: "Scooty",
        foodPreference: "Mixed",
        accommodationPreference: "",
        accessibilityRequirements: "",
        placesToAvoid: "",
        specialRequests: "",
      },
      status: "READY",
      isPublic: false,
      weatherSummary: null,
      travelInfo: null,
      documentChecklist: null,
      participants: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
      budgets: [],
      days: [
        {
          id: "d1",
          tripId: "t1",
          budgetType: "LOW",
          dayNumber: 1,
          date: "2026-12-23T00:00:00.000Z",
          title: "South Goa Coast",
          description: null,
          weatherNote: null,
          totalDistanceKm: 5,
          totalTravelMinutes: 15,
          estimatedDayCost: 500,
          activities: [
            {
              id: "act1",
              itineraryDayId: "d1",
              placeName: "Colva Beach",
              category: "ACTIVITY",
              address: "Colva, South Goa",
              latitude: null,
              longitude: null,
              placeId: null,
              photoUrl: null,
              startTime: "16:30",
              endTime: "18:30",
              duration: 120,
              distanceFromPrevKm: 0,
              transportMode: "Scooty",
              travelDuration: 0,
              estimatedCost: 200,
              priceLevel: null,
              openingHours: null,
              hoursVerified: false,
              sourceStatus: "UNVERIFIED_ESTIMATE",
              googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Colva",
              description: "Evening beach walk",
              recommendationReason: null,
              notes: null,
              isCompleted: false,
              sequence: 1,
            },
          ],
        },
      ],
      accommodations: [],
      expenses: [],
      packingItems: [],
      chats: [],
      shares: [],
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261223T163000");
    expect(ics).toContain("SUMMARY:Day 1: Colva Beach");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("computes Voyager Wrapped trip awards & MVP spender stats", () => {
    const stats = computeTripWrappedStats({
      id: "t1",
      userId: "u1",
      title: "Goa Wrapped Demo",
      destination: "Goa, India",
      destinations: [],
      country: "India",
      latitude: null,
      longitude: null,
      coverImage: null,
      startDate: "2026-12-23T00:00:00.000Z",
      endDate: "2026-12-26T00:00:00.000Z",
      totalDays: 4,
      adults: 3,
      children: 0,
      infants: 0,
      travelers: 3,
      tripType: "friends",
      selectedBudgetTier: "LOW",
      customBudget: null,
      currency: "INR",
      preferences: {
        originCity: "Pune",
        arrivalTransportMode: "Bus",
        startingZone: "South Goa",
        zoneNightsBreakdown: [],
        interests: [],
        pace: "Balanced",
        transportPreference: "Scooty",
        foodPreference: "Mixed",
        accommodationPreference: "",
        accessibilityRequirements: "",
        placesToAvoid: "",
        specialRequests: "",
      },
      status: "READY",
      isPublic: false,
      weatherSummary: null,
      travelInfo: null,
      documentChecklist: null,
      participants: ["Adarsh", "Riya", "Kabir"],
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
      budgets: [
        {
          id: "b1",
          tripId: "t1",
          budgetType: "LOW",
          totalEstimatedCost: 18000,
          currency: "INR",
          breakdown: {
            flights: 0,
            accommodation: 6000,
            transportation: 3000,
            food: 5000,
            activities: 2500,
            shopping: 1000,
            miscellaneous: 500,
          },
          overview: null,
          isSelected: true,
        },
      ],
      days: [
        {
          id: "d1",
          tripId: "t1",
          budgetType: "LOW",
          dayNumber: 1,
          date: "2026-12-23T00:00:00.000Z",
          title: "South Goa Beaches",
          description: null,
          weatherNote: null,
          totalDistanceKm: 18.5,
          totalTravelMinutes: 40,
          estimatedDayCost: 2200,
          activities: [
            {
              id: "act1",
              itineraryDayId: "d1",
              placeName: "Palolem Beach",
              category: "ACTIVITY",
              address: "South Goa",
              latitude: null,
              longitude: null,
              placeId: null,
              photoUrl: null,
              startTime: "10:00",
              endTime: "12:00",
              duration: 120,
              distanceFromPrevKm: 0,
              transportMode: "Scooty",
              travelDuration: 0,
              estimatedCost: 200,
              priceLevel: null,
              openingHours: null,
              hoursVerified: false,
              sourceStatus: "UNVERIFIED_ESTIMATE",
              googleMapsUrl: null,
              description: "Calm morning cove",
              recommendationReason: null,
              notes: null,
              isCompleted: false,
              sequence: 1,
            },
            {
              id: "act2",
              itineraryDayId: "d1",
              placeName: "Cabo de Rama",
              category: "ATTRACTION",
              address: "South Goa",
              latitude: null,
              longitude: null,
              placeId: null,
              photoUrl: null,
              startTime: "16:30",
              endTime: "18:30",
              duration: 120,
              distanceFromPrevKm: 18.5,
              transportMode: "Scooty",
              travelDuration: 40,
              estimatedCost: 0,
              priceLevel: null,
              openingHours: null,
              hoursVerified: false,
              sourceStatus: "UNVERIFIED_ESTIMATE",
              googleMapsUrl: null,
              description: "Cliff sunset",
              recommendationReason: null,
              notes: null,
              isCompleted: false,
              sequence: 2,
            },
          ],
        },
      ],
      accommodations: [],
      expenses: [
        {
          id: "e1",
          tripId: "t1",
          category: "ACCOMMODATION",
          description: "Beach huts",
          estimatedAmount: 6000,
          actualAmount: 6000,
          paidBy: "Riya",
          splitBetween: ["Adarsh", "Riya", "Kabir"],
          currency: "INR",
          dayNumber: 1,
          date: null,
        },
      ],
      packingItems: [],
      chats: [],
      shares: [],
    });

    expect(stats.totalKm).toBe(18.5);
    expect(stats.perPersonCost).toBe(6000);
    expect(stats.mostScenicDay?.dayNumber).toBe(1);
    expect(stats.mvpSpender?.name).toBe("Riya");
    expect(stats.mvpSpender?.paid).toBe(6000);
    expect(stats.routePoints.length).toBe(2);
  });
});

describe("Day route optimizer & delayed-arrival schedule cascade", () => {
  it("reorders zig-zagging stops into nearest-neighbor path and saves distance", () => {
    const result = optimizeDaySequence([
      {
        id: "arrival",
        placeName: "Madgaon Bus Stand Arrival",
        category: "TRANSIT",
        startTime: "08:00",
        endTime: "08:30",
        duration: 30,
        latitude: 15.27,
        longitude: 73.96,
        travelDuration: 0,
        distanceFromPrevKm: 0,
        transportMode: "Bus",
      },
      {
        id: "far-north",
        placeName: "Chapora Fort (North Goa)",
        category: "ATTRACTION",
        startTime: "09:00",
        endTime: "10:30",
        duration: 90,
        latitude: 15.605,
        longitude: 73.736,
        travelDuration: 60,
        distanceFromPrevKm: 44,
        transportMode: "Cab",
      },
      {
        id: "near-south",
        placeName: "Colva Beach (South Goa)",
        category: "ATTRACTION",
        startTime: "11:30",
        endTime: "13:00",
        duration: 90,
        latitude: 15.279,
        longitude: 73.913,
        travelDuration: 55,
        distanceFromPrevKm: 41,
        transportMode: "Cab",
      },
    ]);

    expect(result.reordered).toBe(true);
    expect(result.savedKm).toBeGreaterThan(20);
    expect(result.patches[0].id).toBe("arrival");
    expect(result.patches[1].id).toBe("near-south");
    expect(result.patches[2].id).toBe("far-north");
  });

  it("shifts arrival from 08:00 to 11:00 and cascades all subsequent stops cleanly", () => {
    const shifted = cascadeShiftSchedule(
      [
        {
          id: "bus",
          placeName: "Arrival at Mapusa Bus Stand",
          category: "TRANSIT",
          startTime: "08:00",
          endTime: "08:45",
          duration: 45,
          latitude: null,
          longitude: null,
          travelDuration: 0,
          distanceFromPrevKm: 0,
          transportMode: "Bus",
        },
        {
          id: "hotel",
          placeName: "Hotel Check-in",
          category: "HOTEL",
          startTime: "09:05",
          endTime: "10:05",
          duration: 60,
          latitude: null,
          longitude: null,
          travelDuration: 20,
          distanceFromPrevKm: 5,
          transportMode: "Auto",
        },
        {
          id: "beach",
          placeName: "Palolem Beach Walk",
          category: "ATTRACTION",
          startTime: "10:25",
          endTime: "12:25",
          duration: 120,
          latitude: null,
          longitude: null,
          travelDuration: 20,
          distanceFromPrevKm: 4,
          transportMode: "Scooty",
        },
      ],
      "bus",
      "11:00"
    );

    expect(shifted[0].startTime).toBe("11:00");
    expect(shifted[0].endTime).toBe("11:45");
    expect(shifted[1].startTime).toBe("12:05");
    expect(shifted[1].endTime).toBe("13:05");
    expect(shifted[2].startTime).toBe("13:25");
    expect(shifted[2].endTime).toBe("15:25");
  });
});
