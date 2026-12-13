import type { AIActivity } from "@/lib/validation/itinerary.schema";

export function timeStringToMinutes(timeStr: string): number {
  const match = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesToTimeString(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function normalizeAndValidateSchedule(activities: AIActivity[]): AIActivity[] {
  const sorted = [...activities].sort(
    (a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime)
  );

  let previousEnd = -1;
  return sorted.map((act, index) => {
    let startMin = timeStringToMinutes(act.startTime);
    const travelBuffer = index === 0 ? 0 : Math.max(0, act.travelDurationMinutes);
    if (previousEnd >= 0 && startMin < previousEnd + travelBuffer) {
      startMin = previousEnd + travelBuffer;
    }
    const duration = Math.max(15, act.durationMinutes || 60);
    const endMin = Math.min(23 * 60 + 55, startMin + duration);
    previousEnd = endMin;

    return {
      ...act,
      startTime: minutesToTimeString(startMin),
      endTime: minutesToTimeString(endMin),
      durationMinutes: Math.max(15, endMin - startMin),
    };
  });
}

export function computeDayMetrics(
  activities: Array<{
    estimatedCost: number;
    distanceFromPrevKm: number;
    travelDuration: number;
  }>
): {
  estimatedDayCost: number;
  totalDistanceKm: number;
  totalTravelMinutes: number;
} {
  let estimatedDayCost = 0;
  let totalDistanceKm = 0;
  let totalTravelMinutes = 0;

  for (const act of activities) {
    estimatedDayCost += Number(act.estimatedCost) || 0;
    totalDistanceKm += Number(act.distanceFromPrevKm) || 0;
    totalTravelMinutes += Number(act.travelDuration) || 0;
  }

  return {
    estimatedDayCost: Math.round(estimatedDayCost * 100) / 100,
    totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
    totalTravelMinutes: Math.round(totalTravelMinutes),
  };
}
