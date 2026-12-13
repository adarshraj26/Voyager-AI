import type { SeasonalAdvisory } from "@/types/trip";

export function getIndiaSeasonalAdvisories(params: {
  destination: string;
  startDate: string;
  endDate: string;
}): SeasonalAdvisory[] {
  const dest = params.destination.toLowerCase();
  const start = new Date(params.startDate);
  const end = new Date(params.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }

  const months = new Set<number>();
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    months.add(cursor.getUTCMonth() + 1); // 1..12
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const advisories: SeasonalAdvisory[] = [];

  // 1. Goa & Konkan Monsoon / Peak Season
  if (dest.includes("goa") || dest.includes("gokarna") || dest.includes("konkan")) {
    if ([6, 7, 8, 9].some((m) => months.has(m))) {
      advisories.push({
        id: "goa-monsoon",
        severity: "warning",
        category: "MONSOON",
        title: "Monsoon Closures in Goa & Konkan (Jun–Sep)",
        description:
          "Beach shacks, scuba/water-sports operators, and sea swimming are mostly closed due to rough Arabian Sea swells. Dudhsagar Falls & spice plantations are lush, though trek access may be restricted by forest authorities.",
      });
    }
    const hitsDecJanPeak =
      (months.has(12) && end.getUTCDate() >= 20) ||
      (months.has(1) && start.getUTCDate() <= 5);
    if (hitsDecJanPeak || months.has(12)) {
      advisories.push({
        id: "goa-peak-dec",
        severity: "info",
        category: "PEAK_SEASON",
        title: "Peak Holiday Surge in Goa (Dec–Early Jan)",
        description:
          "Christmas & New Year weeks bring heavy North/South Goa traffic and 1.5x–2.5x surge on stays & scooty rentals. Book stays, intercity trains/flights, and popular sunset restaurants well ahead.",
      });
    }
  }

  // 2. Kerala Backwaters & Western Ghats Monsoon
  if (
    dest.includes("kerala") ||
    dest.includes("munnar") ||
    dest.includes("alleppey") ||
    dest.includes("wayanad") ||
    dest.includes("coorg")
  ) {
    if ([6, 7, 8].some((m) => months.has(m))) {
      advisories.push({
        id: "western-ghats-monsoon",
        severity: "warning",
        category: "MONSOON",
        title: "Southwest Monsoon Advisory (Jun–Aug)",
        description:
          "Expect heavy rain in Munnar, Wayanad, and Coorg with occasional landslide/fog delays on ghat roads. Carry waterproof gear and keep indoor tea-museum / heritage backups ready.",
      });
    }
  }

  // 3. Ladakh, Spiti, Manali / Rohtang Winter & Permit Advisories
  if (
    dest.includes("ladakh") ||
    dest.includes("leh") ||
    dest.includes("spiti") ||
    dest.includes("manali") ||
    dest.includes("rohtang") ||
    dest.includes("solang")
  ) {
    if ([11, 12, 1, 2, 3, 4].some((m) => months.has(m))) {
      advisories.push({
        id: "himalayan-winter-closure",
        severity: "warning",
        category: "WINTER_CLOSURE",
        title: "Winter High-Pass Closures & Sub-Zero Weather",
        description:
          "Manali–Leh highway, Rohtang Pass, and Spiti/Zoji La passes typically close due to heavy snow (Nov–Apr). Check Atal Tunnel status, pack thermal layers, and allow buffer days for weather.",
      });
    }
    if (dest.includes("ladakh") || dest.includes("leh") || dest.includes("nubra") || dest.includes("pangong")) {
      advisories.push({
        id: "ladakh-permit",
        severity: "info",
        category: "PERMIT",
        title: "Ladakh Inner Line / Environment Fee & Acclimatisation",
        description:
          "Indian nationals need the Ladakh Environment / Green Fee (and foreign nationals require a Protected Area Permit) for Nubra Valley, Pangong Tso, and Tso Moriri. Keep Day 1 light for high-altitude acclimatisation.",
      });
    }
  }

  // 4. Sikkim, Arunachal, Nagaland, Mizoram, Andaman ILP/RAP
  if (
    dest.includes("sikkim") ||
    dest.includes("gangtok") ||
    dest.includes("nathula") ||
    dest.includes("arunachal") ||
    dest.includes("tawang") ||
    dest.includes("nagaland") ||
    dest.includes("mizoram") ||
    dest.includes("andaman")
  ) {
    advisories.push({
      id: "northeast-andaman-permit",
      severity: "warning",
      category: "PERMIT",
      title: "Inner Line / Restricted Area Permit Check",
      description:
        "Regions like Arunachal Pradesh, Nagaland, Mizoram, North Sikkim/Nathula, and certain Andaman islands require an Inner Line Permit (ILP) or Protected Area Permit. Carry extra passport-size photos and original government ID.",
    });
  }

  // 5. Rajasthan Summer Heat
  if (
    dest.includes("jaipur") ||
    dest.includes("udaipur") ||
    dest.includes("jodhpur") ||
    dest.includes("jaisalmer") ||
    dest.includes("rajasthan") ||
    dest.includes("varanasi") ||
    dest.includes("agra")
  ) {
    if ([4, 5, 6].some((m) => months.has(m))) {
      advisories.push({
        id: "north-india-heat",
        severity: "warning",
        category: "PEAK_SEASON",
        title: "Peak Summer Heat Advisory (Apr–Jun)",
        description:
          "Daytime temperatures often exceed 40°C. Schedule forts and outdoor monuments early (06:30–10:30 AM) and keep afternoons for indoor palaces, museums, or rest.",
      });
    }
  }

  return advisories;
}
