"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  CreditCard,
  FileText,
  Layers,
  Map as MapIcon,
  MapPin,
  MessageSquareText,
  Minus,
  Navigation,
  Plus,
  Route,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { ChevronDown } from "lucide-react";
import { TravelRangeCalendar } from "@/components/ui/TravelRangeCalendar";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";
import {
  IndiaDiscoveryWheel,
  InteractiveWord,
  ScrollProgressRibbon,
  TrackingSunBuddy,
  TravelPostcardFolder,
} from "@/components/landing/PlayfulMotifs";
import {
  CreatorTripStories,
  SpatialTripShowcase,
} from "@/components/landing/TravelInspirationHubs";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Share Your Trip Vision",
    description:
      "Choose single or multi-city destinations, travel dates, group composition, budget level, and personal pace & dietary preferences.",
    icon: Compass,
  },
  {
    step: "02",
    title: "Verify Places, Weather & Routes",
    description:
      "We query Google Places for hours and coordinates, Google Routes for realistic travel durations, and Open-Meteo for daily forecasts.",
    icon: Route,
  },
  {
    step: "03",
    title: "Compare 3 Complete Budget Plans",
    description:
      "Gemini AI structures Low, Medium, and High budget itineraries side-by-side—clustering nearby attractions to eliminate wasted transit.",
    icon: Layers,
  },
  {
    step: "04",
    title: "Customize, Track & Travel",
    description:
      "Edit timings, chat with your trip-aware AI assistant, track actual expenses with charts, export PDFs, and share links with companions.",
    icon: Sparkles,
  },
];

const WHY_AI_POINTS = [
  {
    title: "Geographic Clustering",
    description:
      "Stops within the same neighborhood are grouped together so you never zig-zag across a city twice in one day.",
    icon: Navigation,
  },
  {
    title: "Verified Hours & Honest Estimates",
    description:
      "Attractions are scheduled inside verified operating hours, while unverified hours or price estimates are transparently labeled.",
    icon: ShieldCheck,
  },
  {
    title: "Weather-Adaptive Suggestions",
    description:
      "Daily Open-Meteo precipitation & temperature forecasts surface indoor backup plans whenever rain is likely.",
    icon: CloudRain,
  },
  {
    title: "Real Route Durations",
    description:
      "Google Routes API drives transit durations and distances—never straight-line guesswork.",
    icon: MapIcon,
  },
];

const FEATURE_CARDS = [
  {
    title: "Interactive Daily Route Map",
    desc: "Numbered pins by day, distinct hotel/restaurant/attraction markers, and real route polylines.",
    icon: MapPin,
  },
  {
    title: "Smart Budget & Expense Charts",
    desc: "Recharts category breakdowns, per-person & daily averages, custom spending limits, and live actual-vs-estimated tracking.",
    icon: CreditCard,
  },
  {
    title: "Context-Aware AI Travel Copilot",
    desc: "Ask to swap stops, tighten budgets by 20%, find vegetarian dining near your hotel, or adapt to rain—and apply edits directly.",
    icon: MessageSquareText,
  },
  {
    title: "Smart Packing & Travel Docs",
    desc: "Weather-tailored packing checklists plus passport, insurance, and authoritative IATA/embassy visa links.",
    icon: FileText,
  },
  {
    title: "Shareable Links & PDF Export",
    desc: "Generate private share tokens for friends and family or export clean printable daily PDFs.",
    icon: CheckCircle2,
  },
  {
    title: "Local Emergency & Safety Info",
    desc: "Quick access to local emergency numbers, nearby hospitals, police stations, and pharmacies.",
    icon: ShieldCheck,
  },
];

const DEMO_TESTIMONIALS = [
  {
    name: "Aarav M.",
    route: "Jaipur & Udaipur · 5 Days",
    quote:
      "Demo Review: Having Low, Medium, and High plans side-by-side in ₹ made it effortless to pick heritage havelis while keeping our favorite street-food stops.",
  },
  {
    name: "Ananya R.",
    route: "Munnar & Alleppey · 5 Days",
    quote:
      "Demo Review: Grouping tea estates and Eravikulam on the same day cut our hill-road travel in half, and the monsoon backup ideas saved our afternoon.",
  },
  {
    name: "Rohan T.",
    route: "Manali & Solang · 5 Days",
    quote:
      "Demo Review: The expense tracker kept our group right on budget in Rupees, and exporting the offline PDF was super handy in mountain valleys.",
  },
];

