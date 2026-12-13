import { formatCurrency } from "@/lib/utilities/currency";
import type { SerializedTrip } from "@/types/trip";

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDateTime(isoDate: string, timeHHMM: string): string {
  const datePart = isoDate.slice(0, 10).replace(/-/g, "");
  const cleanTime = /^\d{2}:\d{2}$/.test(timeHHMM) ? timeHHMM : "09:00";
  const [hh, mm] = cleanTime.split(":");
  return `${datePart}T${hh}${mm}00`;
}

export function buildTripIcsContent(trip: SerializedTrip): string {
  const activeDays = trip.days
    .filter((d) => d.budgetType === trip.selectedBudgetTier)
    .sort((a, b) => a.dayNumber - b.dayNumber);

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Voyager AI//India Trip Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${trip.title} (${trip.destination})`)}`,
  ];

  const stamp = "20261201T000000Z";

  for (const day of activeDays) {
    for (const act of day.activities) {
      const dtStart = toIcsDateTime(day.date, act.startTime);
      let dtEnd = toIcsDateTime(day.date, act.endTime);
      if (dtEnd <= dtStart) {
        dtEnd = toIcsDateTime(day.date, "23:30");
      }

      const descParts = [
        act.description,
        `Day ${day.dayNumber}: ${day.title}`,
        `Est. Cost: ${formatCurrency(act.estimatedCost, trip.currency)}`,
        `Transit: ${act.transportMode}`,
        act.googleMapsUrl ? `Maps: ${act.googleMapsUrl}` : "",
        act.notes ? `Note: ${act.notes}` : "",
      ].filter(Boolean);

      lines.push(
        "BEGIN:VEVENT",
        `UID:${act.id}@voyagerai.in`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`Day ${day.dayNumber}: ${act.placeName}`)}`,
        `LOCATION:${escapeIcsText(act.address || trip.destination)}`,
        `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
        ...(act.googleMapsUrl ? [`URL:${act.googleMapsUrl}`] : []),
        "END:VEVENT"
      );
    }
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadTripIcs(trip: SerializedTrip): void {
  const content = buildTripIcsContent(trip);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = trip.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  a.href = url;
  a.download = `${slug || "voyager-trip"}-itinerary.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
