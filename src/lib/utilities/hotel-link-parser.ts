export interface ParsedHotelLinkInfo {
  normalizedUrl: string;
  platform: string;
  extractedName: string | null;
  extractedLocality: string | null;
  extractedDescription: string | null;
  latitude: number | null;
  longitude: number | null;
}

function isSafePublicUrl(url: URL): boolean {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    return false;
  }
  return true;
}

function detectPlatform(hostname: string): string {
  const h = hostname.toLowerCase();
  if (h.includes("agoda.")) return "Agoda";
  if (h.includes("booking.")) return "Booking.com";
  if (h.includes("makemytrip.")) return "MakeMyTrip";
  if (h.includes("goibibo.")) return "Goibibo";
  if (h.includes("airbnb.")) return "Airbnb";
  if (h.includes("google.") || h.includes("goo.gl")) return "Google Maps";
  if (h.includes("tripadvisor.")) return "TripAdvisor";
  if (h.includes("yatra.")) return "Yatra";
  if (h.includes("oyo")) return "OYO";
  return hostname.replace(/^www\./, "");
}

function toTitleCaseSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/\.(html?|php|aspx)$/i, "")
    .replace(/[-_+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function extractCoordinatesFromUrlString(raw: string): {
  latitude: number | null;
  longitude: number | null;
} {
  // Google Maps patterns: @lat,lng or !3dlat!4dlng or q=lat,lng
  const atMatch = raw.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    return { latitude: Number(atMatch[1]), longitude: Number(atMatch[2]) };
  }
  const pbMatch = raw.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (pbMatch) {
    return { latitude: Number(pbMatch[1]), longitude: Number(pbMatch[2]) };
  }
  const qMatch = raw.match(/[?&](?:q|ll|destination)=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
  if (qMatch) {
    return { latitude: Number(qMatch[1]), longitude: Number(qMatch[2]) };
  }
  return { latitude: null, longitude: null };
}

function extractHintsFromUrlPath(parsed: URL): {
  nameHint: string | null;
  localityHint: string | null;
} {
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);

  // Google Maps /maps/place/Williams+Beach+Resort/@15.27,73.92
  if (host.includes("google.") && segments.includes("place")) {
    const idx = segments.indexOf("place");
    const rawPlace = segments[idx + 1];
    if (rawPlace && !rawPlace.startsWith("@")) {
      return { nameHint: toTitleCaseSlug(rawPlace), localityHint: null };
    }
  }

  // Agoda: /williams-beach-resort/hotel/goa-in.html
  if (host.includes("agoda.") && segments.length >= 1) {
    const first = segments[0];
    const last = segments[segments.length - 1];
    const citySlug = last?.replace(/-in\.html?$/i, "");
    return {
      nameHint: first && first !== "hotel" ? toTitleCaseSlug(first) : null,
      localityHint:
        citySlug && citySlug !== first ? `${toTitleCaseSlug(citySlug)}, India` : null,
    };
  }

  // Booking.com: /hotel/in/williams-beach-resort.en-gb.html
  if (host.includes("booking.") && segments[0] === "hotel") {
    const slug = segments[2]?.split(".")[0];
    return {
      nameHint: slug ? toTitleCaseSlug(slug) : null,
      localityHint: segments[1] === "in" ? "India" : null,
    };
  }

  // Generic hotel URL slug fallback: look for descriptive slug >= 5 chars
  const bestSlug = segments.find(
    (s) =>
      s.length >= 6 &&
      s.includes("-") &&
      !["hotels", "hotel", "rooms", "property", "india"].includes(s.toLowerCase())
  );
  return {
    nameHint: bestSlug ? toTitleCaseSlug(bestSlug) : null,
    localityHint: null,
  };
}

function extractMetaContent(html: string, key: string): string | null {
  const propRegex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const revRegex = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
    "i"
  );
  const m = html.match(propRegex) ?? html.match(revRegex);
  return m?.[1]?.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").trim() ?? null;
}

