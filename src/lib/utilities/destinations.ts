export interface CuratedDestination {
  slug: string;
  name: string;
  country: string;
  region: string;
  tagline: string;
  description: string;
  latitude: number;
  longitude: number;
  idealDays: number;
  bestSeason: string;
  budgetPerDayInr: { low: number; medium: number; high: number };
  interests: string[];
  imageUrl: string;
}

export const CURATED_DESTINATIONS: CuratedDestination[] = [
  {
    slug: "jaipur-udaipur-rajasthan",
    name: "Jaipur & Udaipur",
    country: "India",
    region: "Rajasthan",
    tagline: "Royal forts, sandstone palaces & colorful heritage bazaars",
    description:
      "Explore Amber Fort at sunrise, admire Hawa Mahal and Johari Bazaar in Jaipur, then unwind beside Lake Pichola in Udaipur.",
    latitude: 26.9124,
    longitude: 75.7873,
    idealDays: 5,
    bestSeason: "Oct–Mar",
    budgetPerDayInr: { low: 2000, medium: 5200, high: 16500 },
    interests: [
      "Historical places",
      "Culture",
      "Shopping",
      "Photography",
      "Food and restaurants",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "goa-india",
    name: "Goa",
    country: "India",
    region: "Goa",
    tagline: "Golden beaches, Portuguese heritage & coastal shacks",
    description:
      "Relax across Palolem and Morjim beaches, stroll Fontainhas Latin Quarter in Panaji, and enjoy sunset seafood dining.",
    latitude: 15.2993,
    longitude: 74.124,
    idealDays: 4,
    bestSeason: "Nov–Feb",
    budgetPerDayInr: { low: 2200, medium: 5800, high: 18000 },
    interests: [
      "Beaches",
      "Nightlife",
      "Food and restaurants",
      "Relaxation",
      "Photography",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "munnar-alleppey-kerala",
    name: "Munnar & Alleppey",
    country: "India",
    region: "Kerala",
    tagline: "Misty tea plantations, misty hills & serene backwaters",
    description:
      "Walk through emerald tea estates in Munnar, spot wildlife in Eravikulam, and cruise Alleppey's palm-lined backwaters.",
    latitude: 10.0889,
    longitude: 77.0595,
    idealDays: 5,
    bestSeason: "Sep–Mar",
    budgetPerDayInr: { low: 2100, medium: 5500, high: 15000 },
    interests: [
      "Nature",
      "Relaxation",
      "Mountains",
      "Wildlife",
      "Photography",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "manali-kasol-himachal",
    name: "Manali & Solang",
    country: "India",
    region: "Himachal Pradesh",
    tagline: "Pine valleys, snowy passes & riverside cafés",
    description:
      "Drive through Atal Tunnel into Lahaul, explore Old Manali's wooden temples, and trek across Solang and Jogini trails.",
    latitude: 32.2432,
    longitude: 77.1892,
    idealDays: 5,
    bestSeason: "Mar–Jun & Dec–Feb",
    budgetPerDayInr: { low: 1800, medium: 4600, high: 13500 },
    interests: [
      "Mountains",
      "Adventure",
      "Nature",
      "Photography",
      "Food and restaurants",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "rishikesh-haridwar-uttarakhand",
    name: "Rishikesh & Haridwar",
    country: "India",
    region: "Uttarakhand",
    tagline: "Himalayan foothills, Ganga aarti & river rafting",
    description:
      "Experience evening Ganga Aarti at Triveni Ghat, cross iconic suspension bridges, and raft emerald Himalayan rapids.",
    latitude: 30.0869,
    longitude: 78.2676,
    idealDays: 3,
    bestSeason: "Sep–Nov & Feb–May",
    budgetPerDayInr: { low: 1500, medium: 3900, high: 12000 },
    interests: [
      "Spiritual places",
      "Adventure",
      "Nature",
      "Relaxation",
      "Culture",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1589793907316-f94025b46850?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "leh-ladakh-india",
    name: "Leh & Ladakh",
    country: "India",
    region: "Ladakh",
    tagline: "High-altitude passes, Pangong Lake & ancient monasteries",
    description:
      "Visit Thiksey Monastery, cross Khardung La into Nubra Valley, and camp near the sapphire shores of Pangong Tso.",
    latitude: 34.1526,
    longitude: 77.5771,
    idealDays: 6,
    bestSeason: "May–Sep",
    budgetPerDayInr: { low: 2600, medium: 6500, high: 18500 },
    interests: [
      "Mountains",
      "Adventure",
      "Spiritual places",
      "Photography",
      "Nature",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "varanasi-uttar-pradesh",
    name: "Varanasi",
    country: "India",
    region: "Uttar Pradesh",
    tagline: "Timeless river ghats, sunrise boats & sacred traditions",
    description:
      "Take a dawn boat ride past Dashashwamedh Ghat, explore Sarnath's Buddhist stupas, and taste classic Banarasi street food.",
    latitude: 25.3176,
    longitude: 82.9739,
    idealDays: 3,
    bestSeason: "Oct–Mar",
    budgetPerDayInr: { low: 1400, medium: 3800, high: 11500 },
    interests: [
      "Spiritual places",
      "Culture",
      "Historical places",
      "Food and restaurants",
      "Photography",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=80",
  },
  {
    slug: "coorg-mysuru-karnataka",
    name: "Coorg & Mysuru",
    country: "India",
    region: "Karnataka",
    tagline: "Coffee estates, royal palaces & misty Western Ghats",
    description:
      "Tour illuminated Mysuru Palace, drive through Kodagu coffee plantations, and wake up to misty Abbey Falls.",
    latitude: 12.3375,
    longitude: 75.8069,
    idealDays: 4,
    bestSeason: "Oct–Mar",
    budgetPerDayInr: { low: 1900, medium: 4800, high: 14000 },
    interests: [
      "Nature",
      "Historical places",
      "Relaxation",
      "Family-friendly activities",
      "Food and restaurants",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80",
  },
];

export function recommendDestinations(params: {
  budgetLevel?: "LOW" | "MEDIUM" | "HIGH";
  days?: number;
  interests?: string[];
  season?: string;
}): CuratedDestination[] {
  const { budgetLevel = "MEDIUM", days = 5, interests = [] } = params;

  return [...CURATED_DESTINATIONS]
    .map((dest) => {
      let score = 0;
      const interestMatches = dest.interests.filter((i) =>
        interests.some((u) => u.toLowerCase() === i.toLowerCase())
      ).length;
      score += interestMatches * 3;
      score += Math.max(0, 3 - Math.abs(dest.idealDays - days));
      if (budgetLevel === "LOW" && dest.budgetPerDayInr.low <= 2000) score += 2;
      if (budgetLevel === "HIGH" && dest.budgetPerDayInr.high >= 15000) score += 1;
      return { dest, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.dest);
}
