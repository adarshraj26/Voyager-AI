"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BedDouble,
  Clock,
  Coffee,
  Compass,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";

interface HubStop {
  id: string;
  day: 1 | 2;
  category: "Stays" | "Eats" | "Experience";
  title: string;
  area: string;
  time: string;
  hours: string;
  transitLabel: string;
  costInr: number;
  note: string;
  image: string;
  mapX: number;
  mapY: number;
}

const SAMPLE_HUB_STOPS: HubStop[] = [
  {
    id: "colva-stay",
    day: 1,
    category: "Stays",
    title: "Palolem Palm Courtyard Stay",
    area: "South Goa · Base Stay",
    time: "10:30 Check-in",
    hours: "24h Check-in",
    transitLabel: "Scooty pickup at gate",
    costInr: 2400,
    note: "Quiet palm-lined stay 4 mins from the crescent bay—ideal base for Days 1–2.",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80",
    mapX: 36,
    mapY: 74,
  },
  {
    id: "cabo-de-rama",
    day: 1,
    category: "Experience",
    title: "Cabo de Rama Sunset Point",
    area: "Canacona Coast",
    time: "16:30 – 18:15",
    hours: "09:00 – 18:30",
    transitLabel: "28m coastal scooty ride",
    costInr: 0,
    note: "Laterite cliffside fort overlooking empty Arabian Sea coves.",
    image:
      "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=600&q=80",
    mapX: 25,
    mapY: 58,
  },
  {
    id: "fontainhas",
    day: 2,
    category: "Experience",
    title: "Fontainhas Latin Quarter Walk",
    area: "Panjim · Central Goa",
    time: "09:30 – 11:30",
    hours: "Open 24h (Heritage street)",
    transitLabel: "45m drive north",
    costInr: 350,
    note: "Pastel Portuguese lanes, azulejo tile studios, and heritage bakeries clustered cleanly.",
    image:
      "https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?auto=format&fit=crop&w=600&q=80",
    mapX: 52,
    mapY: 41,
  },
  {
    id: "assagao-cafe",
    day: 2,
    category: "Eats",
    title: "Gunpowder & Assagao Courtyard",
    area: "Assagao · North Goa",
    time: "13:00 – 14:30",
    hours: "12:00 – 15:30, 19:00 – 23:00",
    transitLabel: "22m via Mapusa road",
    costInr: 850,
    note: "South Indian coastal thali & shade garden lunch before Chapora Fort sunset.",
    image:
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80",
    mapX: 68,
    mapY: 22,
  },
];

export interface CreatorStory {
  id: string;
  title: string;
  destination: string;
  creatorHandle: string;
  creatorStyle: string;
  days: number;
  budgetTier: "LOW" | "MEDIUM" | "HIGH";
  estPerPersonInr: number;
  coverImage: string;
  vibePrompt: string;
  highlights: string[];
  dayOutline: Array<{ day: string; summary: string }>;
}

