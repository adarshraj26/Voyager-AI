import { getAIProvider } from "./gemini.provider";
import {
  aiGeneratedTripSchema,
  type AIActivity,
  type AIBudgetTierPlan,
  type AIGeneratedTrip,
} from "@/lib/validation/itinerary.schema";
import {
  calculateTripDays,
  type BudgetTierType,
  type CreateTripInput,
} from "@/lib/validation/trip.schema";
import {
  geocodeDestination,
  searchDestinationPlaces,
  type DestinationPlacesResult,
  type PlaceCandidate,
} from "@/lib/google-maps/places.service";
import {
  computeRouteLeg,
  mapTransportTextToRouteMode,
} from "@/lib/google-maps/routes.service";
import { fetchWeatherForecast } from "@/lib/weather/open-meteo.service";
import {
  calculateTierBudgetFromPlan,
  type CalculatedBudgetSummary,
} from "@/services/budget.service";
import {
  computeDayMetrics,
  normalizeAndValidateSchedule,
} from "@/services/itinerary.service";
import type { WeatherForecastResult } from "@/types/trip";

export class MissingConfigurationError extends Error {
  readonly code = "MISSING_CONFIGURATION";
  constructor(message: string) {
    super(message);
    this.name = "MissingConfigurationError";
  }
}

export interface GenerationProgressEvent {
  step: number;
  totalSteps: number;
  label: string;
  detail?: string;
}

export interface GroundedActivity extends AIActivity {
  photoUrl?: string | null;
  googleMapsUrl?: string | null;
  priceLevel?: string | null;
}

export interface GroundedDay {
  dayNumber: number;
  date: string;
  title: string;
  description: string;
  weatherNote?: string;
  totalDistanceKm: number;
  totalTravelMinutes: number;
  estimatedDayCost: number;
  activities: GroundedActivity[];
}

export interface GeneratedTripBundle {
  input: CreateTripInput;
  totalDays: number;
  travelers: number;
  coordinates: { latitude: number; longitude: number; country?: string } | null;
  weather: WeatherForecastResult;
  places: DestinationPlacesResult;
  rawAI: AIGeneratedTrip;
  tiers: Record<
    BudgetTierType,
    {
      plan: AIBudgetTierPlan;
      days: GroundedDay[];
      budget: CalculatedBudgetSummary;
    }
  >;
}

function findMatchingCandidate(
  placeName: string,
  candidates: PlaceCandidate[]
): PlaceCandidate | undefined {
  const target = placeName.toLowerCase().trim();
  if (!target) return undefined;

  const exact = candidates.find((c) => c.name.toLowerCase().trim() === target);
  if (exact) return exact;

  return candidates.find((c) => {
    const cname = c.name.toLowerCase();
    return cname.includes(target) || target.includes(cname);
  });
}

