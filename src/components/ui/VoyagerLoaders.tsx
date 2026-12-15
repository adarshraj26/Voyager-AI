"use client";

import React from "react";
import { motion } from "framer-motion";
import { Compass, MapPin, Navigation, Sparkles } from "lucide-react";

export type LoaderVariant = "landing" | "workspace" | "dashboard" | "wizard" | "passport" | "auth";

interface VoyagerRouteLoaderProps {
  variant?: LoaderVariant;
  label?: string;
  sublabel?: string;
}

const DEFAULT_COPY: Record<LoaderVariant, { label: string; sublabel: string }> = {
  landing: {
    label: "Launching Voyager AI...",
    sublabel: "Warming up Gemini route clustering, India hubs & live weather",
  },
  workspace: {
    label: "Preparing your Trip Studio...",
    sublabel: "Syncing itinerary timeline, interactive map pins & ₹ budget breakdown",
  },
  dashboard: {
    label: "Loading Saved Trips...",
    sublabel: "Fetching your boarding passes, budgets & active travel plans",
  },
  wizard: {
    label: "Booting 6-Step AI Planner...",
    sublabel: "Loading curated India hubs, zone splitters & travel preferences",
  },
  passport: {
    label: "Opening Traveler Passport...",
    sublabel: "Retrieving your saved currency, language & default preferences",
  },
  auth: {
    label: "Preparing Voyager Portal...",
    sublabel: "Securing your session & travel workspace",
  },
};

function ShimmerBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-[var(--m3-surface-container)] ${className}`}
      aria-hidden="true"
    >
      <div className="absolute inset-y-0 left-0 w-1/2 animate-voyager-shimmer bg-gradient-to-r from-transparent via-white/25 dark:via-white/10 to-transparent" />
    </div>
  );
}

/** Animated orbital compass + curved SVG route tracer header used across loaders. */
function OrbitalBeaconHeader({
  label,
  sublabel,
}: {
  label: string;
  sublabel: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-surface-low)] via-[var(--m3-surface-lowest)] to-[var(--m3-primary-container)]/25 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Orbiting Compass Radar */}
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 64 64"
              className="absolute inset-0 w-full h-full animate-voyager-orbit"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="var(--m3-primary)"
                strokeWidth="2"
                strokeDasharray="10 8"
                strokeLinecap="round"
                opacity={0.75}
              />
            </svg>
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-md">
              <Compass className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--m3-primary)]">
              <Sparkles className="w-3 h-3" /> Voyager AI Engine
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--m3-on-surface)] truncate">
              {label}
            </h2>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">{sublabel}</p>
          </div>
        </div>

        {/* Mini Animated Route Progress Line */}
        <div className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] shrink-0">
          <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <div className="relative w-24 h-1.5 rounded-full bg-[var(--m3-surface-container)] overflow-hidden">
            <div className="absolute inset-y-0 left-0 w-1/2 rounded-full animate-voyager-shimmer bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)]" />
          </div>
          <Navigation className="w-3.5 h-3.5 text-[var(--m3-secondary)] rotate-45" />
        </div>
      </div>
    </div>
  );
}

/**
 * Unique, eye-catching Material 3 skeleton + animated beacon loaders tailored per route.
 */
export function VoyagerRouteLoader({
  variant = "workspace",
  label,
  sublabel,
}: VoyagerRouteLoaderProps) {
  const copy = DEFAULT_COPY[variant];
  const title = label ?? copy.label;
  const subtitle = sublabel ?? copy.sublabel;

  if (variant === "auth") {
    return (
      <div className="max-w-md w-full mx-auto py-8 px-4">
        <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-8 text-center space-y-5 shadow-lg">
          <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
            <motion.span
              animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
              className="absolute inset-1 rounded-full border-2 border-[var(--m3-primary)]"
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-md"
            >
              <Compass className="w-6 h-6" />
            </motion.div>
          </div>
          <div className="space-y-1.5">
            <p className="text-base font-bold text-[var(--m3-on-surface)]">{title}</p>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">{subtitle}</p>
          </div>
          <div className="space-y-2.5 pt-2">
            <ShimmerBar className="h-10 rounded-2xl w-full" />
            <ShimmerBar className="h-10 rounded-2xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full" role="status" aria-label={title}>
      <OrbitalBeaconHeader label={title} sublabel={subtitle} />

      {variant === "landing" && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <ShimmerBar className="h-7 w-64 rounded-full" />
              <ShimmerBar className="h-14 w-full max-w-xl rounded-2xl" />
              <ShimmerBar className="h-14 w-3/4 max-w-md rounded-2xl" />
              <ShimmerBar className="h-32 w-full rounded-[28px]" />
            </div>
            <div className="lg:col-span-5">
              <ShimmerBar className="h-[380px] sm:h-[430px] w-full rounded-[28px]" />
            </div>
          </div>
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3, 4].map((i) => (
              <ShimmerBar key={i} className="h-10 w-44 rounded-full shrink-0" />
            ))}
          </div>
        </div>
      )}

      {variant === "workspace" && (
        <div className="space-y-5">
          {/* Hero Banner Shimmer */}
          <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              <ShimmerBar className="h-6 w-24 rounded-full" />
              <ShimmerBar className="h-6 w-32 rounded-full" />
            </div>
            <ShimmerBar className="h-8 w-2/3 max-w-md rounded-2xl" />
            <ShimmerBar className="h-4 w-48 rounded-full" />
            <div className="flex flex-wrap gap-2 pt-2">
              <ShimmerBar className="h-9 w-32 rounded-full" />
              <ShimmerBar className="h-9 w-24 rounded-full" />
              <ShimmerBar className="h-9 w-28 rounded-full" />
            </div>
          </div>

          {/* 4 KPI Strip Shimmers */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-4 space-y-2"
              >
                <ShimmerBar className="h-3.5 w-24 rounded-full" />
                <ShimmerBar className="h-7 w-28 rounded-xl" />
                <ShimmerBar className="h-3 w-20 rounded-full" />
              </motion.div>
            ))}
          </div>

          {/* Tabs + 2 Timeline Cards Shimmer */}
          <div className="flex flex-wrap gap-2">
            {["w-24", "w-36", "w-24", "w-32", "w-28"].map((widthCls, idx) => (
              <ShimmerBar key={idx} className={`h-9 ${widthCls} rounded-full`} />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-[24px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <ShimmerBar className="h-5 w-28 rounded-full" />
                  <ShimmerBar className="h-5 w-16 rounded-full" />
                </div>
                <ShimmerBar className="h-6 w-3/4 rounded-xl" />
                <ShimmerBar className="h-14 w-full rounded-2xl" />
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === "dashboard" && (
        <div className="space-y-6">
          {/* Spotlight Boarding Pass Skeleton */}
          <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            <ShimmerBar className="lg:col-span-5 min-h-[200px]" />
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex gap-2">
                <ShimmerBar className="h-6 w-28 rounded-full" />
                <ShimmerBar className="h-6 w-24 rounded-full" />
              </div>
              <ShimmerBar className="h-7 w-3/4 rounded-xl" />
              <ShimmerBar className="h-4 w-1/2 rounded-full" />
              <div className="flex gap-2 pt-2">
                <ShimmerBar className="h-9 w-36 rounded-full" />
                <ShimmerBar className="h-9 w-24 rounded-full" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-[26px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] overflow-hidden"
              >
                <ShimmerBar className="h-44 w-full" />
                <div className="p-5 space-y-3">
                  <ShimmerBar className="h-5 w-3/4 rounded-lg" />
                  <ShimmerBar className="h-4 w-1/2 rounded-full" />
                  <div className="flex justify-between pt-2">
                    <ShimmerBar className="h-6 w-20 rounded-full" />
                    <ShimmerBar className="h-8 w-20 rounded-full" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {variant === "wizard" && (
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-5">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ShimmerBar key={i} className="h-8 rounded-full" />
              ))}
            </div>
          </div>
          <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-6 sm:p-8 space-y-5">
            <ShimmerBar className="h-7 w-72 rounded-xl" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ShimmerBar className="h-12 rounded-2xl" />
              <ShimmerBar className="h-12 rounded-2xl" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <ShimmerBar key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      )}

      {variant === "passport" && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[#003731] via-[#0B2D28] to-[#13293D] p-7 space-y-5">
            <div className="flex items-center gap-4">
              <ShimmerBar className="w-16 h-16 rounded-full" />
              <div className="space-y-2 flex-1">
                <ShimmerBar className="h-4 w-32 rounded-full" />
                <ShimmerBar className="h-7 w-52 rounded-xl" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <ShimmerBar className="h-7 w-24 rounded-full" />
              <ShimmerBar className="h-7 w-28 rounded-full" />
              <ShimmerBar className="h-7 w-24 rounded-full" />
            </div>
          </div>
          <div className="rounded-[26px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-6 space-y-4">
            <ShimmerBar className="h-6 w-48 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ShimmerBar className="h-12 rounded-2xl" />
              <ShimmerBar className="h-12 rounded-2xl" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SPLASH_LETTERS = ["V", "O", "Y", "A", "G", "E", "R", " ", "A", "I"];
const SPLASH_HUBS = [
  { city: "Delhi", x: 52, y: 22 },
  { city: "Jaipur", x: 40, y: 36 },
  { city: "Goa", x: 35, y: 66 },
  { city: "Munnar", x: 54, y: 84 },
];

/**
 * Eye-catching animated curtain splash loader for the Landing Page initial load.
 */
export function LandingSplashLoader({
  visible,
  onSkip,
}: {
  visible: boolean;
  onSkip: () => void;
}) {
  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        y: -24,
        scale: 1.015,
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
      }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#071513] via-[#0B221E] to-[#102B2B] text-white px-6 overflow-hidden will-change-transform ${
        visible ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="status"
      aria-label="Loading Voyager AI experience"
    >
      {/* Static Lightweight Radial Glow (zero blur-3xl repaint cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[520px] h-[520px] rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(110,216,200,0.22) 0%, transparent 65%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center space-y-7 max-w-md w-full">
        {/* Orbital Compass + Animated India Route Arc */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full animate-voyager-orbit"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(139,245,228,0.45)"
              strokeWidth="2"
              strokeDasharray="12 10"
              strokeLinecap="round"
            />
          </svg>
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-3 w-[104px] h-[104px]"
            aria-hidden="true"
          >
            <motion.polyline
              points={SPLASH_HUBS.map((h) => `${h.x},${h.y}`).join(" ")}
              fill="none"
              stroke="#6ED8C8"
              strokeWidth="2"
              strokeDasharray="3 3"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
            {SPLASH_HUBS.map((hub, idx) => (
              <motion.circle
                key={hub.city}
                cx={hub.x}
                cy={hub.y}
                r="3.2"
                fill="#FFDCBA"
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 * idx, duration: 0.3, ease: "easeOut" }}
              />
            ))}
          </svg>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6ED8C8] to-[#CBE5FF] text-[#04231F] flex items-center justify-center shadow-xl">
            <Compass className="w-6 h-6" />
          </div>
        </div>

        {/* Staggered Kinetic Brand Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-1 text-2xl sm:text-3xl font-extrabold tracking-[0.22em]">
            {SPLASH_LETTERS.map((ch, idx) => (
              <motion.span
                key={`${ch}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: idx * 0.03,
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={idx >= 8 ? "text-[#6ED8C8]" : "text-white"}
              >
                {ch === " " ? "\u00A0" : ch}
              </motion.span>
            ))}
          </div>
          <p className="text-xs text-[#8BF5E4]/85 font-medium tracking-wide">
            Gemini Route Engine · Google Maps · Open-Meteo Weather
          </p>
        </div>

        {/* GPU Transform Progress Bar (scaleX, zero layout repaint) */}
        <div className="w-full space-y-2.5">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "0% 50%" }}
              className="w-full h-full rounded-full bg-gradient-to-r from-[#6ED8C8] via-[#CBE5FF] to-[#FFDCBA] will-change-transform"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/65">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#6ED8C8]" /> Syncing India travel studio
            </span>
            <button
              type="button"
              onClick={onSkip}
              className="text-[#8BF5E4] hover:underline font-semibold cursor-pointer"
            >
              Skip →
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
