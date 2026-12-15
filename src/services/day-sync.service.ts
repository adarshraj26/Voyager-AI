import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import { computeDayMetrics } from "@/services/itinerary.service";
import { recalculateBreakdownFromActivities } from "@/services/budget.service";
import type { BudgetBreakdown } from "@/types/trip";

/**
 * Recomputes day metrics (cost, distance, travel minutes) and syncs the parent TripBudget breakdown.
 */
export async function resyncDayAndBudget(tripId: string, itineraryDayId: string): Promise<void> {
  const day = await prisma.itineraryDay.findUnique({
    where: { id: itineraryDayId },
    include: { activities: { orderBy: { sequence: "asc" } } },
  });
  if (!day) return;

  const metrics = computeDayMetrics(day.activities);
  await prisma.itineraryDay.update({
    where: { id: itineraryDayId },
    data: {
      estimatedDayCost: metrics.estimatedDayCost,
      totalDistanceKm: metrics.totalDistanceKm,
      totalTravelMinutes: metrics.totalTravelMinutes,
    },
  });

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      budgets: true,
      days: {
        where: { budgetType: day.budgetType },
        include: { activities: true },
      },
    },
  });

  if (!trip) return;
  const budgetRow = trip.budgets.find((b) => b.budgetType === day.budgetType);
  if (!budgetRow) return;

  const recalculated = recalculateBreakdownFromActivities({
    days: trip.days,
    existingBreakdown: budgetRow.breakdown as unknown as BudgetBreakdown,
    travelers: trip.travelers,
    totalDays: trip.totalDays,
  });

  await prisma.tripBudget.update({
    where: { id: budgetRow.id },
    data: {
      breakdown: recalculated.breakdown as unknown as Prisma.InputJsonValue,
      totalEstimatedCost: recalculated.totalEstimatedCost,
    },
  });
}
