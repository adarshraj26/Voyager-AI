import { jsPDF } from "jspdf";
import { formatCurrency } from "./currency";
import type { SerializedTrip } from "@/types/trip";

export function exportTripToPdf(trip: SerializedTrip): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 48;

  const ensureSpace = (needed = 40) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(trip.title, margin, y);
  y += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Destination: ${trip.destination} | Dates: ${trip.startDate.slice(
      0,
      10
    )} to ${trip.endDate.slice(0, 10)} (${trip.totalDays} days) | Travellers: ${
      trip.travelers
    } | Plan: ${trip.selectedBudgetTier}`,
    margin,
    y,
    { maxWidth: pageWidth - margin * 2 }
  );
  y += 28;

  const activeBudget = trip.budgets.find(
    (b) => b.budgetType === trip.selectedBudgetTier
  );
  if (activeBudget) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(
      `Estimated Total (${trip.selectedBudgetTier}): ${formatCurrency(
        activeBudget.totalEstimatedCost,
        trip.currency
      )}`,
      margin,
      y
    );
    y += 20;
  }

  const activeDays = trip.days.filter(
    (d) => d.budgetType === trip.selectedBudgetTier
  );

  for (const day of activeDays) {
    ensureSpace(64);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(
      `Day ${day.dayNumber}: ${day.title} (${day.date.slice(0, 10)})`,
      margin,
      y
    );
    y += 18;

    for (const act of day.activities) {
      ensureSpace(44);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(
        `${act.startTime}-${act.endTime}  ${act.placeName} (${formatCurrency(
          act.estimatedCost,
          trip.currency
        )})`,
        margin + 8,
        y
      );
      y += 14;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const lines = doc.splitTextToSize(
        `${act.description}${act.address ? ` | ${act.address}` : ""}`,
        pageWidth - margin * 2 - 16
      );
      doc.text(lines, margin + 12, y);
      y += lines.length * 11 + 6;
    }
    y += 8;
  }

  const safeSlug = trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`voyager-${safeSlug}-${trip.selectedBudgetTier.toLowerCase()}.pdf`);
}
