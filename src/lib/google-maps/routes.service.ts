export type RouteTravelMode = "DRIVE" | "WALK" | "TRANSIT" | "BICYCLE" | "TWO_WHEELER";

export interface RouteLegResult {
  available: boolean;
  distanceKm: number | null;
  durationMinutes: number | null;
  encodedPolyline: string | null;
  travelMode: RouteTravelMode;
  source: "google-routes" | "unavailable";
  message?: string;
}

export function mapTransportTextToRouteMode(transportText: string): RouteTravelMode {
  const lower = transportText.toLowerCase();
  if (lower.includes("walk")) return "WALK";
  if (lower.includes("scooty") || lower.includes("scooter") || lower.includes("motorbike") || lower.includes("rental bike")) {
    return "TWO_WHEELER";
  }
  if (lower.includes("bicycle") || lower.includes("cycle")) return "BICYCLE";
  if (
    lower.includes("public") ||
    lower.includes("metro") ||
    lower.includes("subway") ||
    lower.includes("train") ||
    lower.includes("bus") ||
    lower.includes("tram")
  ) {
    return "TRANSIT";
  }
  return "DRIVE";
}

function parseDurationSeconds(durationStr: string | undefined): number | null {
  if (!durationStr) return null;
  const match = durationStr.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return null;
  return Math.max(1, Math.round(Number(match[1]) / 60));
}

export async function computeRouteLeg(params: {
  origin: { latitude: number; longitude: number };
  destination: { latitude: number; longitude: number };
  travelMode: RouteTravelMode;
}): Promise<RouteLegResult> {
  const key = process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
  if (!key) {
    return {
      available: false,
      distanceKm: null,
      durationMinutes: null,
      encodedPolyline: null,
      travelMode: params.travelMode,
      source: "unavailable",
      message: "GOOGLE_MAPS_SERVER_API_KEY is not configured for Google Routes API.",
    };
  }

  try {
    const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: {
              latitude: params.origin.latitude,
              longitude: params.origin.longitude,
            },
          },
        },
        destination: {
          location: {
            latLng: {
              latitude: params.destination.latitude,
              longitude: params.destination.longitude,
            },
          },
        },
        travelMode: params.travelMode,
      }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return {
        available: false,
        distanceKm: null,
        durationMinutes: null,
        encodedPolyline: null,
        travelMode: params.travelMode,
        source: "unavailable",
        message: `Google Routes API returned ${res.status}`,
      };
    }

    const json = await res.json();
    const route = json.routes?.[0];
    if (!route) {
      return {
        available: false,
        distanceKm: null,
        durationMinutes: null,
        encodedPolyline: null,
        travelMode: params.travelMode,
        source: "unavailable",
        message: "No route returned for this mode between coordinates.",
      };
    }

    const distanceKm =
      typeof route.distanceMeters === "number"
        ? Number((route.distanceMeters / 1000).toFixed(2))
        : null;
    const durationMinutes = parseDurationSeconds(route.duration);

    return {
      available: distanceKm !== null && durationMinutes !== null,
      distanceKm,
      durationMinutes,
      encodedPolyline: route.polyline?.encodedPolyline ?? null,
      travelMode: params.travelMode,
      source: "google-routes",
    };
  } catch (err) {
    console.warn("[routes.service] Error computing route:", err);
    return {
      available: false,
      distanceKm: null,
      durationMinutes: null,
      encodedPolyline: null,
      travelMode: params.travelMode,
      source: "unavailable",
      message: "Routes request failed.",
    };
  }
}
