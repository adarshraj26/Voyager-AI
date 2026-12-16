"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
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
  X,
} from "lucide-react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { TravelRangeCalendar } from "@/components/ui/TravelRangeCalendar";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import {
  MotionHeroOrbitDecor,
  MotionScenicTransitStrip,
  MotionSkyBackdrop,
  MotionTilt3DCard,
} from "@/components/ui/MotionGraphics";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";
import {
  AnimatedStatCounter,
  DestinationMarqueeTicker,
  IndiaDiscoveryWheel,
  InteractiveWord,
  ScrollProgressRibbon,
  ScrollReveal,
  ScrollRouteDivider,
  SpotlightHoverCard,
  TrackingBackpackBuddy,
  TrackingCameraBuddy,
  TrackingCompassBuddy,
  TrackingPlaneBuddy,
  TrackingSunBuddy,
  TravelPostcardFolder,
} from "@/components/landing/PlayfulMotifs";
import { LandingSplashLoader } from "@/components/ui/VoyagerLoaders";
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
    previewTag: "6-Step Wizard Input",
    previewItems: ["Pune → South & North Goa", "2N Palolem + 2N Assagao", "Rental Scooty · Mixed Diet"],
  },
  {
    step: "02",
    title: "Verify Places, Weather & Routes",
    description:
      "We query Google Places for hours and coordinates, Google Routes for realistic travel durations, and Open-Meteo for daily forecasts.",
    icon: Route,
    previewTag: "Live API Verification",
    previewItems: ["Places API · Hours Checked", "Routes API · Real Road km", "Open-Meteo · 26°C Clear"],
  },
  {
    step: "03",
    title: "Compare 3 Complete Budget Plans",
    description:
      "Gemini AI structures Low, Medium, and High budget itineraries side-by-side—clustering nearby attractions to eliminate wasted transit.",
    icon: Layers,
    previewTag: "3 Budget Tiers Generated",
    previewItems: ["Low · ₹2,200/day", "Medium · ₹5,800/day", "High · ₹18,000/day"],
  },
  {
    step: "04",
    title: "Customize, Track & Travel",
    description:
      "Edit timings, chat with your trip-aware AI assistant, track actual expenses with charts, export PDFs, and share links with companions.",
    icon: Sparkles,
    previewTag: "Active Trip Studio",
    previewItems: ["Splitwise ₹ Settlement", "WhatsApp & .ics Export", "Offline Pocket Mode"],
  },
];

const VS_COMPARISON = [
  {
    topic: "Daily Routing",
    generic: "Zig-zags across opposite ends of town",
    voyager: "Clusters nearby stops using Google Routes",
    icon: Navigation,
  },
  {
    topic: "Opening Hours",
    generic: "Invents timings; sends you to closed forts",
    voyager: "Checks Places API & marks unverified items",
    icon: ShieldCheck,
  },
  {
    topic: "Weather Pivot",
    generic: "Static text regardless of monsoon rain",
    voyager: "Open-Meteo forecasts + 1-click indoor Plan B",
    icon: CloudRain,
  },
  {
    topic: "Cost Transparency",
    generic: "Vague ranges with made-up totals",
    voyager: "Line-item ₹ totals across 3 switchable tiers",
    icon: MapIcon,
  },
];

const BUDGET_TIERS = [
  {
    id: "LOW" as const,
    tier: "Low Budget",
    badge: "Cost-Efficient",
    samplePerDay: "₹1,800 – ₹2,600 / day",
    barPct: "36%",
    stay: "Clean hostels, Zostel-style dorms & verified guesthouses",
    transit: "Rental scooty, local trains, metro & walkable clusters",
    food: "Iconic street food lanes, local thalis & chai stalls",
    activities: "Free beaches, sunrise viewpoints & low-cost entry passes",
    accent: "var(--m3-secondary-container)",
  },
  {
    id: "MEDIUM" as const,
    tier: "Medium Budget",
    badge: "Balanced Comfort",
    samplePerDay: "₹4,500 – ₹6,500 / day",
    barPct: "66%",
    stay: "Boutique heritage stays & well-rated 3–4 star hotels",
    transit: "Mix of private cabs, AC rail & short scooty hops",
    food: "Popular regional restaurants, garden cafés & bakery stops",
    activities: "Guided heritage walks, museums & curated experiences",
    accent: "var(--m3-primary-container)",
  },
  {
    id: "HIGH" as const,
    tier: "High Budget",
    badge: "Luxury & Private",
    samplePerDay: "₹14,000 – ₹22,000 / day",
    barPct: "94%",
    stay: "5-star resorts, palace hotels & private pool villas",
    transit: "Dedicated chauffeur SUV transfers & seamless pickups",
    food: "Fine dining, chef tasting menus & sunset lounges",
    activities: "Private boat charters, VIP museum access & wellness spas",
    accent: "var(--m3-tertiary-container)",
  },
];

