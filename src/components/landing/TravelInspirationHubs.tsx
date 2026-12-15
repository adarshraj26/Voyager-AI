"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { ScribbleText } from "@/components/ui/EditorialScribbles";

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
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=400&q=80",
    mapX: 34,
    mapY: 76,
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
      "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=400&q=80",
    mapX: 24,
    mapY: 56,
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
      "https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?auto=format&fit=crop&w=400&q=80",
    mapX: 54,
    mapY: 40,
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
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=400&q=80",
    mapX: 72,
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
    id: "ladakh-high-pass",
    title: "Leh, Nubra Dunes & Pangong Tso",
    destination: "Leh & Ladakh, India",
    creatorHandle: "@kabir.routes",
    creatorStyle: "High-Altitude Circuit",
    days: 6,
    budgetTier: "MEDIUM",
    estPerPersonInr: 22400,
    coverImage:
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1000&q=80",
    vibePrompt:
      "Gradual Leh acclimatization Day 1-2, Khardung La to Nubra sand dunes, and Pangong lakeside stay",
    highlights: ["Acclimatization Buffer", "Thiksey Dawn", "Nubra Dunes", "Pangong Tso"],
    dayOutline: [
      { day: "Day 1", summary: "Leh arrival · Slow rest, Shanti Stupa sunset & Tibetan market" },
      { day: "Day 2", summary: "Hall of Fame, Magnetic Hill & Thiksey Monastery circuit" },
      { day: "Day 3", summary: "Cross Khardung La pass into Hunder dunes & Diskit Gompa" },
      { day: "Day 4", summary: "Shyok river valley drive to sapphire Pangong Lake camp" },
    ],
  },
  {
    id: "varanasi-ghats",
    title: "Varanasi Dawn Ghats & Sarnath Trail",
    destination: "Varanasi, India",
    creatorHandle: "@naina.wanders",
    creatorStyle: "Sacred Heritage Walk",
    days: 3,
    budgetTier: "LOW",
    estPerPersonInr: 7800,
    coverImage:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80",
    vibePrompt:
      "Sunrise boat ride from Assi to Dashashwamedh Ghat, old lane kachori walk, and Sarnath afternoon",
    highlights: ["Assi Ghat Dawn", "Old City Walk", "Ganga Aarti", "Sarnath Stupa"],
    dayOutline: [
      { day: "Day 1", summary: "Check-in near Assi Ghat · Sunset Ganga Aarti by Dashashwamedh" },
      { day: "Day 2", summary: "05:30 wooden boat ride, Vishwanath corridor & kachori street trail" },
      { day: "Day 3", summary: "Sarnath Dhamek Stupa & museum cluster + Ramnagar Fort view" },
    ],
  },
  {
    id: "coorg-mysuru",
    title: "Coorg Coffee Estates & Mysuru Palaces",
    destination: "Coorg & Mysuru, India",
    creatorHandle: "@meera.lens",
    creatorStyle: "Slow Drive & Estates",
    days: 4,
    budgetTier: "MEDIUM",
    estPerPersonInr: 14600,
    coverImage:
      "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80",
    vibePrompt:
      "Mysuru Palace illumination and Devaraja market followed by Madikeri coffee plantation homestay",
    highlights: ["Mysuru Palace", "Devaraja Market", "Coffee Tasting", "Abbey Falls"],
    dayOutline: [
      { day: "Day 1", summary: "Mysuru arrival · Devaraja spice market & evening Palace lights" },
      { day: "Day 2", summary: "Chamundi Hill dawn view then scenic drive to Madikeri estate" },
      { day: "Day 3", summary: "Bean-to-cup plantation walk, Abbey Falls & Raja's Seat sunset" },
      { day: "Day 4", summary: "Dubare riverside morning & Bylakuppe Golden Temple stop" },
    ],
  },
  {
    id: "rishikesh-soul",
    title: "Rishikesh Ganga Aarti & Waterfall Cafés",
    destination: "Rishikesh, India",
    creatorHandle: "@aarav.travels",
    creatorStyle: "Budget Soulful",
    days: 4,
    budgetTier: "LOW",
    estPerPersonInr: 8900,
    coverImage:
      "https://images.unsplash.com/photo-1589793907316-f94025b46850?auto=format&fit=crop&w=1000&q=80",
    vibePrompt:
      "Budget stay near Tapovan, Ganga Aarti, riverside cafés, Shivpuri rafting, and Beatles Ashram",
    highlights: ["Triveni Ghat", "Laxman Jhula", "Riverside Cafés", "Rafting Slot"],
    dayOutline: [
      { day: "Day 1", summary: "Tapovan check-in · Sunset Ganga Aarti at Parmarth Niketan" },
      { day: "Day 2", summary: "Morning Shivpuri rafting & Beatles Ashram mural walk" },
      { day: "Day 3", summary: "Neer Garh waterfall hike & river-view café slow afternoon" },
      { day: "Day 4", summary: "Sunrise yoga session & Haridwar ghat stop before train" },
    ],
  },
];

