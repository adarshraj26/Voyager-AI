import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";

export interface PlaceCandidate {
  placeId: string;
  name: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  rating?: number;
  priceLevel?: string;
  openingHours?: string;
  hoursVerified: boolean;
  photoUrl?: string;
  googleMapsUrl?: string;
  types?: string[];
  source: "google-places" | "open-meteo-geocoding" | "curated";
}

export interface DestinationPlacesResult {
  available: boolean;
  source: "google-places" | "unavailable";
  message?: string;
  attractions: PlaceCandidate[];
  restaurants: PlaceCandidate[];
  hotels: PlaceCandidate[];
  hospitals: PlaceCandidate[];
  policeStations: PlaceCandidate[];
  pharmacies: PlaceCandidate[];
}

function getServerMapsKey(): string | null {
  return process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim() || null;
}

function matchCuratedIndianDestinations(trimmed: string): PlaceCandidate[] {
  const q = trimmed.toLowerCase();
  return CURATED_DESTINATIONS.filter(
    (d) =>
      d.name.toLowerCase().includes(q) ||
      d.region.toLowerCase().includes(q) ||
      d.country.toLowerCase().includes(q)
  ).map((d) => ({
    placeId: d.slug,
    name: `${d.name}, ${d.country}`,
    formattedAddress:
      d.name.toLowerCase() === d.region.toLowerCase()
        ? `${d.name}, ${d.country}`
        : `${d.name}, ${d.region}, ${d.country}`,
    latitude: d.latitude,
    longitude: d.longitude,
    hoursVerified: false,
    photoUrl: d.imageUrl,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}`,
    source: "curated" as const,
  }));
}

export async function autocompleteDestination(query: string): Promise<{
  suggestions: PlaceCandidate[];
  source: "google-places" | "open-meteo-geocoding";
}> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { suggestions: [], source: "open-meteo-geocoding" };
  }

  const curatedMatches = matchCuratedIndianDestinations(trimmed);
  const key = getServerMapsKey();
  if (key) {
    try {
      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.location,places.types,places.photos,places.googleMapsUri",
        },
        body: JSON.stringify({
          textQuery: trimmed.toLowerCase().includes("india")
            ? trimmed
            : `${trimmed}, India`,
          regionCode: "IN",
          maxResultCount: 6,
        }),
        signal: AbortSignal.timeout(7000),
      });

      if (res.ok) {
        const json = await res.json();
        const places = (json.places ?? []) as Array<Record<string, unknown>>;
        if (places.length > 0) {
          const suggestions: PlaceCandidate[] = places.map((p) => {
            const loc = p.location as { latitude?: number; longitude?: number } | undefined;
            const display = p.displayName as { text?: string } | undefined;
            const photos = p.photos as Array<{ name?: string }> | undefined;
            const photoName = photos?.[0]?.name;
            return {
              placeId: String(p.id ?? ""),
              name: display?.text ?? trimmed,
              formattedAddress: String(p.formattedAddress ?? ""),
              latitude: Number(loc?.latitude ?? 0),
              longitude: Number(loc?.longitude ?? 0),
              hoursVerified: false,
              googleMapsUrl: typeof p.googleMapsUri === "string" ? p.googleMapsUri : undefined,
              photoUrl: photoName
                ? `/api/places/photo?name=${encodeURIComponent(photoName)}`
                : undefined,
              types: Array.isArray(p.types) ? (p.types as string[]) : [],
              source: "google-places",
            };
          });
          return { suggestions, source: "google-places" };
        }
      }
    } catch (err) {
      console.warn("[places/autocomplete] Google Places fallback:", err);
    }
  }

  // Fallback to keyless Open-Meteo Geocoding API scoped to India (countryCode=IN)
  const cleanSearchName = trimmed.replace(/,\s*india$/i, "").trim();
  const mapOpenMeteoResults = (
    results: Array<{
      id: number;
      name: string;
      country?: string;
      admin1?: string;
      latitude: number;
      longitude: number;
    }>
  ): PlaceCandidate[] =>
    results.map((r) => ({
      placeId: `om-${r.id}`,
      name: r.country ? `${r.name}, ${r.country}` : r.name,
      formattedAddress: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
      hoursVerified: false,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`,
      source: "open-meteo-geocoding",
    }));

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        cleanSearchName
      )}&count=8&countryCode=IN&language=en&format=json`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (geoRes.ok) {
      const data = await geoRes.json();
      const results = (data.results ?? []) as Array<{
        id: number;
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
      }>;
      const indiaSuggestions = mapOpenMeteoResults(results);
      const combined = [...curatedMatches];
      for (const item of indiaSuggestions) {
        if (
          !combined.some(
            (c) => c.name.toLowerCase() === item.name.toLowerCase()
          )
        ) {
          combined.push(item);
        }
      }
      if (combined.length > 0) {
        return {
          source: "open-meteo-geocoding",
          suggestions: combined.slice(0, 8),
        };
      }
    }
  } catch (err) {
    console.warn("[places/autocomplete] Open-Meteo geocoding error:", err);
  }

  return { suggestions: curatedMatches, source: "open-meteo-geocoding" };
}

export async function geocodeDestination(query: string): Promise<{
  latitude: number;
  longitude: number;
  formattedAddress: string;
  country?: string;
  source: "google-geocoding" | "open-meteo-geocoding" | "unavailable";
} | null> {
  const key = getServerMapsKey();
  if (key) {
    try {
      const addressQuery = query.toLowerCase().includes("india")
        ? query
        : `${query}, India`;
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        addressQuery
      )}&region=in&key=${encodeURIComponent(key)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const json = await res.json();
        const first = json.results?.[0];
        if (first?.geometry?.location) {
          const countryComp = (
            first.address_components as Array<{ types: string[]; long_name: string }> | undefined
          )?.find((c) => c.types.includes("country"));
          return {
            latitude: first.geometry.location.lat,
            longitude: first.geometry.location.lng,
            formattedAddress: first.formatted_address,
            country: countryComp?.long_name,
            source: "google-geocoding",
          };
        }
      }
    } catch (err) {
      console.warn("[geocodeDestination] Google Geocoding failed:", err);
    }
  }

  const auto = await autocompleteDestination(query);
  const first = auto.suggestions[0];
  if (first) {
    return {
      latitude: first.latitude,
      longitude: first.longitude,
      formattedAddress: first.formattedAddress,
      country: first.formattedAddress.split(",").pop()?.trim(),
      source: "open-meteo-geocoding",
    };
  }

  return null;
}

async function textSearchPlaces(
  textQuery: string,
  key: string,
  maxResultCount = 8,
  locationBias?: { latitude: number; longitude: number }
): Promise<PlaceCandidate[]> {
  try {
    const body: Record<string, unknown> = {
      textQuery,
      maxResultCount,
    };
    if (locationBias) {
      body.locationBias = {
        circle: {
          center: {
            latitude: locationBias.latitude,
            longitude: locationBias.longitude,
          },
          radius: 25000,
        },
      };
    }

    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.priceLevel,places.regularOpeningHours.weekdayDescriptions,places.googleMapsUri,places.photos,places.types",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const json = await res.json();
    const places = (json.places ?? []) as Array<Record<string, unknown>>;

    return places.map((p) => {
      const display = p.displayName as { text?: string } | undefined;
      const loc = p.location as { latitude?: number; longitude?: number } | undefined;
      const opening = p.regularOpeningHours as { weekdayDescriptions?: string[] } | undefined;
      const photos = p.photos as Array<{ name?: string }> | undefined;
      const hoursList = opening?.weekdayDescriptions;
      const photoName = photos?.[0]?.name;

      return {
        placeId: String(p.id ?? ""),
        name: display?.text ?? "Unknown place",
        formattedAddress: String(p.formattedAddress ?? ""),
        latitude: Number(loc?.latitude ?? 0),
        longitude: Number(loc?.longitude ?? 0),
        rating: typeof p.rating === "number" ? p.rating : undefined,
        priceLevel: typeof p.priceLevel === "string" ? p.priceLevel : undefined,
        openingHours:
          hoursList && hoursList.length > 0 ? hoursList.slice(0, 3).join(" | ") : undefined,
        hoursVerified: Boolean(hoursList && hoursList.length > 0),
        googleMapsUrl: typeof p.googleMapsUri === "string" ? p.googleMapsUri : undefined,
        photoUrl: photoName
          ? `/api/places/photo?name=${encodeURIComponent(photoName)}`
          : undefined,
        types: Array.isArray(p.types) ? (p.types as string[]) : [],
        source: "google-places",
      };
    });
  } catch (err) {
    console.warn(`[textSearchPlaces] Failed for "${textQuery}":`, err);
    return [];
  }
}

export async function searchDestinationPlaces(params: {
  destination: string;
  latitude?: number;
  longitude?: number;
  interests?: string[];
  foodPreference?: string;
}): Promise<DestinationPlacesResult> {
  const key = getServerMapsKey();
  if (!key) {
    return {
      available: false,
      source: "unavailable",
      message:
        "GOOGLE_MAPS_SERVER_API_KEY is not configured. Places and operating hours cannot be live-verified.",
      attractions: [],
      restaurants: [],
      hotels: [],
      hospitals: [],
      policeStations: [],
      pharmacies: [],
    };
  }

  const bias =
    params.latitude !== undefined && params.longitude !== undefined
      ? { latitude: params.latitude, longitude: params.longitude }
      : undefined;

  const interestHint = params.interests?.slice(0, 3).join(" ") || "top attractions landmarks";
  const foodHint =
    params.foodPreference &&
    params.foodPreference !== "No preference" &&
    !params.foodPreference.startsWith("Mixed")
      ? `${params.foodPreference} restaurants`
      : "popular local restaurants";

  const [attractions, restaurants, hotels, hospitals, policeStations, pharmacies] =
    await Promise.all([
      textSearchPlaces(`${interestHint} in ${params.destination}`, key, 14, bias),
      textSearchPlaces(`${foodHint} in ${params.destination}`, key, 10, bias),
      textSearchPlaces(`hotels and accommodations in ${params.destination}`, key, 9, bias),
      textSearchPlaces(`hospital emergency in ${params.destination}`, key, 3, bias),
      textSearchPlaces(`police station in ${params.destination}`, key, 3, bias),
      textSearchPlaces(`pharmacy in ${params.destination}`, key, 3, bias),
    ]);

  return {
    available: true,
    source: "google-places",
    attractions,
    restaurants,
    hotels,
    hospitals,
    policeStations,
    pharmacies,
  };
}