const CREATOR_STORIES: CreatorStory[] = [
  {
    id: "goa-split",
    title: "South Calm & North Cafés",
    destination: "Goa, India",
    creatorHandle: "@aarav.travels",
    creatorStyle: "Scooty + Café Hopper",
    days: 4,
    budgetTier: "MEDIUM",
    estPerPersonInr: 11800,
    coverImage:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80",
    vibePrompt: "2 nights South Goa calm beaches then 2 nights North Goa cafés & Fontainhas by rental scooty",
    highlights: ["2N Palolem", "2N Assagao", "Rental Scooty", "Verified Shacks"],
    dayOutline: [
      { day: "Day 1", summary: "Arrive South Goa · Palolem Kayak & Cabo de Rama sunset" },
      { day: "Day 2", summary: "Agonda slow morning · Netravali waterfall loop" },
      { day: "Day 3", summary: "Shift north via Fontainhas heritage walk & Panjim bakeries" },
      { day: "Day 4", summary: "Assagao brunch, Chapora Fort view & Anjuna flea market" },
    ],
  },
  {
    id: "rajasthan-royal",
    title: "Pink & Blue City Heritage Loop",
    destination: "Jaipur, India",
    creatorHandle: "@meera.lens",
    creatorStyle: "Architecture & Food",
    days: 5,
    budgetTier: "MEDIUM",
    estPerPersonInr: 18500,
    coverImage:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80",
    vibePrompt: "Jaipur forts and Johari Bazaar street food morning cluster with relaxed heritage stays",
    highlights: ["Amber Fort 8 AM", "Hawa Mahal", "Johari Thali", "Nahargarh Dusk"],
    dayOutline: [
      { day: "Day 1", summary: "Arrive Jaipur · Old City bazaar evening & lassi tasting" },
      { day: "Day 2", summary: "Amber Fort early gate, Panna Meena Kund & Jal Mahal" },
      { day: "Day 3", summary: "Hawa Mahal sunrise, City Palace & Jantar Mantar" },
      { day: "Day 4", summary: "Albert Hall Museum, Patrika Gate & Nahargarh Fort sunset" },
    ],
  },
  {
    id: "kerala-mist",
    title: "Munnar Mist & Alleppey Backwaters",
    destination: "Munnar, Kerala, India",
    creatorHandle: "@kabir.routes",
    creatorStyle: "Slow Nature Trail",
    days: 5,
    budgetTier: "MEDIUM",
    estPerPersonInr: 16200,
    coverImage:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80",
    vibePrompt: "Tea estate walks in Munnar followed by calm Alleppey houseboat & Fort Kochi",
    highlights: ["Tea Museum", "Eravikulam", "Backwater Cruise", "Vegetarian Sadya"],
    dayOutline: [
      { day: "Day 1", summary: "Kochi arrival · Mattupetty road scenic climb to Munnar" },
      { day: "Day 2", summary: "Eravikulam National Park & Kolukkumalai sunrise ridge" },
      { day: "Day 3", summary: "Tea factory tasting & cardamom spice plantation walk" },
      { day: "Day 4", summary: "Shift to Alleppey backwaters sunset canoe & sadya dinner" },
    ],
  },
  {
    id: "rishikesh-soul",
    title: "Ganga Aarti & Himalayan Cafés",
    destination: "Rishikesh, India",
    creatorHandle: "@naina.wanders",
    creatorStyle: "Budget Soulful",
    days: 4,
    budgetTier: "LOW",
    estPerPersonInr: 8900,
    coverImage:
      "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=900&q=80",
    vibePrompt: "Budget hostel near Tapovan, Ganga Aarti, riverside cafés, and Beatles Ashram",
    highlights: ["Triveni Ghat", "Laxman Jhula", "Riverside Cafés", "Rafting Slot"],
    dayOutline: [
      { day: "Day 1", summary: "Tapovan check-in · Sunset Ganga Aarti at Parmarth Niketan" },
      { day: "Day 2", summary: "Morning Shivpuri rafting & Beatles Ashram mural walk" },
      { day: "Day 3", summary: "Neer Garh waterfall hike & Little Buddha Café overlooking river" },
      { day: "Day 4", summary: "Morning yoga session & Haridwar ghat stop before train" },
    ],
  },
];

const HUB_FILTERS = ["All Stops", "Day 1 · South", "Day 2 · North", "Stays", "Eats"] as const;
type HubFilter = (typeof HUB_FILTERS)[number];