const COMPACT_FEATURES = [
  {
    title: "Context-Aware AI Copilot",
    desc: "Ask to swap stops, shift zones on Day 3, cut budget by 20%, or adapt to rain—edits apply straight to your timeline.",
    icon: MessageSquareText,
  },
  {
    title: "Smart Packing & Voucher Vault",
    desc: "Weather-aware checklists, authoritative visa links, and Cloudinary storage for IRCTC & flight tickets.",
    icon: FileText,
  },
  {
    title: "Collaborative Room, .ics & PDF",
    desc: "Share voteable trip links with friends, sync schedules to Google Calendar, or print clean PDFs & WhatsApp summaries.",
    icon: CheckCircle2,
  },
  {
    title: "Emergency, Hospitals & Autopilot",
    desc: "One-tap local police, nearby pharmacies, live sunset countdowns, and Offline Pocket Pack when network drops.",
    icon: ShieldCheck,
  },
];

const DEMO_TESTIMONIALS = [
  {
    initials: "AM",
    name: "Aarav M.",
    route: "Jaipur & Udaipur · 5 Days",
    quote:
      "Demo Review: Having Low, Medium, and High plans side-by-side in ₹ made it effortless to pick heritage havelis while keeping our favorite street-food stops.",
  },
  {
    initials: "AR",
    name: "Ananya R.",
    route: "Munnar & Alleppey · 5 Days",
    quote:
      "Demo Review: Grouping tea estates and Eravikulam on the same day cut our hill-road travel in half, and the monsoon backup ideas saved our afternoon.",
  },
  {
    initials: "RT",
    name: "Rohan T.",
    route: "Manali & Solang · 5 Days",
    quote:
      "Demo Review: The expense split tracker kept our group right on budget in Rupees, and saving the Offline Pocket Pack was super handy in mountain valleys.",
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
  const [destDropdownOpen, setDestDropdownOpen] = useState(false);
  const [destSuggestions, setDestSuggestions] = useState<
    Array<{ name: string; formattedAddress: string }>
  >([]);
  const [vibePrompt, setVibePrompt] = useState("");
  const [startDate, setStartDate] = useState("2027-01-10");
  const [endDate, setEndDate] = useState("2027-01-14");
  const [travelers, setTravelers] = useState(2);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeTierId, setActiveTierId] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [showSplash, setShowSplash] = useState(true);
  const destBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const now = Date.now();
      setStartDate(new Date(now + 14 * 86400000).toISOString().slice(0, 10));
      setEndDate(new Date(now + 18 * 86400000).toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 980);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  useEffect(() => {
    const q = destination.trim();
    if (!destDropdownOpen || q.length < 2) {
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.suggestions)) {
          setDestSuggestions(data.suggestions.slice(0, 5));
        }
      } catch {
        // Fallback to curated matches automatically
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [destination, destDropdownOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (destBoxRef.current && !destBoxRef.current.contains(e.target as Node)) {
        setDestDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let targetDestination = destination.trim() || "Jaipur, India";
    if (searchMode === "vibe" && vibePrompt.trim()) {
      const lower = vibePrompt.toLowerCase();
      const matched = CURATED_DESTINATIONS.find((d) =>
        d.name
          .toLowerCase()
          .split(/[,&]/)
          .some((part) => {
            const cleaned = part.trim();
            return cleaned.length > 2 && lower.includes(cleaned);
          })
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

  const activeHowStep = HOW_IT_WORKS[activeStepIdx] ?? HOW_IT_WORKS[0];
  const activeTier = BUDGET_TIERS.find((t) => t.id === activeTierId) ?? BUDGET_TIERS[1];
  const editorialHighlights = [
    CURATED_DESTINATIONS[5], // Leh & Ladakh
    CURATED_DESTINATIONS[2], // Munnar & Alleppey
    CURATED_DESTINATIONS[6], // Varanasi
  ].filter(Boolean);

  return (
    <div className="flex flex-col">
      <AnimatePresence>
        {showSplash && (
          <LandingSplashLoader visible={showSplash} onSkip={() => setShowSplash(false)} />
        )}
      </AnimatePresence>
      <ScrollProgressRibbon />

      {/* HERO SECTION */}
      <section className="relative overflow-x-clip border-b border-[var(--m3-outline-variant)] bg-gradient-to-b from-[var(--m3-surface)] via-[var(--m3-surface-low)] to-[var(--m3-background)]">
        {/* Drifting Topographic Sky & Contour Backdrop */}
        <MotionSkyBackdrop />
        {/* Soft Ambient Aurora Glow (zero blur filter cost during scroll) */}
        <div
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--m3-primary) 16%, transparent) 0%, transparent 65%)",
          }}
          className="pointer-events-none absolute -top-24 -right-24 w-[460px] h-[460px] rounded-full"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-5 sm:space-y-6"
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-semibold tracking-wide shadow-xs">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--m3-primary)] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--m3-primary)]" />
                </span>
                Crafted for Indian Roads, Trains &amp; Coastal Escapes
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-dashed border-[var(--m3-outline)] bg-[var(--m3-surface-low)] font-cursive text-base text-[var(--m3-primary)] -rotate-1 select-none">
                ✦ pack light, roam far
              </span>
              <TrackingSunBuddy />
            </div>

            <div className="relative pt-1">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight text-[var(--m3-on-surface)] leading-[1.12]">
                <span className="inline-flex flex-wrap items-baseline gap-x-3">
                  <InteractiveWord text="Your Next" />
                  <span className="relative inline-block font-cursive text-[1.24em] font-bold tracking-normal text-[var(--m3-tertiary)] -rotate-2 px-1">
                    Adventure,
                    {/* Hand-drawn sparkle scribble top-right */}
                    <svg
                      viewBox="0 0 36 36"
                      className="hidden sm:block absolute -top-4 -right-5 w-7 h-7 pointer-events-none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M 10 22 L 14 8 M 18 24 L 28 14 M 22 28 L 32 26"
                        fill="none"
                        stroke="var(--m3-primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ delay: 0.45, duration: 0.55, ease: "easeOut" }}
                      />
                    </svg>
                    {/* Hand-drawn double underline swoosh */}
                    <svg
                      viewBox="0 0 220 24"
                      preserveAspectRatio="none"
                      className="absolute -bottom-2 left-0 w-full h-4 pointer-events-none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M 4 12 Q 70 3, 140 11 T 216 8"
                        fill="none"
                        stroke="var(--m3-primary)"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.3, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <motion.path
                        d="M 18 19 Q 95 13, 198 16"
                        fill="none"
                        stroke="var(--m3-tertiary)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        opacity={0.75}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.45, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                  </span>
                </span>

                <span className="mt-1 sm:mt-2 flex flex-wrap items-baseline gap-x-3">
                  <span className="font-editorial-serif italic font-semibold text-[0.96em] tracking-normal text-[var(--m3-on-surface)]">
                    Planned by
                  </span>
                  <span className="relative inline-block px-3 py-0.5 text-[var(--m3-primary)]">
                    <InteractiveWord text="AI." />
                    {/* Hand-drawn oval marker loop around AI. */}
                    <svg
                      viewBox="0 0 130 76"
                      preserveAspectRatio="none"
                      className="absolute -inset-x-2 -inset-y-1.5 w-[calc(100%+16px)] h-[calc(100%+12px)] pointer-events-none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M 22 14 C 68 3, 118 12, 122 39 C 125 64, 72 72, 26 66 C 4 62, 4 22, 34 15"
                        fill="none"
                        stroke="var(--m3-primary)"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeDasharray="1 0"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.55, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 font-cursive text-xl sm:text-2xl text-[var(--m3-secondary)] rotate-2 ml-1">
                    ✦ route-smart!
                  </span>
                </span>
              </h1>
            </div>

            <div className="relative flex items-start gap-3">
              <p className="text-base sm:text-lg text-[var(--m3-on-surface-variant)] max-w-2xl leading-relaxed">
                Design realistic, day-by-day itineraries tailored to your dates, group size, and
                budget. Compare Low, Medium, and High budget plans side-by-side with verified
                attractions, real travel routes, and interactive maps.
              </p>
              {/* Hand-drawn curved scribble arrow pointing down to planner */}
              <div
                className="hidden xl:flex flex-col items-center shrink-0 -mt-1 select-none"
                aria-hidden="true"
              >
                <span className="font-cursive text-base text-[var(--m3-primary)] -rotate-6">
                  start here
                </span>
                <svg viewBox="0 0 48 48" className="w-10 h-10 text-[var(--m3-primary)]">
                  <motion.path
                    d="M 28 4 C 12 10, 10 24, 24 38 M 17 34 L 25 40 L 29 31"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.75, duration: 0.6, ease: "easeOut" }}
                  />
                </svg>
              </div>
            </div>

            {/* Quick Start Search Console — Dual Mode */}
            <div
              className="relative z-20 rounded-[30px] p-[1.5px] bg-gradient-to-br from-[var(--m3-primary)]/45 via-[var(--m3-secondary)]/25 to-[var(--m3-tertiary)]/35 shadow-xl"
              style={{
                boxShadow:
                  "0 20px 50px -16px color-mix(in srgb, var(--m3-primary) 28%, transparent)",
              }}
            >
              <div className="rounded-[28.5px] bg-[var(--m3-surface-low)] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                    <button
                      type="button"
                      onClick={() => setSearchMode("planner")}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${searchMode === "planner"
                        ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-xs"
                        : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                        }`}
                    >
                      Quick Planner
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode("vibe")}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${searchMode === "vibe"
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
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border ${active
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
                      <div ref={destBoxRef} className="sm:col-span-5 relative">
                        <label className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/20 px-3.5 py-2.5 flex items-center gap-3 transition-all cursor-text h-full">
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
                              onFocus={() => setDestDropdownOpen(true)}
                              onChange={(e) => {
                                setDestination(e.target.value);
                                setDestDropdownOpen(true);
                              }}
                              placeholder="Jaipur, Goa, Manali..."
                              aria-label="Destination"
                              className="w-full bg-transparent text-sm font-semibold text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)]/60 focus:outline-none truncate"
                            />
                          </div>
                        </label>

                        {destDropdownOpen && (
                          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] shadow-xl p-1.5 max-h-60 overflow-y-auto space-y-0.5">
                            {(destSuggestions.length > 0
                              ? destSuggestions.map((s) => ({
                                label: s.name,
                                sub: s.formattedAddress,
                                value: s.formattedAddress || s.name,
                              }))
                              : CURATED_DESTINATIONS.filter((d) => {
                                const q = destination.trim().toLowerCase();
                                if (!q || q === "jaipur, india") return true;
                                return (
                                  d.name.toLowerCase().includes(q) ||
                                  d.region.toLowerCase().includes(q)
                                );
                              })
                                .slice(0, 5)
                                .map((d) => ({
                                  label: `${d.name}, ${d.country}`,
                                  sub: `${d.region} · ${d.bestSeason}`,
                                  value: `${d.name}, ${d.country}`,
                                }))
                            ).map((item) => (
                              <button
                                key={item.value}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setDestination(item.value);
                                  setDestDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--m3-surface-container)] flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                                    {item.label}
                                  </p>
                                  <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                                    {item.sub}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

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

          {/* HERO VISUAL */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5 relative"
          >
            <MotionHeroOrbitDecor className="hidden sm:block" />
            <MotionTilt3DCard maxTilt={5}>
            <div className="relative rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] shadow-xl min-h-[390px] sm:min-h-[440px] sm:aspect-[4/4.6]">
              <img
                src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80"
                alt="Jaipur palace facade in Rajasthan, India"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />

              <svg
                viewBox="0 0 300 180"
                className="absolute top-6 right-4 w-40 sm:w-48 h-24 sm:h-28 pointer-events-none opacity-95"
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
                  transition={{ duration: 1.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
                <circle cx="24" cy="140" r="6" fill="#6ED8C8" />
                <circle cx="165" cy="88" r="6" fill="#CBE5FF" />
                <circle cx="275" cy="36" r="7" fill="#FFDCBA" />
                <g>
                  <animateMotion
                    dur="6.2s"
                    repeatCount="indefinite"
                    rotate="auto"
                    path="M 24 140 Q 95 40, 165 88 T 275 36"
                  />
                  <polygon
                    points="10,0 -7,-6 -4,0 -7,6"
                    fill="#FFFFFF"
                    stroke="#006A60"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </g>
              </svg>

              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-2 rounded-2xl bg-[var(--m3-surface-lowest)]/95 text-[var(--m3-on-surface)] shadow-md border border-[var(--m3-outline-variant)]">
                <MapPin className="w-4 h-4 text-[var(--m3-primary)]" />
                <div>
                  <p className="text-xs font-bold leading-none">Jaipur, Rajasthan</p>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    5 Days · 24°C Clear
                  </p>
                </div>
              </div>

              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[var(--m3-surface-lowest)]/95 p-4 border border-[var(--m3-outline-variant)] shadow-lg space-y-2.5 text-[var(--m3-on-surface)]">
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
            </MotionTilt3DCard>
          </motion.div>
        </div>
      </section>

      {/* SCENIC KINETIC TRANSIT STRIP */}
      <MotionScenicTransitStrip />

      {/* LIVE INDIA ROUTE TICKER */}
      <DestinationMarqueeTicker />

      <ScrollRouteDivider label="01 · Route Engine" />

      {/* 1. HOW IT WORKS — Interactive Blueprint Pipeline */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 w-full space-y-8 overflow-x-hidden">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Chip label="4-Stage AI Architecture" size="small" color="secondary" />
                <TrackingCompassBuddy className="scale-80 sm:scale-100" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                How{" "}
                <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
                  Voyager AI
                </ScribbleText>{" "}
                <span className="font-editorial-serif italic font-semibold">Works</span>
              </h2>
              <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
                Tap each stage to see how raw travel dates transform into verified places,
                clustered routes, and three switchable ₹ budgets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden sm:flex items-center gap-4 px-4 py-2 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] text-xs">
                <div>
                  <span className="font-bold text-base text-[var(--m3-primary)] block leading-none">
                    <AnimatedStatCounter to={4} />
                  </span>
                  <span className="text-[10px] text-[var(--m3-on-surface-variant)]">AI Stages</span>
                </div>
                <div className="h-6 w-px bg-[var(--m3-outline-variant)]" />
                <div>
                  <span className="font-bold text-base text-[var(--m3-primary)] block leading-none">
                    <AnimatedStatCounter to={3} />
                  </span>
                  <span className="text-[10px] text-[var(--m3-on-surface-variant)]">₹ Budgets</span>
                </div>
                <div className="h-6 w-px bg-[var(--m3-outline-variant)]" />
                <div>
                  <span className="font-bold text-base text-[var(--m3-primary)] block leading-none">
                    <AnimatedStatCounter to={8} suffix="+" />
                  </span>
                  <span className="text-[10px] text-[var(--m3-on-surface-variant)]">India Hubs</span>
                </div>
              </div>
              <Button
                component={Link}
                href="/trips/new"
                variant="contained"
                endIcon={<ArrowRight className="w-4 h-4" />}
              >
                Start 6-Step Wizard
              </Button>
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Step Rail */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeStepIdx;
              return (
                <motion.button
                  key={item.step}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ type: "spring", stiffness: 200, damping: 24, delay: idx * 0.07 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveStepIdx(idx)}
                  className={`text-left rounded-[24px] p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${isActive
                    ? "bg-[var(--m3-primary-container)]/35 border-[var(--m3-primary)] shadow-md"
                    : "bg-[var(--m3-surface-low)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/50"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isActive
                        ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                        : "bg-[var(--m3-surface-container)] text-[var(--m3-primary)]"
                        }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--m3-primary)]">
                      {item.step}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-base text-[var(--m3-on-surface)]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Right: Morphing Stage Preview Console */}
          <ScrollReveal direction="right" className="lg:col-span-6 flex">
            <SpotlightHoverCard
              className="w-full rounded-[28px] border border-[var(--m3-outline-variant)] text-white p-6 sm:p-8 shadow-xl min-h-[290px]"
              style={{
                background:
                  "linear-gradient(135deg, color-mix(in srgb, var(--m3-primary) 30%, #0D1117) 0%, color-mix(in srgb, var(--m3-secondary) 22%, #0D1117) 100%)",
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeHowStep.step}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="px-3 py-1 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-bold">
                      Stage {activeHowStep.step} · {activeHowStep.previewTag}
                    </span>
                    <div className="flex gap-1.5">
                      {HOW_IT_WORKS.map((s, i) => (
                        <span
                          key={s.step}
                          className={`h-1.5 rounded-full transition-all ${i === activeStepIdx ? "w-6 bg-[var(--m3-primary-container)]" : "w-1.5 bg-white/25"
                            }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold">{activeHowStep.title}</h3>
                    <p className="text-sm text-white/75 leading-relaxed">
                      {activeHowStep.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {activeHowStep.previewItems.map((line, i) => (
                      <motion.div
                        key={line}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex items-center justify-between px-4 py-3 rounded-2xl bg-white/8 border border-white/12 text-sm"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <CheckCircle2 className="w-4 h-4 text-[var(--m3-primary-container)] shrink-0" />
                          {line}
                        </span>
                        <span className="text-[11px] font-mono text-white/85">READY</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="pt-6 mt-6 border-t border-white/12 flex items-center justify-between text-xs text-white/70">
                <span>Zero zig-zag routes · Verified JSON schema</span>
                <Link href="/trips/new" className="font-bold text-[var(--m3-primary-container)] hover:underline">
                  Try live wizard →
                </Link>
              </div>
            </SpotlightHoverCard>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. EXPLORE POPULAR DESTINATIONS — Full-Width Wheel + Editorial Mosaic + Postcard Folder */}
      <section className="section-defer bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-16 lg:py-20 overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <Chip label="Explore Across India" size="small" color="primary" />
                  <TrackingCameraBuddy className="scale-80 sm:scale-100" />
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                  <span className="font-editorial-serif italic font-semibold">Explore</span>{" "}
                  Popular{" "}
                  <ScribbleText variant="wavy" font="cursive" color="text-[var(--m3-tertiary)]" strokeColor="var(--m3-primary)" tilt="-rotate-1">
                    Destinations
                  </ScribbleText>
                </h2>
                <p className="text-[var(--m3-on-surface-variant)] max-w-xl">
                  Spin the interactive India wheel, peek inside spilled travel postcards, or pick
                  one of our editorial favorites below.
                </p>
              </div>
              <Button component={Link} href="/explore" variant="outlined" endIcon={<ArrowRight className="w-4 h-4" />}>
                View All Destinations
              </Button>
            </div>
          </ScrollReveal>

          {/* Full-width Discovery Wheel Stage */}
          <ScrollReveal direction="scale">
            <div className="rounded-[32px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] p-5 sm:p-8 shadow-sm">
              <IndiaDiscoveryWheel />
            </div>
          </ScrollReveal>

          {/* Asymmetric Editorial Mosaic + Interactive Postcard Scrapbook */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Editorial Asymmetric Photo Mosaic (1 Hero + 2 Stacked) */}
            <ScrollReveal direction="left" className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {editorialHighlights[0] && (
                <Link
                  href={`/trips/new?destination=${encodeURIComponent(`${editorialHighlights[0].name}, ${editorialHighlights[0].country}`)}`}
                  className="sm:row-span-2 group relative rounded-[26px] overflow-hidden min-h-[290px] border border-[var(--m3-outline-variant)] shadow-md"
                >
                  <img
                    src={editorialHighlights[0].imageUrl}
                    alt={editorialHighlights[0].name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-black/75 text-white text-[11px] font-bold">
                    {editorialHighlights[0].bestSeason} · {editorialHighlights[0].idealDays}D
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8BF5E4]">
                      {editorialHighlights[0].region}
                    </p>
                    <h3 className="text-2xl font-bold">{editorialHighlights[0].name}</h3>
                    <p className="text-xs text-white/80 line-clamp-2">
                      {editorialHighlights[0].tagline}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-2 text-xs font-bold text-[#8BF5E4]">
                      From ₹{editorialHighlights[0].budgetPerDayInr.low.toLocaleString("en-IN")}/day · Plan <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              )}

              {editorialHighlights.slice(1, 3).map((dest) => (
                <Link
                  key={dest.slug}
                  href={`/trips/new?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
                  className="group relative rounded-[26px] overflow-hidden min-h-[165px] border border-[var(--m3-outline-variant)] shadow-md"
                >
                  <img
                    src={dest.imageUrl}
                    alt={dest.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8BF5E4]">
                      {dest.region} · {dest.idealDays} Days
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold">{dest.name}</h3>
                      <span className="text-xs font-bold text-[#8BF5E4] shrink-0">
                        ₹{dest.budgetPerDayInr.low.toLocaleString("en-IN")}/d →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </ScrollReveal>

            {/* Interactive Spilling Postcard Folder */}
            <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6 flex">
              <TravelPostcardFolder />
            </ScrollReveal>
          </div>
        </div>
      </section>

      <ScrollRouteDivider label="02 · Live Radar" />

      {/* 3. SPATIAL RADAR ROUTE PREVIEW */}
      <SpatialTripShowcase />

      {/* 4. CREATOR BLUEPRINT THEATER */}
      <CreatorTripStories />

      <ScrollRouteDivider label="03 · Smart Budgets & Studio" />

      {/* 5. WHY PLAN WITH AI + INTERACTIVE 3-TIER BUDGET MORPH */}
      <section className="section-defer bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-16 lg:py-20 overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Generic Chat vs Voyager AI Matrix */}
          <ScrollReveal direction="left" className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Chip label="Why Plan With Voyager AI" size="small" color="primary" />
                <TrackingPlaneBuddy className="scale-80 sm:scale-100" />
              </div>
              <h2 className="text-3xl font-bold leading-snug">
                Built Like a{" "}
                <ScribbleText variant="oval" font="cursive" color="text-[var(--m3-primary)]" className="px-2">
                  Route Engine,
                </ScribbleText>{" "}
                <span className="font-editorial-serif italic font-semibold">Not a Chatbot</span>
              </h2>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Generic AI chats hallucinate hours and bounce across cities. Voyager AI grounds
                every day in Places, Routes, and Open-Meteo telemetry.
              </p>
            </div>

            <div className="space-y-3">
              {VS_COMPARISON.map((row, idx) => {
                const Icon = row.icon;
                return (
                  <motion.div
                    key={row.topic}
                    initial={{ opacity: 0, x: -18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ type: "spring", stiffness: 200, damping: 24, delay: idx * 0.06 }}
                    whileHover={{ x: 4 }}
                    className="rounded-2xl p-4 bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                      <Icon className="w-3.5 h-3.5" /> {row.topic}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-start gap-2 text-[var(--m3-on-surface-variant)]">
                        <X className="w-3.5 h-3.5 text-rose-500 mt-0.5 shrink-0" />
                        <span>{row.generic}</span>
                      </div>
                      <div className="flex items-start gap-2 font-semibold text-[var(--m3-on-surface)]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--m3-primary)] mt-0.5 shrink-0" />
                        <span>{row.voyager}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Right: Interactive 3-Tier Budget Morph Card */}
          <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <Chip label="Budget-Friendly & Flexible" size="small" color="secondary" />
              <h2 className="text-3xl font-bold leading-snug">
                Switch 3 Complete{" "}
                <ScribbleText variant="highlight" font="cursive" color="text-[var(--m3-primary)]" strokeColor="var(--m3-primary)">
                  ₹ Tiers
                </ScribbleText>{" "}
                <span className="font-editorial-serif italic font-semibold">Instantly</span>
              </h2>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Every trip builds Low, Medium, and High plans simultaneously—preview how stays,
                transport, and food adapt below.
              </p>
            </div>

            {/* Interactive Segmented Tier Switcher */}
            <div className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] w-full sm:w-auto">
              {BUDGET_TIERS.map((t) => {
                const active = t.id === activeTierId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTierId(t.id)}
                    className={`relative flex-1 sm:flex-initial px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${active
                      ? "text-[var(--m3-on-primary)]"
                      : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                      }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-budget-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[var(--m3-primary)] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{t.tier}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTier.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="rounded-[28px] p-6 bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] shadow-md space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span
                      className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-1.5"
                      style={{ backgroundColor: activeTier.accent }}
                    >
                      {activeTier.badge}
                    </span>
                    <h3 className="text-2xl font-bold">{activeTier.tier}</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[var(--m3-on-surface-variant)] block">
                      Typical India Estimate
                    </span>
                    <span className="text-lg font-bold text-[var(--m3-primary)]">
                      {activeTier.samplePerDay}
                    </span>
                  </div>
                </div>

                {/* Animated Spend Bar */}
                <div className="h-2.5 w-full rounded-full bg-[var(--m3-surface-container)] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: activeTier.barPct }}
                    transition={{ type: "spring", stiffness: 200, damping: 24 }}
                    className="h-full rounded-full bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--m3-on-surface-variant)]">
                  <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--m3-primary)]">
                      <Wallet className="w-3.5 h-3.5" /> Accommodation
                    </span>
                    <p className="text-xs leading-relaxed">{activeTier.stay}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--m3-primary)]">
                      <Route className="w-3.5 h-3.5" /> Transit
                    </span>
                    <p className="text-xs leading-relaxed">{activeTier.transit}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--m3-primary)]">
                      <Compass className="w-3.5 h-3.5" /> Dining
                    </span>
                    <p className="text-xs leading-relaxed">{activeTier.food}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--m3-primary)]">
                      <Sparkles className="w-3.5 h-3.5" /> Activities
                    </span>
                    <p className="text-xs leading-relaxed">{activeTier.activities}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </ScrollReveal>
        </div>
      </section>

      {/* 6. FEATURES & BENEFITS — Asymmetric Bento Workspace */}
      <section className="section-defer max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full space-y-8 overflow-x-hidden">
        <ScrollReveal>
          <div className="max-w-2xl space-y-2">
            <Chip label="Complete Workspace" size="small" color="primary" />
            <h2 className="text-3xl sm:text-4xl font-bold leading-snug">
              Everything Inside Every{" "}
              <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
                Trip Studio
              </ScribbleText>
            </h2>
          </div>
        </ScrollReveal>

        {/* Top 2 Wide Flagship Bento Tiles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <ScrollReveal direction="left" className="lg:col-span-7 flex">
            <MotionTilt3DCard maxTilt={3.5} className="w-full flex">
            <SpotlightHoverCard className="w-full rounded-[28px] p-6 sm:p-7 border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-primary-container)]/35 via-[var(--m3-surface-low)] to-[var(--m3-surface-lowest)] gap-5">
              <div className="space-y-2">
                <span className="w-11 h-11 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </span>
                <h3 className="text-xl font-bold">Interactive Maps, Flyover Replay & Hotel Pins</h3>
                <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-xl">
                  Numbered daily pins, real driving/scooty polylines via Google Routes, cinematic
                  animated Trip Flyover mode, plus custom booked-hotel nearby discovery.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["Numbered Day Pins", "Google Routes km", "Animated Trip Flyover", "Booked Hotel Nearby AI"].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </SpotlightHoverCard>
            </MotionTilt3DCard>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08} className="lg:col-span-5 flex">
            <MotionTilt3DCard maxTilt={3.5} className="w-full flex">
            <SpotlightHoverCard className="w-full rounded-[28px] p-6 sm:p-7 border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-secondary-container)]/35 via-[var(--m3-surface-low)] to-[var(--m3-surface-lowest)] gap-5">
              <div className="space-y-2">
                <span className="w-11 h-11 rounded-2xl bg-[var(--m3-secondary)] text-white flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </span>
                <h3 className="text-xl font-bold">Splitwise-Style Group Settlements & Charts</h3>
                <p className="text-sm text-[var(--m3-on-surface-variant)]">
                  Log hotel, cab, scooty, and meal expenses—split among 2, 3, or all travellers and
                  see who owes whom in ₹ alongside Recharts breakdowns.
                </p>
              </div>
              <div className="rounded-2xl p-3.5 bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] flex items-center justify-between text-xs font-semibold">
                <span>Scooty & Fuel Split (3 friends)</span>
                <span className="text-[var(--m3-primary)] font-bold">₹450 each · Settled</span>
              </div>
            </SpotlightHoverCard>
            </MotionTilt3DCard>
          </ScrollReveal>
        </div>

        {/* Lower 4 Compact Feature Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COMPACT_FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ type: "spring", stiffness: 200, damping: 24, delay: idx * 0.07 }}
                whileHover={{ y: -4 }}
                className="rounded-[22px] p-5 border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] space-y-2.5 hover:border-[var(--m3-primary)]/60 transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm">{f.title}</h3>
                <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 7. DEMO TESTIMONIALS — Editorial Quote Strip */}
      <section className="section-defer bg-[var(--m3-surface-low)] border-y border-[var(--m3-outline-variant)] py-16 overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <ScrollReveal>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold leading-snug">
                  <span className="font-editorial-serif italic font-semibold">Traveler</span>{" "}
                  <ScribbleText variant="wavy" font="cursive" color="text-[var(--m3-primary)]">
                    Stories
                  </ScribbleText>
                </h2>
                <p className="text-sm text-[var(--m3-on-surface-variant)]">
                  Illustrative demo testimonials showcasing real workflows inside Voyager AI.
                </p>
              </div>
              <Chip label="Demo Content (Illustrative)" size="small" variant="outlined" />
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DEMO_TESTIMONIALS.map((t, idx) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 22, rotate: idx === 0 ? -1.5 : idx === 2 ? 1.5 : 0 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                whileHover={{ y: -5 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ type: "spring", stiffness: 190, damping: 22, delay: idx * 0.08 }}
                className="rounded-[24px] p-6 bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2">
                  <span className="text-3xl font-serif leading-none text-[var(--m3-primary)]/60">
                    &ldquo;
                  </span>
                  <p className="text-sm leading-relaxed text-[var(--m3-on-surface)]">{t.quote}</p>
                </div>
                <div className="pt-3 border-t border-[var(--m3-outline-variant)] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-bold text-xs flex items-center justify-center shrink-0">
                    {t.initials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">{t.route}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="section-defer max-w-4xl mx-auto px-4 sm:px-6 py-16 lg:py-20 w-full space-y-6">
        <ScrollReveal>
            <div className="text-center space-y-2 flex flex-col items-center">
              <TrackingBackpackBuddy />
              <h2 className="text-3xl font-bold leading-snug">
                Frequently Asked{" "}
                <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]">
                  Questions
                </ScribbleText>
              </h2>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Transparency on how Voyager AI plans routes, handles APIs, and estimates budgets.
              </p>
            </div>
        </ScrollReveal>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <ScrollReveal key={item.q} delay={idx * 0.05}>
              <Accordion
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
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Date Range Picker Modal */}
      <Dialog
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        fullWidth
        maxWidth="md"
        disableScrollLock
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