const FAQS = [
  {
    q: "How does Voyager AI avoid unrealistic schedules?",
    a: "Before Gemini generates your itinerary, our backend retrieves verified place coordinates, opening hours (via Google Places), weather forecasts (via Open-Meteo), and route distances (via Google Routes). Gemini clusters nearby locations and schedules meal breaks and travel buffers between stops.",
  },
  {
    q: "Are hotel and flight prices live quotes?",
    a: "No—unless connected to a live booking provider, accommodation, flight, and activity costs are clearly labeled as calculated estimates derived from the underlying itinerary items, not guaranteed live booking prices.",
  },
  {
    q: "Can I switch budget tiers after my trip is created?",
    a: "Yes. Every trip generates three complete itineraries (Low, Medium, and High Budget) so you can switch tiers instantaneously in your dashboard and compare costs without regenerating from scratch.",
  },
  {
    q: "Can I edit the generated itinerary or ask the AI to change it?",
    a: "Yes. You can reorder, edit times, add notes, mark activities complete, remove stops, or ask the built-in AI Travel Assistant to modify a day or lower your budget.",
  },
];

const QUICK_PICKS = [
  "Jaipur, India",
  "Goa, India",
  "Manali, India",
  "Udaipur, India",
  "Rishikesh, India",
  "Kochi & Munnar, India",
];

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const month = SHORT_MONTHS[monthIdx];
  if (!month || !Number.isFinite(day)) return iso;
  return `${day} ${month}`;
}

function getNightCount(startIso: string, endIso: string): number {
  const diff = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 86400000);
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

const VIBE_PRESETS = [
  {
    label: "2N South + 2N North Goa Scooty",
    dest: "Goa, India",
    prompt: "2 nights South Goa calm beaches then 2 nights North Goa cafés by rental scooty",
  },
  {
    label: "5D Jaipur Heritage & Food",
    dest: "Jaipur, India",
    prompt: "Heritage forts, Johari Bazaar street food & relaxed palace cafés in Jaipur",
  },
  {
    label: "Budget Rishikesh Ganga Soul",
    dest: "Rishikesh, India",
    prompt: "Budget riverside cafés, evening Ganga Aarti, Beatles Ashram & rafting",
  },
  {
    label: "Relaxed Munnar Tea & Mist",
    dest: "Munnar, Kerala, India",
    prompt: "Slow nature trail, tea estate morning walks & vegetarian Kerala sadya",
  },
];