/** Mindtrip-inspired Interactive Spatial Trip Hub showing cross-highlighted cards and map pins. */
export function SpatialTripShowcase() {
  const [filter, setFilter] = useState<HubFilter>("All Stops");
  const [activeId, setActiveId] = useState<string>(SAMPLE_HUB_STOPS[0].id);

  const visibleStops = useMemo(() => {
    return SAMPLE_HUB_STOPS.filter((s) => {
      if (filter === "Day 1 · South") return s.day === 1;
      if (filter === "Day 2 · North") return s.day === 2;
      if (filter === "Stays") return s.category === "Stays";
      if (filter === "Eats") return s.category === "Eats";
      return true;
    });
  }, [filter]);

  const activeStop =
    visibleStops.find((s) => s.id === activeId) ?? visibleStops[0] ?? SAMPLE_HUB_STOPS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 lg:py-20 w-full space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Chip
            icon={<MapPin className="w-3.5 h-3.5" />}
            label="Spatial Trip Hub"
            size="small"
            color="primary"
          />
          <h2 className="text-3xl sm:text-4xl font-bold">
            Cards & Routes Synced on One Live Canvas
          </h2>
          <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
            Click or hover any stay, café, or attraction card to trace its exact cluster and
            transit link before you lock your schedule.
          </p>
        </div>

        {/* Category / Day Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {HUB_FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                  active
                    ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)] shadow-xs"
                    : "bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Synchronized Modular Place Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleStops.map((stop) => {
            const isSelected = activeStop.id === stop.id;
            const CategoryIcon =
              stop.category === "Stays"
                ? BedDouble
                : stop.category === "Eats"
                  ? Coffee
                  : Compass;
            return (
              <motion.div
                key={stop.id}
                layout
                whileHover={{ y: -3 }}
                onMouseEnter={() => setActiveId(stop.id)}
                onClick={() => setActiveId(stop.id)}
                className="cursor-pointer"
              >
                <Card
                  className={`h-full transition-all border-2 ${
                    isSelected
                      ? "border-[var(--m3-primary)] shadow-md"
                      : "border-[var(--m3-outline-variant)]"
                  }`}
                >
                  <div className="relative h-32 overflow-hidden bg-[var(--m3-surface-container)]">
                    <img
                      src={stop.image}
                      alt={stop.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/70 text-white backdrop-blur-sm">
                      <CategoryIcon className="w-3 h-3" /> {stop.category}
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)]">
                      Day {stop.day}
                    </span>
                  </div>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm leading-snug">{stop.title}</h3>
                        <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          {stop.area}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[var(--m3-primary)] shrink-0">
                        {stop.costInr === 0 ? "Free" : `₹${stop.costInr.toLocaleString("en-IN")}`}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--m3-on-surface-variant)] line-clamp-2">
                      {stop.note}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--m3-on-surface-variant)] border-t border-[var(--m3-outline-variant)]">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-[var(--m3-primary)]" /> {stop.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="w-3 h-3 text-[var(--m3-secondary)]" />{" "}
                        {stop.transitLabel}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Right: Synchronized Interactive Map Canvas */}
        <Card className="lg:col-span-5 overflow-hidden border border-[var(--m3-outline-variant)] flex flex-col justify-between bg-[var(--m3-surface-low)]">
          <div className="relative flex-1 min-h-[290px] bg-gradient-to-br from-[var(--m3-surface-container)] via-[var(--m3-surface-low)] to-[var(--m3-primary-container)]/25 overflow-hidden p-5">
            {/* Subtle Map Grid Lines */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
              aria-hidden="true"
            >
              {[20, 40, 60, 80].map((pos) => (
                <g key={pos}>
                  <line
                    x1={pos}
                    y1="0"
                    x2={pos}
                    y2="100"
                    stroke="var(--m3-outline-variant)"
                    strokeWidth="0.3"
                  />
                  <line
                    x1="0"
                    y1={pos}
                    x2="100"
                    y2={pos}
                    stroke="var(--m3-outline-variant)"
                    strokeWidth="0.3"
                  />
                </g>
              ))}
              {/* Route polyline across stops */}
              <motion.polyline
                points={SAMPLE_HUB_STOPS.map((s) => `${s.mapX},${s.mapY}`).join(" ")}
                fill="none"
                stroke="var(--m3-primary)"
                strokeWidth="1.2"
                strokeDasharray="2.5 2.5"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.4 }}
              />
            </svg>

            {/* Interactive Pins */}
            {SAMPLE_HUB_STOPS.map((stop, idx) => {
              const selected = activeStop.id === stop.id;
              const inFilter = visibleStops.some((v) => v.id === stop.id);
              return (
                <motion.button
                  key={stop.id}
                  type="button"
                  onClick={() => setActiveId(stop.id)}
                  style={{ left: `${stop.mapX}%`, top: `${stop.mapY}%` }}
                  animate={{ scale: selected ? 1.18 : 1, opacity: inFilter ? 1 : 0.35 }}
                  transition={{ type: "spring", stiffness: 320, damping: 20 }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-md cursor-pointer border ${
                    selected
                      ? "z-20 bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-white"
                      : "z-10 bg-[var(--m3-surface-lowest)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)]"
                  }`}
                >
                  <span>{idx + 1}</span>
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {stop.title.split(" ")[0]}
                  </span>
                </motion.button>
              );
            })}

            <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-lowest)]/90 backdrop-blur-md text-[11px] font-semibold border border-[var(--m3-outline-variant)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
              Interactive Sample Route · Goa Coast
            </div>
          </div>

          {/* Active Pin Inspector Footer */}
          <div className="p-4 sm:p-5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Day {activeStop.day} · {activeStop.area}
                </p>
                <h4 className="font-bold text-base">{activeStop.title}</h4>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Hours: {activeStop.hours} · {activeStop.transitLabel}
                </p>
              </div>
              <Button
                component={Link}
                href="/trips/new?destination=Goa%2C%20India"
                size="small"
                variant="contained"
                endIcon={<ArrowRight className="w-3.5 h-3.5" />}
                className="shrink-0"
              >
                Plan Goa
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

/** Alike.io-inspired Creator-Curated Visual Trip Stories with Clone & Customize modal. */
export function CreatorTripStories() {
  const [selectedStory, setSelectedStory] = useState<CreatorStory | null>(null);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 lg:py-20 w-full space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Chip
            icon={<UserCheck className="w-3.5 h-3.5" />}
            label="Creator Trip Stories · Demo Templates"
            size="small"
            color="secondary"
          />
          <h2 className="text-3xl sm:text-4xl font-bold">
            Start From Real-Style India Trip Blueprints
          </h2>
          <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
            Browse curated multi-day story cards—preview the daily flow or clone any blueprint
            directly into the AI wizard with your dates and group size.
          </p>
        </div>
        <Button
          component={Link}
          href="/trips/new"
          variant="outlined"
          endIcon={<ArrowRight className="w-4 h-4" />}
        >
          Create From Scratch
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {CREATOR_STORIES.map((story, idx) => (
          <motion.div
            key={story.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5, transition: { type: "spring", stiffness: 320, damping: 22 } }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: idx * 0.05 }}
          >
            <Card className="h-full overflow-hidden flex flex-col justify-between group border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] transition-colors">
              <div>
                <div className="relative h-52 overflow-hidden bg-[var(--m3-surface-container)]">
                  <img
                    src={story.coverImage}
                    alt={story.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold backdrop-blur-sm">
                    <Sparkles className="w-3 h-3 text-[#8BF5E4]" />
                    {story.creatorHandle}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8BF5E4]">
                      {story.days} Days · {story.creatorStyle}
                    </p>
                    <h3 className="text-base font-bold leading-snug">{story.title}</h3>
                  </div>
                </div>

                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {story.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </div>

              <div className="px-4 pb-4 pt-2 border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="text-[var(--m3-on-surface-variant)]">Est. </span>
                  <strong className="text-[var(--m3-primary)]">
                    ₹{story.estPerPersonInr.toLocaleString("en-IN")}
                  </strong>
                  <span className="text-[var(--m3-on-surface-variant)]">/person</span>
                </div>
                <Button size="small" variant="contained" onClick={() => setSelectedStory(story)}>
                  Preview
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Story Blueprint Preview Modal */}
      <Dialog
        open={Boolean(selectedStory)}
        onClose={() => setSelectedStory(null)}
        fullWidth
        maxWidth="sm"
      >
        {selectedStory && (
          <>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>{selectedStory.title}</span>
              <Chip
                size="small"
                color="primary"
                label={`${selectedStory.days}D · ~₹${selectedStory.estPerPersonInr.toLocaleString("en-IN")}`}
              />
            </DialogTitle>
            <DialogContent className="space-y-4">
              <p className="text-xs font-semibold text-[var(--m3-primary)]">
                Curated by {selectedStory.creatorHandle} ({selectedStory.creatorStyle}) ·{" "}
                {selectedStory.destination}
              </p>
              <div className="space-y-2.5">
                {selectedStory.dayOutline.map((item) => (
                  <div
                    key={item.day}
                    className="p-3 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] text-sm"
                  >
                    <span className="font-bold text-[var(--m3-primary)] mr-2">{item.day}:</span>
                    <span className="text-[var(--m3-on-surface)]">{item.summary}</span>
                  </div>
                ))}
              </div>
            </DialogContent>
            <DialogActions className="px-6 pb-5">
              <Button onClick={() => setSelectedStory(null)}>Close</Button>
              <Button
                component={Link}
                href={`/trips/new?destination=${encodeURIComponent(selectedStory.destination)}&budgetTier=${selectedStory.budgetTier}&vibe=${encodeURIComponent(selectedStory.vibePrompt)}`}
                variant="contained"
                endIcon={<ArrowRight className="w-4 h-4" />}
              >
                Clone & Customize Trip
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </section>
  );
}
