import type { BudgetBreakdown } from "@/types/trip";
import type { AIBudgetTierPlan } from "@/lib/validation/itinerary.schema";

export interface CalculatedBudgetSummary {
  breakdown: BudgetBreakdown;
  totalEstimatedCost: number;
  costPerPerson: number;
  dailyAverage: number;
}

export function calculateTierBudgetFromPlan(params: {
  plan: AIBudgetTierPlan;
  totalDays: number;
  travelers: number;
}): CalculatedBudgetSummary {
  const { plan, totalDays, travelers } = params;
  const nights = Math.max(1, totalDays - 1);
  const safeTravelers = Math.max(1, travelers);

  let food = 0;
  let transportation = 0;
  let activities = 0;

  for (const day of plan.days) {
    for (const act of day.activities) {
      const cost = Math.max(0, Number(act.estimatedCost) || 0);
      if (act.category === "RESTAURANT") {
        food += cost;
      } else if (act.category === "TRANSIT") {
        transportation += cost;
      } else if (act.category !== "HOTEL") {
        activities += cost;
      }
    }
  }

  // Primary accommodation estimate uses first recommended stay * nights
  const primaryStay = plan.accommodations[0];
  const accommodation = primaryStay
    ? Math.round((Number(primaryStay.pricePerNightEstimate) || 0) * nights * 100) / 100
    : 0;

  const flights = Math.round((Number(plan.flightsEstimate) || 0) * 100) / 100;
  const shopping = Math.round((Number(plan.shoppingEstimate) || 0) * 100) / 100;
  const miscellaneous = Math.round((Number(plan.miscEstimate) || 0) * 100) / 100;

  const breakdown: BudgetBreakdown = {
    flights,
    accommodation,
    transportation: Math.round(transportation * 100) / 100,
    food: Math.round(food * 100) / 100,
    activities: Math.round(activities * 100) / 100,
    shopping,
    miscellaneous,
  };

  const totalEstimatedCost =
    Math.round(
      (breakdown.flights +
        breakdown.accommodation +
        breakdown.transportation +
        breakdown.food +
        breakdown.activities +
        breakdown.shopping +
        breakdown.miscellaneous) *
        100
    ) / 100;

  return {
    breakdown,
    totalEstimatedCost,
    costPerPerson: Math.round((totalEstimatedCost / safeTravelers) * 100) / 100,
    dailyAverage: Math.round((totalEstimatedCost / Math.max(1, totalDays)) * 100) / 100,
  };
}

export function recalculateBreakdownFromActivities(params: {
  days: Array<{
    activities: Array<{
      category: string;
      estimatedCost: number;
    }>;
  }>;
  existingBreakdown: BudgetBreakdown;
  travelers: number;
  totalDays: number;
}): CalculatedBudgetSummary {
  let food = 0;
  let transportation = 0;
  let activities = 0;

  for (const day of params.days) {
    for (const act of day.activities) {
      const cost = Math.max(0, Number(act.estimatedCost) || 0);
      if (act.category === "RESTAURANT") food += cost;
      else if (act.category === "TRANSIT") transportation += cost;
      else if (act.category !== "HOTEL") activities += cost;
    }
  }

  const breakdown: BudgetBreakdown = {
    ...params.existingBreakdown,
    food: Math.round(food * 100) / 100,
    transportation: Math.round(transportation * 100) / 100,
    activities: Math.round(activities * 100) / 100,
  };

  const totalEstimatedCost =
    Math.round(
      (breakdown.flights +
        breakdown.accommodation +
        breakdown.transportation +
        breakdown.food +
        breakdown.activities +
        breakdown.shopping +
        breakdown.miscellaneous) *
        100
    ) / 100;

  return {
    breakdown,
    totalEstimatedCost,
    costPerPerson: Math.round((totalEstimatedCost / Math.max(1, params.travelers)) * 100) / 100,
    dailyAverage: Math.round((totalEstimatedCost / Math.max(1, params.totalDays)) * 100) / 100,
  };
}