export function LandingContent() {
  const router = useRouter();
  const [searchMode, setSearchMode] = useState<"planner" | "vibe">("planner");
  const [destination, setDestination] = useState("Jaipur, India");
  const [vibePrompt, setVibePrompt] = useState("");
  const [startDate, setStartDate] = useState("2027-01-10");
  const [endDate, setEndDate] = useState("2027-01-14");
  const [travelers, setTravelers] = useState(2);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const now = Date.now();
      setStartDate(new Date(now + 14 * 86400000).toISOString().slice(0, 10));
      setEndDate(new Date(now + 18 * 86400000).toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let targetDestination = destination.trim() || "Jaipur, India";
    if (searchMode === "vibe" && vibePrompt.trim()) {
      const lower = vibePrompt.toLowerCase();
      const matched = CURATED_DESTINATIONS.find((d) =>
        lower.includes(d.name.split(",")[0].toLowerCase())
      );
      if (matched) {
        targetDestination = `${matched.name}, ${matched.country}`;
      }
    }
    const params = new URLSearchParams({
      destination: targetDestination,
      startDate,
      endDate,
      travelers: String(travelers),
    });
    if (searchMode === "vibe" && vibePrompt.trim()) {
      params.set("vibe", vibePrompt.trim());
    }
    router.push(`/trips/new?${params.toString()}`);
  };

  return (
    <div className="flex flex-col">
      <ScrollProgressRibbon />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[var(--m3-outline-variant)] bg-gradient-to-b from-[var(--m3-surface)] via-[var(--m3-surface-low)] to-[var(--m3-background)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-5 sm:space-y-6"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                Powered by Gemini AI, Google Maps & Live Weather
              </div>
              <TrackingSunBuddy />
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--m3-on-surface)] leading-[1.1]">
              <InteractiveWord text="Your Next Adventure," />{" "}
              <span className="text-[var(--m3-primary)]">
                <InteractiveWord text="Planned by AI." />
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[var(--m3-on-surface-variant)] max-w-2xl leading-relaxed">
              Design realistic, day-by-day itineraries tailored to your dates, group size, and
              budget. Compare Low, Medium, and High budget plans side-by-side with verified
              attractions, real travel routes, and interactive maps.
            </p>

            {/* Quick Start Search Console — Dual Mode (Atlas Vibe + Bento Planner) */}
            <div className="relative rounded-[30px] p-[1.5px] bg-gradient-to-br from-[var(--m3-primary)]/45 via-[var(--m3-secondary)]/25 to-[var(--m3-tertiary)]/35 shadow-[0_20px_50px_-16px_rgba(0,106,96,0.28)]">
              <div className="rounded-[28.5px] bg-[var(--m3-surface-low)]/95 backdrop-blur-xl p-4 sm:p-5 space-y-4">
                {/* Mode Toggle + Quick Destination Chips */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                    <button
                      type="button"
                      onClick={() => setSearchMode("planner")}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        searchMode === "planner"
                          ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-xs"
                          : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                      }`}
                    >
                      Quick Planner
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode("vibe")}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        searchMode === "vibe"
                          ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-xs"
                          : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                      }`}
                    >
                      <Sparkles className="w-3 h-3" /> Describe Your Vibe
                    </button>
                  </div>

                  {searchMode === "planner" && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUICK_PICKS.slice(0, 4).map((place) => {
                        const active = destination.toLowerCase() === place.toLowerCase();
                        const shortLabel = place.replace(", India", "");
                        return (
                          <motion.button
                            key={place}
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setDestination(place)}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                              active
                                ? "bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--m3-primary)]"
                                : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                            }`}
                          >
                            {shortLabel}
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <form onSubmit={handlePlanSubmit} className="space-y-3.5">
                  {searchMode === "vibe" ? (
                    <div className="space-y-2.5">
                      <label className="block rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/20 p-3.5 transition-all">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--m3-primary)] mb-1">
                          Start with a feeling · Atlas-style AI prompt
                        </span>
                        <textarea
                          rows={2}
                          value={vibePrompt}
                          onChange={(e) => setVibePrompt(e.target.value)}
                          placeholder='e.g. "4 days in Goa: 2N South Goa quiet beaches + 2N North Goa cafés by rental scooty"'
                          className="w-full resize-none bg-transparent text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)]/65 focus:outline-none"
                        />
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {VIBE_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setDestination(preset.dest);
                              setVibePrompt(preset.prompt);
                            }}
                            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--m3-surface-container)] hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)] border border-[var(--m3-outline-variant)] transition-colors cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      {/* Destination Bento Tile */}
                      <label className="sm:col-span-5 group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/20 px-3.5 py-2.5 flex items-center gap-3 transition-all cursor-text">
                        <span className="w-9 h-9 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                            Where to?
                          </span>
                          <input
                            type="text"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            placeholder="Jaipur, Goa, Manali..."
                            aria-label="Destination"
                            className="w-full bg-transparent text-sm font-semibold text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)]/60 focus:outline-none truncate"
                          />
                        </div>
                      </label>

                      {/* Dates Bento Tile */}
                      <motion.button
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => setCalendarOpen(true)}
                        className="sm:col-span-4 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-secondary)] flex items-center justify-center shrink-0">
                            <Calendar className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--m3-secondary)]">
                              Dates · {getNightCount(startDate, endDate)}N
                            </span>
                            <span className="block text-sm font-semibold text-[var(--m3-on-surface)] truncate">
                              {formatShortDate(startDate)} – {formatShortDate(endDate)}
                            </span>
                          </div>
                        </div>
                      </motion.button>

                      {/* Travellers Interactive Stepper Tile */}
                      <div className="sm:col-span-3 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--m3-tertiary)]">
                            Travellers
                          </span>
                          <span className="block text-sm font-semibold text-[var(--m3-on-surface)] whitespace-nowrap">
                            {travelers} {travelers === 1 ? "Person" : "People"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setTravelers((prev) => Math.max(1, prev - 1))}
                            disabled={travelers <= 1}
                            aria-label="Decrease travellers"
                            className="w-7 h-7 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] disabled:opacity-40 flex items-center justify-center text-[var(--m3-on-surface)] transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTravelers((prev) => Math.min(12, prev + 1))}
                            disabled={travelers >= 12}
                            aria-label="Increase travellers"
                            className="w-7 h-7 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] disabled:opacity-40 flex items-center justify-center text-[var(--m3-on-surface)] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Footer Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)] text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                        <Layers className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> 3 Budget Plans
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)] text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                        <Users className="w-3.5 h-3.5 text-[var(--m3-secondary)]" /> Solo to Group
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)] text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                        <Route className="w-3.5 h-3.5 text-[var(--m3-tertiary)]" /> Clustered Routes
                      </span>
                    </div>

                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 360, damping: 20 }}
                      className="group w-full sm:w-auto px-6 py-3 rounded-full bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] font-bold text-sm shadow-lg shadow-[var(--m3-primary)]/25 flex items-center justify-center gap-2 cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Plan My Trip</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </motion.button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>

          {/* HERO VISUAL: Travel Photography + Floating Cards + Animated Map Route + Sample Itinerary */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5 relative"
          >
            <div className="relative rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] shadow-xl min-h-[390px] sm:min-h-[440px] sm:aspect-[4/4.6]">
              {/* Destination hero photo */}
              <img
                src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80"
                alt="Jaipur palace facade in Rajasthan, India"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />

              {/* Subtle animated map route overlay */}
              <svg
                viewBox="0 0 300 180"
                className="hidden sm:block absolute top-6 right-4 w-48 h-28 pointer-events-none opacity-90"
                aria-hidden="true"
              >
                <motion.path
                  d="M 24 140 Q 95 40, 165 88 T 275 36"
                  fill="none"
                  stroke="#8BF5E4"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 2.2, repeat: Infinity, repeatType: "reverse" }}
                />
                <circle cx="24" cy="140" r="6" fill="#6ED8C8" />
                <circle cx="165" cy="88" r="6" fill="#CBE5FF" />
                <circle cx="275" cy="36" r="7" fill="#FFDCBA" />
              </svg>

              {/* Floating destination chip */}
              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-2 rounded-2xl bg-[var(--m3-surface-lowest)]/90 backdrop-blur-md text-[var(--m3-on-surface)] shadow-md">
                <MapPin className="w-4 h-4 text-[var(--m3-primary)]" />
                <div>
                  <p className="text-xs font-bold leading-none">Jaipur, Rajasthan</p>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    5 Days · 24°C Clear
                  </p>
                </div>
              </div>

              {/* Example trip itinerary preview card */}
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[var(--m3-surface-lowest)]/95 backdrop-blur-md p-4 border border-[var(--m3-outline-variant)] shadow-lg space-y-2.5 text-[var(--m3-on-surface)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    Sample Day 1 · Pink City Cluster
                  </span>
                  <Chip size="small" label="Medium · ₹5,200/day" color="primary" />
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> 08:30 · Amber Fort
                    </span>
                    <span className="text-[var(--m3-on-surface-variant)]">Cab 20m</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[var(--m3-secondary)]" /> 12:30 · Johari Bazaar Thali
                    </span>
                    <span className="text-[var(--m3-on-surface-variant)]">~₹450</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[var(--m3-tertiary)]" /> 15:00 · Hawa Mahal & City Palace
                    </span>
                    <span className="text-[var(--m3-on-surface-variant)]">Walk 8m</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1. HOW IT WORKS — Sticky Split-Screen Story Chapters */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 lg:py-24 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 lg:sticky lg:top-24 space-y-4"
          >
            <Chip label="Scrollable Story Chapters" size="small" color="secondary" />
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              <InteractiveWord text="How Voyager AI Works" />
            </h2>
            <p className="text-[var(--m3-on-surface-variant)] leading-relaxed">
              From raw travel dates to a verified, geographically clustered multi-tier itinerary in
              four structured stages — no zig-zagging across cities or guessing opening hours.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                component={Link}
                href="/trips/new"
                variant="contained"
                endIcon={<ArrowRight className="w-4 h-4" />}
              >
                Start 6-Step Wizard
              </Button>
              <span className="text-xs font-medium text-[var(--m3-on-surface-variant)]">
                4 verified chapters · INR & India ready
              </span>
            </div>
          </motion.div>

          <div className="lg:col-span-7 space-y-5">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -4, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                >
                  <Card className="border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] transition-colors">
                    <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
                      <div className="flex items-center justify-between sm:flex-col sm:items-start gap-2 shrink-0">
                        <span className="w-12 h-12 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shadow-xs">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--m3-surface-high)] text-[var(--m3-primary)]">
                          Chapter {item.step}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg sm:text-xl font-semibold">{item.title}</h3>
                        <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. EXPLORE POPULAR DESTINATIONS + PLAYFUL INDIA DISCOVERY */}
      <section className="bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-14 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <Chip label="Curated Destinations" size="small" color="primary" />
              <h2 className="text-3xl sm:text-4xl font-bold">
                <InteractiveWord text="Explore Popular Destinations" />
              </h2>
              <p className="text-[var(--m3-on-surface-variant)] max-w-xl">
                Spin the interactive India wheel, peek inside spilled travel postcards, or jump
                straight into a 6-step personalized itinerary.
              </p>
            </div>
            <Button component={Link} href="/explore" variant="outlined" endIcon={<ArrowRight className="w-4 h-4" />}>
              View All Destinations
            </Button>
          </div>

          {/* Intraprenoer-inspired Interactive Showcase: Radial Wheel + Spilling Postcard Folder */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <IndiaDiscoveryWheel />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <TravelPostcardFolder />
            </motion.div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CURATED_DESTINATIONS.slice(0, 4).map((dest, idx) => (
              <motion.div
                key={dest.slug}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="h-full"
              >
                <Card
                  className="h-full overflow-hidden flex flex-col justify-between group hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden bg-[var(--m3-surface-container)]">
                      <img
                        src={dest.imageUrl}
                        alt={`${dest.name}, ${dest.country}`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/65 text-white backdrop-blur-sm">
                        {dest.idealDays} Days Ideal
                      </span>
                    </div>
                    <CardContent className="p-5 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">
                        {dest.country} · {dest.bestSeason}
                      </p>
                      <h3 className="text-lg font-bold">{dest.name}</h3>
                      <p className="text-xs text-[var(--m3-on-surface-variant)] line-clamp-2">
                        {dest.tagline}
                      </p>
                    </CardContent>
                  </div>
                  <div className="px-5 pb-5 flex items-center justify-between">
                    <span className="text-xs text-[var(--m3-on-surface-variant)]">
                      From <strong className="text-[var(--m3-on-surface)]">₹{dest.budgetPerDayInr.low.toLocaleString("en-IN")}</strong>/day
                    </span>
                    <Button
                      component={Link}
                      href={`/trips/new?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
                      size="small"
                      variant="contained"
                    >
                      Plan
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 2B. MINDTRIP-STYLE SPATIAL HUB + ALIKE CREATOR BLUEPRINTS */}
      <SpatialTripShowcase />
      <CreatorTripStories />

      {/* 3. WHY PLAN WITH AI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <Chip label="Intelligent Architecture" size="small" color="primary" />
            <h2 className="text-3xl sm:text-4xl font-bold">
              Why Plan With Voyager AI?
            </h2>
            <p className="text-[var(--m3-on-surface-variant)] leading-relaxed">
              Generic chatbots dump flat bullet lists with imaginary opening hours and zig-zag
              routes. Voyager AI combines structured Gemini reasoning with verified Google Maps &
              Open-Meteo data before building your timeline.
            </p>
            <Button component={Link} href="/trips/new" variant="contained" size="large">
              Build a Smart Itinerary
            </Button>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WHY_AI_POINTS.map((point, idx) => {
              const Icon = point.icon;
              return (
                <motion.div
                  key={point.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <Card className="h-full">
                    <CardContent className="p-5 space-y-2.5">
                      <span className="w-10 h-10 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <h3 className="font-semibold text-base">{point.title}</h3>
                      <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                        {point.description}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. BUDGET-FRIENDLY TRAVEL */}
      <section className="bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Chip label="Three Tiers, One Click" size="small" color="secondary" />
            <h2 className="text-3xl sm:text-4xl font-bold">
              Compare Low, Medium & High Budget Plans
            </h2>
            <p className="text-[var(--m3-on-surface-variant)]">
              Every trip generates three full itineraries with calculated cost totals from real
              activities, meals, transit, and accommodations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                tier: "Low Budget",
                badge: "Cost-Efficient",
                stay: "Hostels, guesthouses & budget hotels",
                transit: "Public metro, buses & walking routes",
                food: "Street food & neighborhood eateries",
                activities: "Free landmarks, parks & low-cost passes",
                accent: "var(--m3-secondary-container)",
              },
              {
                tier: "Medium Budget",
                badge: "Balanced Comfort",
                stay: "Well-rated boutique & 3–4 star hotels",
                transit: "Public transit plus strategic taxis",
                food: "Popular local bistros & cafés",
                activities: "Key paid museums & guided highlights",
                accent: "var(--m3-primary-container)",
              },
              {
                tier: "High Budget",
                badge: "Premium Experience",
                stay: "5-star resorts & luxury heritage stays",
                transit: "Private transfers & chauffeur options",
                food: "Fine dining & chef tasting menus",
                activities: "Private tours, VIP passes & experiences",
                accent: "var(--m3-tertiary-container)",
              },
            ].map((card, idx) => (
              <motion.div
                key={card.tier}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <Card className="h-full">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-bold">{card.tier}</h3>
                      <span
                        className="px-3 py-1 rounded-full text-xs font-semibold shrink-0"
                        style={{ backgroundColor: card.accent }}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <ul className="space-y-2.5 text-sm text-[var(--m3-on-surface-variant)]">
                      <li className="flex items-start gap-2">
                        <Wallet className="w-4 h-4 mt-0.5 text-[var(--m3-primary)] shrink-0" />
                        <span>{card.stay}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Route className="w-4 h-4 mt-0.5 text-[var(--m3-primary)] shrink-0" />
                        <span>{card.transit}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Compass className="w-4 h-4 mt-0.5 text-[var(--m3-primary)] shrink-0" />
                        <span>{card.food}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="w-4 h-4 mt-0.5 text-[var(--m3-primary)] shrink-0" />
                        <span>{card.activities}</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURES & BENEFITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full">
        <div className="max-w-2xl mb-10 space-y-2">
          <Chip label="Complete Workspace" size="small" color="primary" />
          <h2 className="text-3xl sm:text-4xl font-bold">
            Everything You Need Inside Every Trip
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURE_CARDS.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
              >
                <Card className="h-full">
                  <CardContent className="p-6 space-y-3">
                    <span className="w-10 h-10 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="font-semibold text-lg">{f.title}</h3>
                    <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                      {f.desc}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 6. DEMO TESTIMONIALS */}
      <section className="bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">Traveler Stories</h2>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Illustrative demo testimonials showcasing real workflows inside Voyager AI.
              </p>
            </div>
            <Chip label="Demo Content (Illustrative)" size="small" variant="outlined" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DEMO_TESTIMONIALS.map((t, idx) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, transition: { type: "spring", stiffness: 320, damping: 22 } }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
              >
                <Card className="h-full">
                  <CardContent className="p-6 space-y-3">
                    <p className="text-sm leading-relaxed text-[var(--m3-on-surface)]">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
                      <p className="text-sm font-semibold">{t.name}</p>
                      <p className="text-xs text-[var(--m3-on-surface-variant)]">{t.route}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold">Frequently Asked Questions</h2>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Transparency on how Voyager AI plans routes, handles APIs, and estimates budgets.
          </p>
        </div>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <Accordion
              key={item.q}
              disableGutters
              elevation={0}
              sx={{
                borderRadius: "16px !important",
                border: "1px solid var(--m3-outline-variant)",
                backgroundColor: "var(--m3-surface-low)",
                "&::before": { display: "none" },
              }}
            >
              <AccordionSummary expandIcon={<ChevronDown className="w-4 h-4" />}>
                <span className="font-semibold text-sm sm:text-base">{item.q}</span>
              </AccordionSummary>
              <AccordionDetails>
                <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                  {item.a}
                </p>
              </AccordionDetails>
            </Accordion>
          ))}
        </div>
      </section>
      {/* Date Range Picker Modal */}
      <Dialog
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Select Your Travel Dates</DialogTitle>
        <DialogContent>
          <TravelRangeCalendar
            startDate={startDate}
            endDate={endDate}
            onChange={(nextStart, nextEnd) => {
              setStartDate(nextStart);
              setEndDate(nextEnd);
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setCalendarOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