function buildDateList(startDateStr: string, totalDays: number): string[] {
  const start = new Date(startDateStr);
  const dates: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

async function groundAndRouteTierPlan(params: {
  plan: AIBudgetTierPlan;
  allCandidates: PlaceCandidate[];
  dateList: string[];
  weather: WeatherForecastResult;
  computeRoutes: boolean;
  totalDays: number;
  travelers: number;
}): Promise<{
  plan: AIBudgetTierPlan;
  days: GroundedDay[];
  budget: CalculatedBudgetSummary;
}> {
  const { plan, allCandidates, dateList, weather, computeRoutes, totalDays, travelers } =
    params;

  // Ground accommodations against verified hotel candidates
  const groundedAccommodations = plan.accommodations.map((stay) => {
    const match = findMatchingCandidate(stay.name, allCandidates);
    if (!match) {
      return {
        ...stay,
        latitude: null,
        longitude: null,
        placeId: null,
      };
    }
    return {
      ...stay,
      address: match.formattedAddress || stay.address,
      latitude: match.latitude,
      longitude: match.longitude,
      placeId: match.placeId,
      rating: match.rating ?? stay.rating ?? null,
      bookingUrl: match.googleMapsUrl ?? stay.bookingUrl ?? null,
    };
  });

  const groundedDays: GroundedDay[] = [];

  for (let i = 0; i < dateList.length; i++) {
    const expectedDate = dateList[i];
    const sourceDay = plan.days[i] ?? plan.days[plan.days.length - 1];
    const normalizedActs = normalizeAndValidateSchedule(sourceDay.activities);

    const weatherDay = weather.daily.find((w) => w.date === expectedDate);
    const weatherNote =
      sourceDay.weatherNote ||
      (weatherDay
        ? `${weatherDay.conditionLabel} (${weatherDay.tempMinC}°C–${weatherDay.tempMaxC}°C)${
            weatherDay.isRainyRisk ? " — Rain risk: indoor backup recommended" : ""
          }`
        : undefined);

    const groundedActs: GroundedActivity[] = [];

    for (let aIdx = 0; aIdx < normalizedActs.length; aIdx++) {
      const act = normalizedActs[aIdx];
      const match = findMatchingCandidate(act.name, allCandidates);

      const grounded: GroundedActivity = match
        ? {
            ...act,
            address: match.formattedAddress || act.address,
            latitude: match.latitude,
            longitude: match.longitude,
            placeId: match.placeId,
            openingHours: match.openingHours ?? "Hours unverified",
            hoursVerified: match.hoursVerified,
            sourceStatus: "VERIFIED_PLACE",
            photoUrl: match.photoUrl ?? null,
            googleMapsUrl:
              match.googleMapsUrl ??
              `https://www.google.com/maps/search/?api=1&query=${match.latitude},${match.longitude}`,
            priceLevel: match.priceLevel ?? null,
          }
        : {
            ...act,
            address: act.address || "Address unverified",
            latitude: null,
            longitude: null,
            placeId: null,
            openingHours: "Hours unverified",
            hoursVerified: false,
            sourceStatus: "UNVERIFIED_ESTIMATE",
            photoUrl: null,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              act.name
            )}`,
            priceLevel: null,
          };

      // Use Google Routes API for real distances & durations between consecutive verified stops
      const prev = aIdx > 0 ? groundedActs[aIdx - 1] : undefined;
      const prevLat = prev?.latitude;
      const prevLng = prev?.longitude;
      const curLat = grounded.latitude;
      const curLng = grounded.longitude;

      if (
        computeRoutes &&
        typeof prevLat === "number" &&
        typeof prevLng === "number" &&
        typeof curLat === "number" &&
        typeof curLng === "number"
      ) {
        const leg = await computeRouteLeg({
          origin: { latitude: prevLat, longitude: prevLng },
          destination: { latitude: curLat, longitude: curLng },
          travelMode: mapTransportTextToRouteMode(grounded.transportMode),
        });
        if (leg.available && leg.distanceKm !== null && leg.durationMinutes !== null) {
          grounded.distanceFromPrevKm = leg.distanceKm;
          grounded.travelDurationMinutes = leg.durationMinutes;
        }
      }

      groundedActs.push(grounded);
    }

    const metrics = computeDayMetrics(
      groundedActs.map((g) => ({
        estimatedCost: g.estimatedCost,
        distanceFromPrevKm: g.distanceFromPrevKm,
        travelDuration: g.travelDurationMinutes,
      }))
    );

    groundedDays.push({
      dayNumber: i + 1,
      date: expectedDate,
      title: sourceDay.title,
      description: sourceDay.description,
      weatherNote,
      totalDistanceKm: metrics.totalDistanceKm,
      totalTravelMinutes: metrics.totalTravelMinutes,
      estimatedDayCost: metrics.estimatedDayCost,
      activities: groundedActs,
    });
  }

  const updatedPlan: AIBudgetTierPlan = {
    ...plan,
    accommodations: groundedAccommodations,
    days: groundedDays.map((d) => ({
      dayNumber: d.dayNumber,
      date: d.date,
      title: d.title,
      description: d.description,
      weatherNote: d.weatherNote,
      activities: d.activities,
    })),
  };

  const budget = calculateTierBudgetFromPlan({
    plan: updatedPlan,
    totalDays,
    travelers,
  });

  return {
    plan: updatedPlan,
    days: groundedDays,
    budget,
  };
}

export async function generateCompleteTripItinerary(
  input: CreateTripInput,
  onProgress?: (event: GenerationProgressEvent) => void
): Promise<GeneratedTripBundle> {
  const aiProvider = getAIProvider();
  if (!aiProvider.isConfigured()) {
    throw new MissingConfigurationError(
      "GEMINI_API_KEY is not configured in .env. Add a valid Google Gemini API key to generate AI itineraries."
    );
  }

  const totalSteps = 7;

  // STEP 1: Understanding travel preferences
  onProgress?.({
    step: 1,
    totalSteps,
    label: "Understanding your travel preferences.",
    detail: `Preparing ${input.destination} for ${input.adults + input.children + input.infants} traveler(s)`,
  });

  const totalDays = calculateTripDays(input.startDate, input.endDate);
  const travelers = input.adults + input.children + input.infants;
  const dateList = buildDateList(input.startDate, totalDays);

  // STEP 2: Discovering popular attractions & geocoding
  onProgress?.({
    step: 2,
    totalSteps,
    label: "Discovering popular attractions.",
    detail: `Geocoding ${input.destination}`,
  });

  const geo =
    input.latitude !== undefined && input.longitude !== undefined
      ? {
          latitude: input.latitude,
          longitude: input.longitude,
          formattedAddress: input.destination,
          country: input.country,
          source: "google-geocoding" as const,
        }
      : await geocodeDestination(input.destination);

  // STEP 3: Checking locations and opening hours
  onProgress?.({
    step: 3,
    totalSteps,
    label: "Checking locations and opening hours.",
    detail: "Querying Places API and Open-Meteo weather",
  });

  const [places, weather] = await Promise.all([
    searchDestinationPlaces({
      destination: input.destination,
      latitude: geo?.latitude,
      longitude: geo?.longitude,
      interests: input.preferences.interests,
      foodPreference: input.preferences.foodPreference,
    }),
    geo
      ? fetchWeatherForecast({
          latitude: geo.latitude,
          longitude: geo.longitude,
          startDate: input.startDate,
          endDate: input.endDate,
        })
      : Promise.resolve<WeatherForecastResult>({
          available: false,
          source: "unavailable",
          message: "Destination coordinates unavailable for weather lookup.",
          daily: [],
        }),
  ]);

  // STEP 4: Calculating travel routes baseline & context
  onProgress?.({
    step: 4,
    totalSteps,
    label: "Calculating travel routes.",
    detail: "Clustering neighborhood stops and checking transit context",
  });

  const allCandidates: PlaceCandidate[] = [
    ...places.attractions,
    ...places.restaurants,
    ...places.hotels,
  ];

  // STEP 5: Building your daily itinerary via Gemini
  onProgress?.({
    step: 5,
    totalSteps,
    label: "Building your daily itinerary.",
    detail: `Structuring ${totalDays} day(s) across 3 budget tiers with Gemini`,
  });

  const systemPrompt = `You are Voyager AI, an expert travel architect.
CRITICAL TRUTHFULNESS & GROUNDING RULES:
1. Return ONLY valid JSON matching the exact schema requested.
2. NEVER invent street addresses, GPS coordinates, opening hours, flight prices, or live hotel availability.
3. If verified places are provided in VERIFIED_PLACES_CONTEXT below, prioritize using their exact names, addresses, and opening hours, and schedule attractions ONLY within those hours.
4. For any activity or stay not in VERIFIED_PLACES_CONTEXT, set hoursVerified=false, openingHours="Hours unverified", sourceStatus="UNVERIFIED_ESTIMATE", and set latitude=null, longitude=null.
5. Cluster nearby attractions in the same area on the same day to avoid zig-zagging across the city.
6. Include realistic arrival/check-in on Day 1, meal breaks (Breakfast/Lunch/Dinner as category="RESTAURANT"), realistic visit durations, and travel buffers.
7. Generate THREE complete budget plans: LOW, MEDIUM, and HIGH. Every plan MUST cover all ${totalDays} days (${dateList.join(", ")}).
8. Costs in every activity and accommodation must be realistic estimates in ${input.currency} for ${travelers} traveler(s).
9. For destinations in India, tailor transport suggestions realistically (e.g. Metro, Auto-rickshaw, Cab/Uber/Ola, Walk, State Bus, or IRCTC Train) and use accurate local Indian emergency numbers (112 National Emergency, 100 Police, 108 Ambulance, 101 Fire) in emergencyInfo.`;

  const verifiedContextSummary = places.available
    ? {
        attractions: places.attractions.map((p) => ({
          name: p.name,
          address: p.formattedAddress,
          openingHours: p.openingHours ?? "Hours unverified",
          rating: p.rating,
        })),
        restaurants: places.restaurants.map((p) => ({
          name: p.name,
          address: p.formattedAddress,
          openingHours: p.openingHours ?? "Hours unverified",
          priceLevel: p.priceLevel,
        })),
        hotels: places.hotels.map((p) => ({
          name: p.name,
          address: p.formattedAddress,
          rating: p.rating,
          priceLevel: p.priceLevel,
        })),
      }
    : "Google Places API key unavailable. Clearly mark all places with sourceStatus='UNVERIFIED_ESTIMATE' and hoursVerified=false, and use real well-known public landmarks without fabricating street numbers or coordinates.";

  const originLine = input.preferences.originCity
    ? `Travelling From (Source): ${input.preferences.originCity} -> Destination: ${input.destination} via ${input.preferences.arrivalTransportMode || "Train / Flight"}`
    : `Destination: ${input.destination} (Arrival mode: ${input.preferences.arrivalTransportMode || "Flexible"})`;
  const zoneBreakdown = input.preferences.zoneNightsBreakdown ?? [];
  const zoneRule =
    zoneBreakdown.length > 0
      ? `- MANDATORY NIGHTS & ZONE BREAKDOWN: Allocate stays and daily activities in this exact order: ${zoneBreakdown
          .map((z, idx) => `Stop ${idx + 1}: "${z.zone}" (${z.nights} night(s))`)
          .join(" -> ")}. Suggest at least ONE dedicated Accommodation option in EACH allocated zone inside "accommodations".`
      : input.preferences.startingZone
        ? `- MANDATORY AREA SEQUENCE: Start Day 1 in "${input.preferences.startingZone}" (stay & Day 1 exploration centered around ${input.preferences.startingZone}) before moving to other zones on later days.`
        : "";

  const userPrompt = `Plan a complete ${totalDays}-day trip:
${originLine}
Dates: ${dateList.join(", ")}
Travelers: ${input.adults} adults, ${input.children} children, ${input.infants} infants (tripType: ${input.tripType})
Currency: ${input.currency}
User Selected Primary Tier: ${input.selectedBudgetTier}${input.customBudget ? ` (Target total budget: ${input.customBudget} ${input.currency})` : ""}
Preferences:
- Interests: ${input.preferences.interests.join(", ")}
- Pace: ${input.preferences.pace}
- Local Transport at Destination: ${input.preferences.transportPreference}
- Intercity Travel Mode (Source -> Destination): ${input.preferences.arrivalTransportMode || "Train (IRCTC)"}
${zoneRule}
- Dietary Preference: ${input.preferences.foodPreference}
- Accommodation Preference: ${input.preferences.accommodationPreference || "None specified"}
- Accessibility: ${input.preferences.accessibilityRequirements || "None"}
- Places to Avoid: ${input.preferences.placesToAvoid || "None"}
- Special Requests: ${input.preferences.specialRequests || "None"}

INTERCITY ARRIVAL & BUDGET RULE:
- Tailor Day 1 arrival logistics, check-in, and "flightsEstimate" (which represents round-trip intercity travel cost from ${input.preferences.originCity || "origin"} to ${input.destination}) specifically to "${input.preferences.arrivalTransportMode || "Train / Flight"}" (e.g., railway station arrival for Train, bus stand for Volvo/Sleeper Bus, highway route/fuel/tolls for Road Trip, or airport arrival for Plane).

WEATHER_CONTEXT:
${JSON.stringify(weather.daily)}

VERIFIED_PLACES_CONTEXT:
${JSON.stringify(verifiedContextSummary)}

Return JSON with this exact top-level shape:
{
  "tripOverview": {
    "title": string,
    "summary": string,
    "bestLocalTips": string[],
    "rainyDayAlternatives": string[],
    "emergencyInfo": { "police": string, "ambulance": string, "fire": string, "generalNotes": string },
    "visaAdvisoryUrl": "https://www.iatatravelcentre.com/",
    "visaNote": string
  },
  "budgetPlans": {
    "LOW": TierPlan,
    "MEDIUM": TierPlan,
    "HIGH": TierPlan
  },
  "packingList": [{ "itemName": string, "category": string, "quantity": number, "reason": string }]
}

Where TierPlan = {
  "overview": {
    "summary": string,
    "highlights": string[],
    "accommodationStyle": string,
    "transportationStyle": string,
    "diningStyle": string,
    "activitiesStyle": string
  },
  "flightsEstimate": number,
  "shoppingEstimate": number,
  "miscEstimate": number,
  "accommodations": [{
    "name": string,
    "address": string,
    "pricePerNightEstimate": number,
    "category": "BUDGET" | "MID_RANGE" | "PREMIUM",
    "distanceToCenterKm": number | null,
    "rating": number | null,
    "description": string
  }],
  "days": [{
    "dayNumber": number,
    "date": "YYYY-MM-DD",
    "title": string,
    "description": string,
    "weatherNote": string,
    "activities": [{
      "name": string,
      "category": "ATTRACTION" | "RESTAURANT" | "HOTEL" | "TRANSIT" | "MARKET" | "ACTIVITY",
      "address": string,
      "startTime": "HH:MM",
      "endTime": "HH:MM",
      "durationMinutes": number,
      "distanceFromPrevKm": number,
      "travelDurationMinutes": number,
      "transportMode": string,
      "estimatedCost": number,
      "openingHours": string,
      "hoursVerified": boolean,
      "sourceStatus": "VERIFIED_PLACE" | "UNVERIFIED_ESTIMATE",
      "description": string,
      "recommendationReason": string
    }]
  }]
}`;

  const rawAI = await aiProvider.generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: aiGeneratedTripSchema,
    maxRetries: 2,
    temperature: 0.25,
  });

  // STEP 6: Comparing budget options & grounding routes
  onProgress?.({
    step: 6,
    totalSteps,
    label: "Comparing budget options.",
    detail: "Grounding places, calculating route legs, and computing tier totals",
  });

  const [lowTier, mediumTier, highTier] = await Promise.all([
    groundAndRouteTierPlan({
      plan: rawAI.budgetPlans.LOW,
      allCandidates,
      dateList,
      weather,
      computeRoutes: input.selectedBudgetTier === "LOW",
      totalDays,
      travelers,
    }),
    groundAndRouteTierPlan({
      plan: rawAI.budgetPlans.MEDIUM,
      allCandidates,
      dateList,
      weather,
      computeRoutes: input.selectedBudgetTier === "MEDIUM",
      totalDays,
      travelers,
    }),
    groundAndRouteTierPlan({
      plan: rawAI.budgetPlans.HIGH,
      allCandidates,
      dateList,
      weather,
      computeRoutes: input.selectedBudgetTier === "HIGH",
      totalDays,
      travelers,
    }),
  ]);

  // STEP 7: Finalizing your trip
  onProgress?.({
    step: 7,
    totalSteps,
    label: "Finalizing your trip.",
    detail: "Saving itinerary, budgets, packing list, and checklists",
  });

  return {
    input,
    totalDays,
    travelers,
    coordinates: geo
      ? { latitude: geo.latitude, longitude: geo.longitude, country: geo.country }
      : null,
    weather,
    places,
    rawAI,
    tiers: {
      LOW: lowTier,
      MEDIUM: mediumTier,
      HIGH: highTier,
    },
  };
}
