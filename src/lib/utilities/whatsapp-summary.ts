import { formatCurrency } from "./currency";
import type { SerializedTrip } from "@/types/trip";

export function formatTripForWhatsApp(trip: SerializedTrip): string {
  const activeBudget = trip.budgets.find(
    (b) => b.budgetType === trip.selectedBudgetTier
  );
  const activeDays = trip.days
    .filter((d) => d.budgetType === trip.selectedBudgetTier)
    .sort((a, b) => a.dayNumber - b.dayNumber);
  const activeStays = trip.accommodations.filter(
    (a) => a.budgetType === trip.selectedBudgetTier
  );

  const totalCost = activeBudget?.totalEstimatedCost ?? 0;
  const perPerson = totalCost / Math.max(1, trip.travelers);

  const lines: string[] = [];
  lines.push(`*${trip.title}* ✈️`);
  lines.push(`📍 *Destination:* ${trip.destination}`);
  if (trip.preferences?.originCity) {
    lines.push(
      `🚆 *Route:* ${trip.preferences.originCity} → ${trip.destination} (${
        trip.preferences.arrivalTransportMode || "Flexible"
      })`
    );
  }
  lines.push(
    `📅 *Dates:* ${trip.startDate.slice(0, 10)} to ${trip.endDate.slice(
      0,
      10
    )} (${trip.totalDays} days)`
  );
  lines.push(
    `👥 *Group:* ${trip.travelers} Travellers (${trip.tripType}) · *Plan:* ${trip.selectedBudgetTier}`
  );
  lines.push(
    `💰 *Est. Budget:* ${formatCurrency(totalCost, trip.currency)} total (~${formatCurrency(
      perPerson,
      trip.currency
    )}/person)`
  );

  if (activeStays.length > 0) {
    lines.push("");
    lines.push("🏨 *Suggested Stays (Est.):*");
    for (const stay of activeStays.slice(0, 3)) {
      lines.push(
        `• ${stay.name} (~${formatCurrency(stay.priceEstimate, trip.currency)}/night)`
      );
    }
  }

  lines.push("");
  lines.push("🗓️ *Day-by-Day Plan:*");
  for (const day of activeDays) {
    lines.push("");
    lines.push(
      `*Day ${day.dayNumber} (${day.date.slice(5, 10)}): ${day.title}*`
    );
    for (const act of day.activities) {
      const costText =
        act.estimatedCost > 0
          ? ` (${formatCurrency(act.estimatedCost, trip.currency)})`
          : "";
      lines.push(`• ${act.startTime} — ${act.placeName}${costText}`);
    }
  }

  const packed = trip.packingItems.filter((p) => p.isPacked).length;
  if (trip.packingItems.length > 0) {
    lines.push("");
    lines.push(
      `🎒 *Packing Progress:* ${packed}/${trip.packingItems.length} items packed`
    );
  }

  lines.push("");
  lines.push("_Planned with Voyager AI_");

  return lines.join("\n");
}