const HUB_FILTERS = ["All Stops", "Day 1 · South", "Day 2 · North", "Stays", "Eats"] as const;
type HubFilter = (typeof HUB_FILTERS)[number];

/** Compact interactive list-to-map route canvas (no redundant photo card grid). */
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
    <section className="section-defer max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full space-y-8 overflow-x-hidden">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Chip
            icon={<MapPin className="w-3.5 h-3.5" />}
            label="Live Route Telemetry Preview"
            size="small"
            color="primary"
          />
          <h2 className="text-3xl sm:text-4xl font-bold leading-snug">
            Stops &amp; Transit Synced on{" "}
            <ScribbleText variant="oval" font="cursive" color="text-[var(--m3-primary)]" className="px-2">
              One Live Radar
            </ScribbleText>
          </h2>
          <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
            Hover or tap any scheduled row on the left to inspect its exact coastal cluster,
            verified operating hours, and scooty/drive hop on the right.
          </p>
        </div>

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
        {/* Left: Compact Horizontal Sequence Rows (distinct from card grids) */}
        <div className="lg:col-span-6 flex flex-col gap-3 justify-center">
          {visibleStops.map((stop, idx) => {
            const isSelected = activeStop.id === stop.id;
            const CategoryIcon =
              stop.category === "Stays"
                ? BedDouble
                : stop.category === "Eats"
                  ? Coffee
                  : Compass;
            return (
              <motion.button
                key={stop.id}
                type="button"
                layout
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ type: "spring", stiffness: 200, damping: 24, delay: idx * 0.06 }}
                whileHover={{ x: 4 }}
                onMouseEnter={() => setActiveId(stop.id)}
                onClick={() => setActiveId(stop.id)}
                className={`relative text-left w-full rounded-[22px] p-3.5 border transition-all cursor-pointer flex items-center gap-3.5 ${
                  isSelected
                    ? "bg-[var(--m3-surface-lowest)] border-[var(--m3-primary)] shadow-md"
                    : "bg-[var(--m3-surface-low)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60"
                }`}
              >
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-[var(--m3-surface-container)]">
                  <img
                    src={stop.image}
                    alt={stop.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/75 text-white text-[10px] font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                      <CategoryIcon className="w-3 h-3" /> Day {stop.day} · {stop.category}
                    </span>
                    <span className="text-xs font-bold text-[var(--m3-on-surface)] shrink-0">
                      {stop.costInr === 0 ? "Free" : `₹${stop.costInr.toLocaleString("en-IN")}`}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-[var(--m3-on-surface)] truncate">
                    {stop.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--m3-on-surface-variant)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[var(--m3-primary)]" /> {stop.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-[var(--m3-secondary)]" /> {stop.transitLabel}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Right: Topographic Radar Route Canvas */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ type: "spring", stiffness: 180, damping: 24 }}
          className="lg:col-span-6 rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] flex flex-col justify-between shadow-lg"
        >
          <div className="relative flex-1 min-h-[300px] bg-gradient-to-br from-[#0B1715] via-[#0F2420] to-[#112B27] overflow-hidden p-5">
            {/* Radar Rings + Route Path */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <circle cx="50" cy="50" r="18" fill="none" stroke="rgba(139,245,228,0.09)" strokeWidth="0.4" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(139,245,228,0.08)" strokeWidth="0.4" />
              <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(139,245,228,0.06)" strokeWidth="0.4" />
              <motion.polyline
                points={SAMPLE_HUB_STOPS.map((s) => `${s.mapX},${s.mapY}`).join(" ")}
                fill="none"
                stroke="#6ED8C8"
                strokeWidth="1.2"
                strokeDasharray="2.5 2"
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
                  animate={{ scale: selected ? 1.15 : 1, opacity: inFilter ? 1 : 0.35 }}
                  transition={{ type: "spring", stiffness: 320, damping: 20 }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 shadow-lg cursor-pointer border ${
                    selected
                      ? "z-20 bg-[#6ED8C8] text-[#04231F] border-white ring-4 ring-[#6ED8C8]/25"
                      : "z-10 bg-black/75 text-white border-white/20 hover:border-[#6ED8C8]"
                  }`}
                >
                  {selected && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.9], opacity: [0.6, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border-2 border-[#6ED8C8] pointer-events-none"
                    />
                  )}
                  <span>{idx + 1}</span>
                  <span className="max-w-[110px] truncate">{stop.title.split(" ")[0]}</span>
                </motion.button>
              );
            })}

            <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-semibold text-white border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5 text-[#6ED8C8]" />
              Clustered Route · Goa Coast
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeStop.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="p-4 sm:p-5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Day {activeStop.day} · {activeStop.area}
                </p>
                <h4 className="font-bold text-base truncate">{activeStop.title}</h4>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {activeStop.note}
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
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

/** Interactive Split Story Theater for Creator-Curated India Blueprints (distinct from card grids). */
export function CreatorTripStories() {
  const [activeStoryId, setActiveStoryId] = useState<string>(CREATOR_STORIES[0].id);
  const [modalStory, setModalStory] = useState<CreatorStory | null>(null);

  const activeStory =
    CREATOR_STORIES.find((s) => s.id === activeStoryId) ?? CREATOR_STORIES[0];

  return (
    <section className="section-defer max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full space-y-8 overflow-x-hidden">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Chip
            icon={<UserCheck className="w-3.5 h-3.5" />}
            label="Creator Trip Blueprints · Demo Templates"
            size="small"
            color="secondary"
          />
          <h2 className="text-3xl sm:text-4xl font-bold leading-snug">
            Clone Real-Style{" "}
            <span className="font-editorial-serif italic font-semibold">India</span>{" "}
            <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
              Route Blueprints
            </ScribbleText>
          </h2>
          <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
            Pick a curated route on the left to inspect its multi-day flow live—then clone it
            into the AI wizard with your own dates and travellers.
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Selector List */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {CREATOR_STORIES.map((story, idx) => {
            const isSelected = story.id === activeStory.id;
            return (
              <motion.button
                key={story.id}
                type="button"
                initial={{ opacity: 0, x: -22 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ type: "spring", stiffness: 200, damping: 24, delay: idx * 0.06 }}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setActiveStoryId(story.id)}
                className={`relative text-left rounded-[22px] p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[var(--m3-primary-container)]/35 border-[var(--m3-primary)] shadow-sm"
                    : "bg-[var(--m3-surface-low)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--m3-primary)]">
                    <Sparkles className="w-3.5 h-3.5" />
                    {story.creatorHandle} · {story.days} Days
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)]">
                    ~₹{story.estPerPersonInr.toLocaleString("en-IN")}/person
                  </span>
                </div>
                <p className="font-bold text-base text-[var(--m3-on-surface)]">{story.title}</p>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {story.destination} · {story.creatorStyle}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Right: Cross-Fading Story Theater Stage */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ type: "spring", stiffness: 180, damping: 24 }}
          className="lg:col-span-7"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStory.id}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.25 }}
              className="h-full rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] flex flex-col justify-between shadow-lg"
            >
              <div className="relative h-56 sm:h-64 overflow-hidden bg-[var(--m3-surface-container)]">
                <img
                  src={activeStory.coverImage}
                  alt={activeStory.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-xs font-semibold">
                    {activeStory.creatorHandle} · {activeStory.creatorStyle}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#6ED8C8] text-[#04231F] text-xs font-bold">
                    {activeStory.budgetTier} TIER
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
                  <h3 className="text-xl sm:text-2xl font-bold">{activeStory.title}</h3>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeStory.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/15 backdrop-blur-sm text-white"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeStory.dayOutline.map((item) => (
                    <div
                      key={item.day}
                      className="rounded-2xl p-3 bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-xs"
                    >
                      <span className="font-bold text-[var(--m3-primary)] block mb-0.5">
                        {item.day}
                      </span>
                      <span className="text-[var(--m3-on-surface-variant)] leading-snug">
                        {item.summary}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--m3-outline-variant)]">
                  <button
                    type="button"
                    onClick={() => setModalStory(activeStory)}
                    className="text-xs font-semibold text-[var(--m3-primary)] hover:underline cursor-pointer"
                  >
                    Inspect full blueprint details
                  </button>
                  <Button
                    component={Link}
                    href={`/trips/new?destination=${encodeURIComponent(activeStory.destination)}&budgetTier=${activeStory.budgetTier}&vibe=${encodeURIComponent(activeStory.vibePrompt)}`}
                    variant="contained"
                    endIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Clone & Customize
                  </Button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Story Blueprint Preview Modal */}
      <Dialog
        open={Boolean(modalStory)}
        onClose={() => setModalStory(null)}
        fullWidth
        maxWidth="sm"
      >
        {modalStory && (
          <>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>{modalStory.title}</span>
              <Chip
                size="small"
                color="primary"
                label={`${modalStory.days}D · ~₹${modalStory.estPerPersonInr.toLocaleString("en-IN")}`}
              />
            </DialogTitle>
            <DialogContent className="space-y-4">
              <p className="text-xs font-semibold text-[var(--m3-primary)]">
                Curated by {modalStory.creatorHandle} ({modalStory.creatorStyle}) ·{" "}
                {modalStory.destination}
              </p>
              <div className="space-y-2.5">
                {modalStory.dayOutline.map((item) => (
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
              <Button onClick={() => setModalStory(null)}>Close</Button>
              <Button
                component={Link}
                href={`/trips/new?destination=${encodeURIComponent(modalStory.destination)}&budgetTier=${modalStory.budgetTier}&vibe=${encodeURIComponent(modalStory.vibePrompt)}`}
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