function extractJsonLdHotel(html: string): {
  name?: string;
  address?: string;
  lat?: number;
  lng?: number;
} {
  const scripts = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of scripts) {
    try {
      const data = JSON.parse(match[1]) as Record<string, unknown>;
      const nodes = Array.isArray(data) ? data : [data];
      for (const node of nodes) {
        if (!node || typeof node !== "object") continue;
        const typeStr = String((node as Record<string, unknown>)["@type"] ?? "");
        if (!/Hotel|Lodging|Resort|Accommodation|LocalBusiness|Place/i.test(typeStr)) {
          continue;
        }
        const addr = (node as Record<string, unknown>).address as
          | Record<string, unknown>
          | string
          | undefined;
        let formattedAddr: string | undefined;
        if (typeof addr === "string") {
          formattedAddr = addr;
        } else if (addr && typeof addr === "object") {
          formattedAddr = [
            addr.streetAddress,
            addr.addressLocality,
            addr.addressRegion,
            addr.addressCountry,
          ]
            .filter((v) => typeof v === "string" && v.trim().length > 0)
            .join(", ");
        }
        const geo = (node as Record<string, unknown>).geo as
          | Record<string, unknown>
          | undefined;
        const lat = geo?.latitude !== undefined ? Number(geo.latitude) : undefined;
        const lng = geo?.longitude !== undefined ? Number(geo.longitude) : undefined;
        const name =
          typeof (node as Record<string, unknown>).name === "string"
            ? String((node as Record<string, unknown>).name)
            : undefined;
        return {
          name,
          address: formattedAddr,
          lat: Number.isFinite(lat) ? lat : undefined,
          lng: Number.isFinite(lng) ? lng : undefined,
        };
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return {};
}

export function parseHotelUrlStructure(rawUrl: string): ParsedHotelLinkInfo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (!isSafePublicUrl(parsed)) return null;

  const platform = detectPlatform(parsed.hostname);
  const pathHints = extractHintsFromUrlPath(parsed);
  const coords = extractCoordinatesFromUrlString(trimmed);

  return {
    normalizedUrl: parsed.toString(),
    platform,
    extractedName: pathHints.nameHint,
    extractedLocality: pathHints.localityHint,
    extractedDescription: null,
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}

export async function analyzeHotelBookingUrl(
  rawUrl: string
): Promise<ParsedHotelLinkInfo | null> {
  const structural = parseHotelUrlStructure(rawUrl);
  if (!structural) return null;

  const parsed = new URL(structural.normalizedUrl);
  const platform = structural.platform;
  let coords = {
    latitude: structural.latitude,
    longitude: structural.longitude,
  };

  let extractedName = structural.extractedName;
  let extractedLocality = structural.extractedLocality;
  let extractedDescription: string | null = null;
  let finalUrl = structural.normalizedUrl;

  // Best-effort lightweight public metadata & redirect resolution
  try {
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; VoyagerAI/1.0; +https://github.com/adarshraj26/Voyager-AI)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(4500),
    });

    if (res.url) {
      finalUrl = res.url;
      const expandedCoords = extractCoordinatesFromUrlString(res.url);
      if (expandedCoords.latitude !== null && expandedCoords.longitude !== null) {
        coords = expandedCoords;
      }
      if (!extractedName) {
        try {
          const finalHints = extractHintsFromUrlPath(new URL(res.url));
          extractedName = finalHints.nameHint;
          extractedLocality = extractedLocality ?? finalHints.localityHint;
        } catch {
          // ignore
        }
      }
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (res.ok && contentType.includes("text/html")) {
      const html = (await res.text()).slice(0, 120000);
      const isChallengePage =
        /cf-browser-verification|captcha|verify you are human|access denied/i.test(
          html.slice(0, 4000)
        );

      if (!isChallengePage) {
        const ld = extractJsonLdHotel(html);
        if (ld.name) extractedName = ld.name;
        if (ld.address) extractedLocality = ld.address;
        if (ld.lat !== undefined && ld.lng !== undefined) {
          coords = { latitude: ld.lat, longitude: ld.lng };
        }

        const ogTitle = extractMetaContent(html, "og:title");
        const metaDesc =
          extractMetaContent(html, "og:description") ??
          extractMetaContent(html, "description");
        if (!extractedName && ogTitle) {
          extractedName = ogTitle.split(/\s*[|\-–:]\s*/)[0]?.trim() || ogTitle;
        }
        if (metaDesc) {
          extractedDescription = metaDesc.slice(0, 280);
        }
      }
    }
  } catch {
    // Gracefully rely on structural URL parsing if remote site times out or rejects automated requests
  }

  return {
    normalizedUrl: finalUrl,
    platform,
    extractedName,
    extractedLocality,
    extractedDescription,
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}
