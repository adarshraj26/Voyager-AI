export interface OptimizableStop {
  id: string;
  placeName: string;
  category: string;
  startTime: string;
  endTime: string;
  duration: number;
  latitude: number | null;
  longitude: number | null;
  travelDuration: number;
  distanceFromPrevKm: number;
  transportMode: string;
}

export interface OptimizedStopPatch {
  id: string;
  sequence: number;
  startTime: string;
  endTime: string;
  travelDuration: number;
  distanceFromPrevKm: number;
}

export interface RouteOptimizationResult {
  patches: OptimizedStopPatch[];
  beforeDistanceKm: number;
  afterDistanceKm: number;
  savedKm: number;
  savedMinutes: number;
  reordered: boolean;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function parseTimeToMinutes(hhmm: string): number {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return 9 * 60;
  return Math.min(23 * 60 + 55, Math.max(0, Number(m[1]) * 60 + Number(m[2])));
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 55, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function totalPathDistanceKm(stops: OptimizableStop[]): number {
  let sum = 0;
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const curr = stops[i];
    if (
      prev.latitude !== null &&
      prev.longitude !== null &&
      curr.latitude !== null &&
      curr.longitude !== null
    ) {
      sum += haversineKm(prev.latitude, prev.longitude, curr.latitude, curr.longitude);
    } else {
      sum += curr.distanceFromPrevKm || 0;
    }
  }
  return Math.round(sum * 10) / 10;
}

function estimateHopMinutes(km: number, transportMode: string): number {
  if (km <= 0.4) return 5;
  const lower = transportMode.toLowerCase();
  if (lower.includes("walk")) return Math.min(45, Math.max(5, Math.round(km * 13)));
  return Math.min(180, Math.max(8, Math.round((km / 24) * 60 + 5)));
}

/**
 * Nearest-neighbor route optimization keeping start/end Hotel/Transit anchors fixed
 * and chronologically shifting consecutive times after reordering.
 */
export function optimizeDaySequence(stops: OptimizableStop[]): RouteOptimizationResult {
  if (stops.length <= 2) {
    const km = totalPathDistanceKm(stops);
    return {
      patches: stops.map((s, idx) => ({
        id: s.id,
        sequence: idx + 1,
        startTime: s.startTime,
        endTime: s.endTime,
        travelDuration: s.travelDuration,
        distanceFromPrevKm: s.distanceFromPrevKm,
      })),
      beforeDistanceKm: km,
      afterDistanceKm: km,
      savedKm: 0,
      savedMinutes: 0,
      reordered: false,
    };
  }

  const beforeDistanceKm = totalPathDistanceKm(stops);
  const firstFixed =
    stops[0].category === "TRANSIT" ||
    stops[0].category === "HOTEL" ||
    /arrival|check[- ]?in|pickup|airport|station|bus/i.test(stops[0].placeName);
  const lastFixed =
    stops.length > 3 &&
    (stops[stops.length - 1].category === "HOTEL" ||
      /return to hotel|check[- ]?out|departure/i.test(stops[stops.length - 1].placeName));

  const startAnchor = firstFixed ? stops[0] : null;
  const endAnchor = lastFixed ? stops[stops.length - 1] : null;
  const pool = stops.slice(firstFixed ? 1 : 0, lastFixed ? stops.length - 1 : stops.length);

  const remaining = [...pool];
  const ordered: OptimizableStop[] = [];
  if (startAnchor) ordered.push(startAnchor);

  while (remaining.length > 0) {
    const prev = ordered[ordered.length - 1];
    if (
      !prev ||
      prev.latitude === null ||
      prev.longitude === null ||
      remaining.every((r) => r.latitude === null || r.longitude === null)
    ) {
      ordered.push(remaining.shift()!);
      continue;
    }

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      if (cand.latitude === null || cand.longitude === null) continue;
      const d = haversineKm(prev.latitude, prev.longitude, cand.latitude, cand.longitude);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  if (endAnchor) ordered.push(endAnchor);

  const afterDistanceKm = totalPathDistanceKm(ordered);
  const finalOrder = afterDistanceKm <= beforeDistanceKm ? ordered : stops;
  const finalKm = Math.min(afterDistanceKm, beforeDistanceKm);
  const savedKm = Math.max(0, Math.round((beforeDistanceKm - finalKm) * 10) / 10);
  const reordered = finalOrder.some((s, i) => s.id !== stops[i].id);

  // Recalculate contiguous times cleanly from the day's first startTime
  let cursorMinutes = parseTimeToMinutes(stops[0].startTime);
  const patches: OptimizedStopPatch[] = finalOrder.map((stop, idx) => {
    let hopKm = 0;
    let hopMin = 0;
    if (idx > 0) {
      const prev = finalOrder[idx - 1];
      if (
        prev.latitude !== null &&
        prev.longitude !== null &&
        stop.latitude !== null &&
        stop.longitude !== null
      ) {
        hopKm = haversineKm(prev.latitude, prev.longitude, stop.latitude, stop.longitude);
        hopMin = estimateHopMinutes(hopKm, stop.transportMode);
      } else {
        hopKm = stop.distanceFromPrevKm;
        hopMin = stop.travelDuration;
      }
      cursorMinutes += hopMin;
    }

    const durationMin = Math.max(20, stop.duration || 60);
    const startMin = Math.min(cursorMinutes, 22 * 60 + 30);
    const endMin = Math.min(startMin + durationMin, 23 * 60 + 30);
    cursorMinutes = endMin;

    return {
      id: stop.id,
      sequence: idx + 1,
      startTime: minutesToHHMM(startMin),
      endTime: minutesToHHMM(endMin),
      travelDuration: hopMin,
      distanceFromPrevKm: hopKm,
    };
  });

  const beforeMinutes = stops.reduce((s, a) => s + (a.travelDuration || 0), 0);
  const afterMinutes = patches.reduce((s, p) => s + (p.travelDuration || 0), 0);

  return {
    patches,
    beforeDistanceKm,
    afterDistanceKm: finalKm,
    savedKm,
    savedMinutes: Math.max(0, beforeMinutes - afterMinutes),
    reordered,
  };
}

/**
 * Deterministic fallback schedule cascade when shifting an arrival or anchor activity time.
 */
export function cascadeShiftSchedule(
  stops: OptimizableStop[],
  anchorActivityId: string,
  newStartTime: string,
  newEndTime?: string
): Array<{ id: string; startTime: string; endTime: string; duration: number }> {
  const anchorIdx = Math.max(
    0,
    stops.findIndex((s) => s.id === anchorActivityId)
  );
  const anchor = stops[anchorIdx];
  const newStartMin = parseTimeToMinutes(newStartTime);
  const anchorDuration = newEndTime
    ? Math.max(15, parseTimeToMinutes(newEndTime) - newStartMin)
    : Math.max(15, anchor.duration || parseTimeToMinutes(anchor.endTime) - parseTimeToMinutes(anchor.startTime));

  const results: Array<{ id: string; startTime: string; endTime: string; duration: number }> = [];

  for (let i = 0; i < anchorIdx; i++) {
    const s = stops[i];
    results.push({
      id: s.id,
      startTime: s.startTime,
      endTime: s.endTime,
      duration: s.duration,
    });
  }

  let cursor = Math.min(newStartMin + anchorDuration, 23 * 60 + 15);
  results.push({
    id: anchor.id,
    startTime: minutesToHHMM(newStartMin),
    endTime: minutesToHHMM(cursor),
    duration: anchorDuration,
  });

  for (let i = anchorIdx + 1; i < stops.length; i++) {
    const stop = stops[i];
    const travel = Math.max(5, stop.travelDuration || 15);
    const startMin = Math.min(cursor + travel, 22 * 60 + 45);
    // Compress slightly if running late into evening so day finishes cleanly
    const rawDuration = Math.max(25, stop.duration || 60);
    const available = Math.max(25, 23 * 60 + 15 - startMin);
    const effectiveDuration = Math.min(rawDuration, available);
    const endMin = Math.min(startMin + effectiveDuration, 23 * 60 + 30);
    cursor = endMin;

    results.push({
      id: stop.id,
      startTime: minutesToHHMM(startMin),
      endTime: minutesToHHMM(endMin),
      duration: Math.max(15, endMin - startMin),
    });
  }

  return results;
}
