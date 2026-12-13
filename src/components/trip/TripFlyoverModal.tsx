"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  FastForward,
  MapPin,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { formatCurrency } from "@/lib/utilities/currency";
import type { SerializedTrip } from "@/types/trip";

interface FlyoverFrame {
  id: string;
  dayNumber: number;
  dayTitle: string;
  weatherNote: string | null;
  placeName: string;
  category: string;
  startTime: string;
  endTime: string;
  transportMode: string;
  description: string;
  address: string | null;
  cumulativeKm: number;
  cumulativeCost: number;
  x: number;
  y: number;
}

export function TripFlyoverModal({
  open,
  onClose,
  trip,
}: {
  open: boolean;
  onClose: () => void;
  trip: SerializedTrip;
}) {
  const frames = useMemo<FlyoverFrame[]>(() => {
    const activeDays = trip.days
      .filter((d) => d.budgetType === trip.selectedBudgetTier)
      .sort((a, b) => a.dayNumber - b.dayNumber);

    const flat = activeDays.flatMap((day) =>
      day.activities.map((act) => ({ day, act }))
    );

    const geoFrames = flat.filter(
      (f) => typeof f.act.latitude === "number" && typeof f.act.longitude === "number"
    );
    const useRealCoords = geoFrames.length >= 2;
    const minLat = useRealCoords
      ? Math.min(...geoFrames.map((f) => f.act.latitude as number))
      : 0;
    const maxLat = useRealCoords
      ? Math.max(...geoFrames.map((f) => f.act.latitude as number))
      : 1;
    const minLng = useRealCoords
      ? Math.min(...geoFrames.map((f) => f.act.longitude as number))
      : 0;
    const maxLng = useRealCoords
      ? Math.max(...geoFrames.map((f) => f.act.longitude as number))
      : 1;
    const latSpan = Math.max(0.01, maxLat - minLat);
    const lngSpan = Math.max(0.01, maxLng - minLng);

    let runningKm = 0;
    let runningCost = 0;
    const list: FlyoverFrame[] = [];

    for (let idx = 0; idx < flat.length; idx++) {
      const { day, act } = flat[idx];
      runningKm = Math.round((runningKm + (act.distanceFromPrevKm || 0)) * 10) / 10;
      runningCost += act.estimatedCost || 0;

      let x = 12 + (flat.length <= 1 ? 0.5 : idx / (flat.length - 1)) * 76;
      let y = 50 + Math.sin(idx * 1.15) * 28;
      if (
        useRealCoords &&
        typeof act.latitude === "number" &&
        typeof act.longitude === "number"
      ) {
        x = 12 + ((act.longitude - minLng) / lngSpan) * 76;
        y = 86 - ((act.latitude - minLat) / latSpan) * 72;
      }

      list.push({
        id: act.id,
        dayNumber: day.dayNumber,
        dayTitle: day.title,
        weatherNote: day.weatherNote,
        placeName: act.placeName,
        category: act.category,
        startTime: act.startTime,
        endTime: act.endTime,
        transportMode: act.transportMode,
        description: act.description,
        address: act.address,
        cumulativeKm: runningKm,
        cumulativeCost: runningCost,
        x,
        y,
      });
    }
    return list;
  }, [trip]);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fast, setFast] = useState(false);

  const safeIdx = Math.min(index, Math.max(0, frames.length - 1));
  const current = frames[safeIdx];

  useEffect(() => {
    if (!open || !playing || frames.length <= 1) return;
    const ms = fast ? 1400 : 2500;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1 >= frames.length ? 0 : prev + 1));
    }, ms);
    return () => window.clearInterval(timer);
  }, [open, playing, fast, frames.length]);

  const dayMarkers = useMemo(() => {
    const seen = new Map<number, number>();
    frames.forEach((f, idx) => {
      if (!seen.has(f.dayNumber)) seen.set(f.dayNumber, idx);
    });
    return Array.from(seen.entries());
  }, [frames]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <Sparkles className="w-5 h-5 text-[var(--m3-primary)]" />
          Trip Flyover · Animated Route Replay
        </span>
        <Chip
          size="small"
          color="primary"
          label={
            frames.length > 0
              ? `Stop ${safeIdx + 1} / ${frames.length} · Day ${current?.dayNumber}`
              : "No stops"
          }
        />
      </DialogTitle>

      <DialogContent className="space-y-4">
        {frames.length === 0 ? (
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            No itinerary stops available to replay yet.
          </p>
        ) : (
          <>
            {/* Day Chapter Scrubbers */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {dayMarkers.map(([dayNum, startIdx]) => {
                  const active = current?.dayNumber === dayNum;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => setIndex(startIdx)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                        active
                          ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]"
                          : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]"
                      }`}
                    >
                      Day {dayNum}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)]">
                  Distance: <strong className="text-[var(--m3-primary)]">{current.cumulativeKm} km</strong>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)]">
                  Running Spend:{" "}
                  <strong className="text-[var(--m3-primary)]">
                    {formatCurrency(current.cumulativeCost, trip.currency)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Cinema Stage: Route Map + Active Stop Story Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Animated SVG Map */}
              <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[#06221E] via-[#0B2D28] to-[#112233] min-h-[260px] p-4">
                <svg viewBox="0 0 100 100" className="w-full h-60 sm:h-72">
                  {/* Subtle grid */}
                  {[25, 50, 75].map((p) => (
                    <g key={p} opacity="0.16">
                      <line x1={p} y1="0" x2={p} y2="100" stroke="#8BF5E4" strokeWidth="0.3" />
                      <line x1="0" y1={p} x2="100" y2={p} stroke="#8BF5E4" strokeWidth="0.3" />
                    </g>
                  ))}

                  {/* Future dashed route */}
                  {frames.length > 1 && (
                    <polyline
                      points={frames.map((f) => `${f.x},${f.y}`).join(" ")}
                      fill="none"
                      stroke="rgba(139, 245, 228, 0.25)"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                  )}

                  {/* Active glowing traversed path */}
                  {safeIdx > 0 && (
                    <motion.polyline
                      points={frames
                        .slice(0, safeIdx + 1)
                        .map((f) => `${f.x},${f.y}`)
                        .join(" ")}
                      fill="none"
                      stroke="#6ED8C8"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0.7 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.45 }}
                    />
                  )}

                  {/* Stops */}
                  {frames.map((f, idx) => {
                    const visited = idx <= safeIdx;
                    const isCurrent = idx === safeIdx;
                    return (
                      <g
                        key={f.id}
                        onClick={() => setIndex(idx)}
                        className="cursor-pointer"
                      >
                        {isCurrent && (
                          <motion.circle
                            cx={f.x}
                            cy={f.y}
                            r="5.5"
                            fill="rgba(110, 216, 200, 0.35)"
                            animate={{ r: [4.2, 7.2, 4.2] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                          />
                        )}
                        <circle
                          cx={f.x}
                          cy={f.y}
                          r={isCurrent ? 3 : visited ? 2 : 1.5}
                          fill={isCurrent ? "#FFDCBA" : visited ? "#6ED8C8" : "rgba(255,255,255,0.35)"}
                        />
                      </g>
                    );
                  })}
                </svg>

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-white/85 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md">
                  <span className="truncate font-semibold">
                    {trip.destination} · {current.dayTitle}
                  </span>
                  {current.weatherNote && (
                    <span className="shrink-0 ml-2 text-[#8BF5E4] truncate max-w-[160px]">
                      {current.weatherNote}
                    </span>
                  )}
                </div>
              </div>

              {/* Animated Active Stop Details */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Chip
                        size="small"
                        color="primary"
                        label={`Day ${current.dayNumber} · ${current.category}`}
                      />
                      <span className="text-xs font-mono font-semibold text-[var(--m3-primary)] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {current.startTime}–{current.endTime}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold leading-snug">{current.placeName}</h3>

                    {current.address && (
                      <p className="text-xs text-[var(--m3-on-surface-variant)] flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 mt-0.5 text-[var(--m3-primary)] shrink-0" />
                        <span>{current.address}</span>
                      </p>
                    )}

                    <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                      {current.description}
                    </p>

                    <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex items-center gap-2 text-xs text-[var(--m3-on-surface-variant)]">
                      <Navigation className="w-3.5 h-3.5 text-[var(--m3-secondary)]" />
                      <span>Via {current.transportMode}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Playback Controls */}
                <div className="pt-4 mt-4 border-t border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setIndex((p) => (p - 1 + frames.length) % frames.length)}
                      sx={{ minWidth: 36, px: 1 }}
                      aria-label="Previous stop"
                    >
                      <SkipBack className="w-4 h-4" />
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => setPlaying((p) => !p)}
                      startIcon={playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    >
                      {playing ? "Pause" : "Play"}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setIndex((p) => (p + 1) % frames.length)}
                      sx={{ minWidth: 36, px: 1 }}
                      aria-label="Next stop"
                    >
                      <SkipForward className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="small"
                      variant={fast ? "contained" : "outlined"}
                      onClick={() => setFast((f) => !f)}
                      startIcon={<FastForward className="w-3.5 h-3.5" />}
                    >
                      {fast ? "1.8x" : "1x"}
                    </Button>
                    <Button
                      size="small"
                      variant="text"
                      onClick={() => {
                        setIndex(0);
                        setPlaying(true);
                      }}
                      sx={{ minWidth: 34 }}
                      aria-label="Restart flyover"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </DialogContent>
      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose}>Close Flyover</Button>
      </DialogActions>
    </Dialog>
  );
}
