export interface ClassicIndiaHub {
  id: string;
  name: string;
  code: string;
  region: string;
  tagline: string;
  stampColor: string;
  keywords: string[];
}

export const INDIA_CLASSIC_HUBS: ClassicIndiaHub[] = [
  {
    id: "goa",
    name: "Goa",
    code: "GOI",
    region: "West Coast",
    tagline: "Coastal Beaches & Shacks",
    stampColor: "#006A60",
    keywords: ["goa", "panaji", "palolem", "baga", "calangute"],
  },
  {
    id: "jaipur",
    name: "Jaipur",
    code: "JAI",
    region: "Rajasthan",
    tagline: "Pink City Forts & Bazaars",
    stampColor: "#A23468",
    keywords: ["jaipur", "amber fort", "pink city"],
  },
  {
    id: "udaipur",
    name: "Udaipur",
    code: "UDR",
    region: "Rajasthan",
    tagline: "Lakes & Royal Palaces",
    stampColor: "#4946C4",
    keywords: ["udaipur", "pichola"],
  },
  {
    id: "kerala",
    name: "Munnar & Alleppey",
    code: "COK",
    region: "Kerala",
    tagline: "Tea Hills & Backwaters",
    stampColor: "#276B2A",
    keywords: ["munnar", "alleppey", "kochi", "kerala", "wayanad", "thekkady"],
  },
  {
    id: "manali",
    name: "Manali & Solang",
    code: "KUU",
    region: "Himachal",
    tagline: "Alpine Valleys & Passes",
    stampColor: "#0061A4",
    keywords: ["manali", "solang", "kasol", "shimla", "dharamshala"],
  },
  {
    id: "ladakh",
    name: "Leh & Ladakh",
    code: "IXL",
    region: "Himalayas",
    tagline: "High Passes & Pangong",
    stampColor: "#3B6280",
    keywords: ["leh", "ladakh", "pangong", "nubra", "spiti"],
  },
  {
    id: "rishikesh",
    name: "Rishikesh",
    code: "DED",
    region: "Uttarakhand",
    tagline: "Ganga Aarti & Rafting",
    stampColor: "#006A6A",
    keywords: ["rishikesh", "haridwar", "mussoorie", "nainital"],
  },
  {
    id: "varanasi",
    name: "Varanasi",
    code: "VNS",
    region: "Uttar Pradesh",
    tagline: "Ancient Ghats & Silk",
    stampColor: "#B33F22",
    keywords: ["varanasi", "banaras", "kashi", "agra"],
  },
  {
    id: "coorg",
    name: "Coorg & Mysuru",
    code: "MYQ",
    region: "Karnataka",
    tagline: "Coffee Estates & Palaces",
    stampColor: "#7A5528",
    keywords: ["coorg", "madikeri", "mysuru", "mysore", "hampi"],
  },
  {
    id: "andaman",
    name: "Andaman Islands",
    code: "IXZ",
    region: "Bay of Bengal",
    tagline: "Coral Reefs & Lagoons",
    stampColor: "#0061A4",
    keywords: ["andaman", "havelock", "port blair", "lakshadweep"],
  },
  {
    id: "sikkim",
    name: "Gangtok & Sikkim",
    code: "PYG",
    region: "Northeast",
    tagline: "Monasteries & Mist Peaks",
    stampColor: "#654B8D",
    keywords: ["sikkim", "gangtok", "darjeeling", "meghalaya", "shillong"],
  },
  {
    id: "mumbai",
    name: "Mumbai",
    code: "BOM",
    region: "Maharashtra",
    tagline: "Marine Drive & Heritage",
    stampColor: "#8E5D00",
    keywords: ["mumbai", "lonavala", "pune", "konkan"],
  },
];

export interface PassportStamp {
  id: string;
  code: string;
  label: string;
  subtitle: string;
  dateLabel: string;
  status: "COMPLETED" | "UPCOMING" | "MILESTONE";
  color: string;
  rotationDeg: number;
}

export interface PassportHubStatus {
  id: string;
  name: string;
  code: string;
  region: string;
  tagline: string;
  stampColor: string;
  state: "VISITED" | "UPCOMING" | "UNVISITED";
  manuallyMarked: boolean;
}

