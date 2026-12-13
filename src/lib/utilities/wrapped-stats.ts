import {
  calculateGroupSettlements,
  getDefaultParticipants,
} from "@/services/split.service";
import type { SerializedTrip } from "@/types/trip";

export interface TripWrappedStats {
  tripTitle: string;
  destination: string;
  dateRange: string;
  totalDays: number;
  travelers: number;
  budgetTier: string;
  currency: string;
  totalKm: number;
  totalStops: number;
  totalPlannedCost: number;
  perPersonCost: number;
  totalTrackedSpend: number;
  mostScenicDay: {
    dayNumber: number;
    title: string;
    stopCount: number;
  } | null;
  mvpSpender: {
    name: string;
    paid: number;
  } | null;
  topHighlights: string[];
  routePoints: Array<{ x: number; y: number; label: string }>;
}

export function computeTripWrappedStats(trip: SerializedTrip): TripWrappedStats {
  const activeDays = trip.days
    .filter((d) => d.budgetType === trip.selectedBudgetTier)
    .sort((a, b) => a.dayNumber - b.dayNumber);

  const activeBudget = trip.budgets.find(
    (b) => b.budgetType === trip.selectedBudgetTier
  );

  const allActivities = activeDays.flatMap((d) => d.activities);
  const nonHotelStops = allActivities.filter(
    (a) => a.category !== "HOTEL" && a.category !== "TRANSIT"
  );

  const totalKm =
    Math.round(
      activeDays.reduce((sum, d) => sum + (d.totalDistanceKm || 0), 0) * 10
    ) / 10;

  const totalPlannedCost = activeBudget?.totalEstimatedCost ?? 0;
  const perPersonCost = Math.round(
    totalPlannedCost / Math.max(1, trip.travelers || 1)
  );

  let mostScenicDay: TripWrappedStats["mostScenicDay"] = null;
  for (const d of activeDays) {
    const scenicCount = d.activities.filter(
      (a) =>
        a.category === "ATTRACTION" ||
        a.category === "ACTIVITY" ||
        a.category === "MARKET"
    ).length;
    if (!mostScenicDay || scenicCount > mostScenicDay.stopCount) {
      mostScenicDay = {
        dayNumber: d.dayNumber,
        title: d.title,
        stopCount: scenicCount,
      };
    }
  }

  const participants = getDefaultParticipants(trip.participants, trip.travelers);
  const split = calculateGroupSettlements(trip.expenses, participants);
  const sortedSpenders = [...split.balances]
    .filter((b) => b.paid > 0)
    .sort((a, b) => b.paid - a.paid);
  const mvpSpender = sortedSpenders[0]
    ? { name: sortedSpenders[0].name, paid: sortedSpenders[0].paid }
    : null;

  const topHighlights = nonHotelStops.slice(0, 5).map((a) => a.placeName);

  // Project coordinates or organic scenic trail points to [10..90] x [10..90]
  const geoStops = nonHotelStops.filter(
    (a) => typeof a.latitude === "number" && typeof a.longitude === "number"
  );
  let routePoints: Array<{ x: number; y: number; label: string }> = [];

  if (geoStops.length >= 2) {
    const lats = geoStops.map((s) => s.latitude as number);
    const lngs = geoStops.map((s) => s.longitude as number);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(0.01, maxLat - minLat);
    const lngSpan = Math.max(0.01, maxLng - minLng);

    routePoints = geoStops.slice(0, 8).map((s) => ({
      x: 12 + (((s.longitude as number) - minLng) / lngSpan) * 76,
      y: 85 - (((s.latitude as number) - minLat) / latSpan) * 70,
      label: s.placeName,
    }));
  } else {
    const sample = nonHotelStops.slice(0, 6);
    routePoints = sample.map((s, idx) => {
      const t = sample.length <= 1 ? 0.5 : idx / (sample.length - 1);
      return {
        x: 14 + t * 72,
        y: 50 + Math.sin(idx * 1.35) * 24,
        label: s.placeName,
      };
    });
  }

  return {
    tripTitle: trip.title,
    destination: trip.destination,
    dateRange: `${trip.startDate.slice(0, 10)} → ${trip.endDate.slice(0, 10)}`,
    totalDays: trip.totalDays,
    travelers: trip.travelers,
    budgetTier: trip.selectedBudgetTier,
    currency: trip.currency,
    totalKm,
    totalStops: nonHotelStops.length,
    totalPlannedCost,
    perPersonCost,
    totalTrackedSpend: split.totalTrackedSpend,
    mostScenicDay,
    mvpSpender,
    topHighlights,
    routePoints,
  };
}