export interface PassportStats {
  passportNumber: string;
  mrzLine: string;
  memberSince: string;
  rankTitle: string;
  rankTier: number;
  personaTitle: string;
  tripsCompleted: number;
  tripsUpcoming: number;
  totalTripsPlanned: number;
  totalDaysExplored: number;
  totalDistanceKm: number;
  citiesCount: number;
  activitiesChecked: number;
  stamps: PassportStamp[];
  hubProgress: PassportHubStatus[];
  hubsVisitedCount: number;
  tripsSummary: Array<{
    id: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    isCompleted: boolean;
  }>;
}

export interface PassportTripSource {
  id: string;
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  totalDays: number;
  selectedBudgetTier: string;
  days: Array<{
    budgetType: string;
    totalDistanceKm: number;
    activities: Array<{ isCompleted: boolean }>;
  }>;
}

export function computePassportStats(input: {
  userId: string;
  name: string | null;
  email: string;
  createdAt: Date;
  defaultPreferences: {
    interests?: string[];
    pace?: string;
    transportPreference?: string;
    foodPreference?: string;
    visitedHubs?: string[];
    completedTripIds?: string[];
  } | null;
  trips: PassportTripSource[];
}): PassportStats {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const visitedHubSet = new Set(input.defaultPreferences?.visitedHubs ?? []);
  const manualCompletedIds = new Set(input.defaultPreferences?.completedTripIds ?? []);

  let tripsCompleted = 0;
  let tripsUpcoming = 0;
  let totalDaysExplored = 0;
  let totalDistanceKm = 0;
  let activitiesChecked = 0;

  const destinationNames = new Set<string>();
  const stamps: PassportStamp[] = [];
  const tripsSummary: PassportStats["tripsSummary"] = [];

  input.trips.forEach((trip, idx) => {
    const endIso = trip.endDate.toISOString().slice(0, 10);
    const isCompleted = endIso < todayIso || manualCompletedIds.has(trip.id);

    if (isCompleted) {
      tripsCompleted += 1;
    } else {
      tripsUpcoming += 1;
    }

    totalDaysExplored += trip.totalDays;
    const activeDays = trip.days.filter((d) => d.budgetType === trip.selectedBudgetTier);
    for (const day of activeDays) {
      totalDistanceKm += day.totalDistanceKm || 0;
      for (const act of day.activities) {
        if (act.isCompleted) activitiesChecked += 1;
      }
    }

    const shortCity = trip.destination.split(",")[0].trim();
    destinationNames.add(shortCity.toLowerCase());

    const matchedHub = INDIA_CLASSIC_HUBS.find((h) =>
      h.keywords.some((kw) => trip.destination.toLowerCase().includes(kw))
    );

    const code = matchedHub?.code ?? shortCity.slice(0, 3).toUpperCase();
    const color = matchedHub?.stampColor ?? "#006A60";

    stamps.push({
      id: `trip-${trip.id}`,
      code,
      label: shortCity.toUpperCase(),
      subtitle: isCompleted ? "STAMPED · COMPLETED" : "UPCOMING VISA",
      dateLabel: trip.startDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: isCompleted ? "COMPLETED" : "UPCOMING",
      color,
      rotationDeg: idx % 2 === 0 ? -7 : 6,
    });

    tripsSummary.push({
      id: trip.id,
      title: trip.title,
      destination: trip.destination,
      startDate: trip.startDate.toISOString().slice(0, 10),
      endDate: endIso,
      totalDays: trip.totalDays,
      isCompleted,
    });
  });

  // Hub status + manual hub stamps
  const hubProgress: PassportHubStatus[] = INDIA_CLASSIC_HUBS.map((hub) => {
    const manuallyMarked = visitedHubSet.has(hub.id);
    const matchingTrips = tripsSummary.filter((t) =>
      hub.keywords.some((kw) => t.destination.toLowerCase().includes(kw))
    );
    const hasCompletedTrip = matchingTrips.some((t) => t.isCompleted);
    const hasUpcomingTrip = matchingTrips.some((t) => !t.isCompleted);

    const state: PassportHubStatus["state"] =
      manuallyMarked || hasCompletedTrip
        ? "VISITED"
        : hasUpcomingTrip
          ? "UPCOMING"
          : "UNVISITED";

    if (manuallyMarked && !hasCompletedTrip) {
      stamps.push({
        id: `hub-${hub.id}`,
        code: hub.code,
        label: hub.name.toUpperCase(),
        subtitle: "VERIFIED INDIA VISIT",
        dateLabel: "PASSPORT LOG",
        status: "COMPLETED",
        color: hub.stampColor,
        rotationDeg: (hub.name.length % 2 === 0 ? 1 : -1) * 8,
      });
    }

    return {
      id: hub.id,
      name: hub.name,
      code: hub.code,
      region: hub.region,
      tagline: hub.tagline,
      stampColor: hub.stampColor,
      state,
      manuallyMarked,
    };
  });

  const hubsVisitedCount = hubProgress.filter((h) => h.state === "VISITED").length;
  const effectiveCompleted = Math.max(tripsCompleted, hubsVisitedCount);
  const roundedKm = Math.round(totalDistanceKm);

  // Achievement milestone stamps
  if (input.trips.length >= 1) {
    stamps.push({
      id: "ms-first",
      code: "VOY-1",
      label: "FIRST ROUTE",
      subtitle: "VOYAGER LAUNCHED",
      dateLabel: input.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      status: "MILESTONE",
      color: "#4946C4",
      rotationDeg: -4,
    });
  }
  if (effectiveCompleted >= 3) {
    stamps.push({
      id: "ms-nomad",
      code: "3X+",
      label: "INDIA NOMAD",
      subtitle: "3+ HUBS STAMPED",
      dateLabel: "TIER UNLOCKED",
      status: "MILESTONE",
      color: "#A23468",
      rotationDeg: 7,
    });
  }
  if (roundedKm >= 50) {
    stamps.push({
      id: "ms-distance",
      code: `${roundedKm}KM`,
      label: "ROAD WARRIOR",
      subtitle: "MAPPED IN INDIA",
      dateLabel: "ROUTE ENGINE",
      status: "MILESTONE",
      color: "#0061A4",
      rotationDeg: -6,
    });
  }

  let rankTitle = "First-Time Voyager";
  let rankTier = 1;
  if (effectiveCompleted >= 6) {
    rankTitle = "Grand Voyager Elite";
    rankTier = 4;
  } else if (effectiveCompleted >= 3) {
    rankTitle = "India Explorer";
    rankTier = 3;
  } else if (effectiveCompleted >= 1 || input.trips.length >= 2) {
    rankTitle = "Weekend Nomad";
    rankTier = 2;
  }

  const pace = input.defaultPreferences?.pace ?? "Balanced";
  const topInterest = input.defaultPreferences?.interests?.[0] ?? "Culture";
  const transport = input.defaultPreferences?.transportPreference ?? "Public transport";
  const personaTitle = `${pace} ${topInterest} · ${transport.replace("Rental ", "")}`;

  const cleanCode = input.userId.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase() || "8419IN";
  const passportNumber = `VOY-IN-${input.createdAt.getFullYear()}-${cleanCode}`;

  const mrzRaw = (input.name || input.email.split("@")[0] || "VOYAGER")
    .toUpperCase()
    .replace(/[^A-Z]/g, "<")
    .slice(0, 22);
  const mrzLine = `P<IND<<${mrzRaw.padEnd(26, "<")}VOY${cleanCode}`;

  return {
    passportNumber,
    mrzLine,
    memberSince: input.createdAt.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    }),
    rankTitle,
    rankTier,
    personaTitle,
    tripsCompleted: effectiveCompleted,
    tripsUpcoming,
    totalTripsPlanned: input.trips.length,
    totalDaysExplored,
    totalDistanceKm: roundedKm,
    citiesCount: Math.max(destinationNames.size, hubsVisitedCount),
    activitiesChecked,
    stamps,
    hubProgress,
    hubsVisitedCount,
    tripsSummary,
  };
}
