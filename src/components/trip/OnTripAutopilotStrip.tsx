"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Coffee,
  Crosshair,
  ExternalLink,
  Fuel,
  Loader2,
  MapPin,
  Navigation,
  Pill,
  Radar,
  Sun,
} from "lucide-react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { MotionOrbitalBeacon } from "@/components/ui/MotionGraphics";
import type {
  SerializedAccommodation,
  SerializedItineraryDay,
  SerializedTrip,
} from "@/types/trip";

function parseTimeMinutes(hhmm: string): number {
  const m = hhmm.match(/^(\d{2}):(\d{2})/);
  if (!m) return 9 * 60;
  return Number(m[1]) * 60 + Number(m[2]);
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function OnTripAutopilotStrip({
  trip,
  days,
  accommodations,
}: {
  trip: SerializedTrip;
  days: SerializedItineraryDay[];
  accommodations: SerializedAccommodation[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [nowMin, setNowMin] = useState<number | null>(null);
  const [todayIso, setTodayIso] = useState<string | null>(null);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(days[0]?.dayNumber ?? 1);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setNowMin(now.getHours() * 60 + now.getMinutes());
      const iso = now.toISOString().slice(0, 10);
      setTodayIso(iso);
      const matched = days.find((d) => d.date.slice(0, 10) === iso);
      if (matched) setSelectedDayNum(matched.dayNumber);
    };
    const raf = window.requestAnimationFrame(updateClock);
    const timer = window.setInterval(updateClock, 60000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, [days]);

  const activeDay = useMemo(
    () => days.find((d) => d.dayNumber === selectedDayNum) ?? days[0],
    [days, selectedDayNum]
  );

  const scheduleStatus = useMemo(() => {
    if (!activeDay || nowMin === null) {
      return {
        label: "Ready to track",
        currentStop: activeDay?.activities[0] ?? null,
        nextStop: activeDay?.activities[1] ?? null,
        minsUntilNext: null as number | null,
      };
    }

    const sorted = [...activeDay.activities].sort(
      (a, b) => parseTimeMinutes(a.startTime) - parseTimeMinutes(b.startTime)
    );
    const currentStop =
      sorted.find(
        (a) => nowMin >= parseTimeMinutes(a.startTime) && nowMin <= parseTimeMinutes(a.endTime)
      ) ?? null;
    const nextStop =
      sorted.find((a) => parseTimeMinutes(a.startTime) > nowMin) ?? sorted[sorted.length - 1] ?? null;
    const minsUntilNext = nextStop
      ? Math.max(0, parseTimeMinutes(nextStop.startTime) - nowMin)
      : null;

    const label = currentStop
      ? `In progress: ${currentStop.placeName} (until ${currentStop.endTime})`
      : nextStop && minsUntilNext !== null && minsUntilNext > 0
        ? `Next up in ${minsUntilNext >= 60 ? `${Math.floor(minsUntilNext / 60)}h ${minsUntilNext % 60}m` : `${minsUntilNext} mins`}: ${nextStop.placeName}`
        : `All ${sorted.length} stops for Day ${activeDay.dayNumber} wrapped up`;

    return { label, currentStop, nextStop, minsUntilNext };
  }, [activeDay, nowMin]);

  // Typical Indian golden-hour sunset ~18:15 local
  const sunsetLabel = useMemo(() => {
    if (nowMin === null) return "Golden hour ~18:00";
    const sunsetMin = 18 * 60 + 15;
    const diff = sunsetMin - nowMin;
    if (diff > 0 && diff <= 240) {
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      return h > 0 ? `Sunset in ${h}h ${m}m (~18:15)` : `Golden Hour in ${m} mins!`;
    }
    return diff > 240 ? "Sunset ~18:15 IST" : "Evening / Night Hours";
  }, [nowMin]);

  const anchorCoords = useMemo(() => {
    if (gpsCoords) return { ...gpsCoords, source: "Live GPS" };
    const booked = accommodations.find(
      (a) => !a.isEstimatedPrice && typeof a.latitude === "number" && typeof a.longitude === "number"
    );
    if (booked?.latitude && booked?.longitude) {
      return { lat: booked.latitude, lng: booked.longitude, source: booked.name };
    }
    if (typeof trip.latitude === "number" && typeof trip.longitude === "number") {
      return { lat: trip.latitude, lng: trip.longitude, source: trip.destination };
    }
    return null;
  }, [gpsCoords, accommodations, trip.latitude, trip.longitude, trip.destination]);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      (err) => {
        setGpsError(
          err.message || "Location permission declined — using your destination anchor."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const makeNearbyMapUrl = (query: string) => {
    if (anchorCoords) {
      return `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${anchorCoords.lat},${anchorCoords.lng},15z`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${query} near ${trip.destination}`
    )}`;
  };

  const nextDistanceKm =
    gpsCoords &&
    scheduleStatus.nextStop &&
    typeof scheduleStatus.nextStop.latitude === "number" &&
    typeof scheduleStatus.nextStop.longitude === "number"
      ? haversineKm(
          gpsCoords.lat,
          gpsCoords.lng,
          scheduleStatus.nextStop.latitude,
          scheduleStatus.nextStop.longitude
        )
      : null;

  return (
    <Card className="no-print border-2 border-[var(--m3-primary-container)] bg-[var(--m3-surface-low)]">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <MotionOrbitalBeacon className="p-1 shrink-0">
              <span className="w-9 h-9 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                <Radar className="w-4.5 h-4.5" />
              </span>
            </MotionOrbitalBeacon>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--m3-primary)]">
                  I&apos;m Here Now · On-Trip Autopilot
                </span>
                <Chip
                  size="small"
                  icon={<Sun className="w-3 h-3" />}
                  label={sunsetLabel}
                  color="secondary"
                  variant="outlined"
                />
                {todayIso && activeDay?.date.slice(0, 10) === todayIso && (
                  <Chip size="small" label="Live Trip Day" color="primary" />
                )}
              </div>
              <p className="text-sm font-semibold text-[var(--m3-on-surface)] truncate mt-0.5">
                {scheduleStatus.label}
                {nextDistanceKm !== null ? ` · ${nextDistanceKm} km from your GPS` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="small"
              variant={gpsCoords ? "outlined" : "contained"}
              onClick={handleRequestGps}
              disabled={locating}
              startIcon={
                locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )
              }
            >
              {gpsCoords ? "GPS Synced" : locating ? "Locating..." : "Use Live GPS"}
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded ? "Hide Radar" : "Open Radar"}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="pt-3 border-t border-[var(--m3-outline-variant)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--m3-on-surface-variant)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                <span>
                  Radar anchor:{" "}
                  <strong className="text-[var(--m3-on-surface)]">
                    {anchorCoords ? anchorCoords.source : trip.destination}
                  </strong>
                </span>
                {gpsError && <span className="text-[var(--m3-error)]">({gpsError})</span>}
              </div>

              <TextField
                select
                size="small"
                label="Track Day"
                value={selectedDayNum}
                onChange={(e) => setSelectedDayNum(Number(e.target.value))}
                sx={{ minWidth: 130 }}
              >
                {days.map((d) => (
                  <MenuItem key={d.id} value={d.dayNumber}>
                    Day {d.dayNumber}
                  </MenuItem>
                ))}
              </TextField>
            </div>

            {/* 4 Instant Road Shortcuts */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                {
                  label: "Chai / Café within 1 km",
                  query: "chai tea cafe",
                  icon: Coffee,
                },
                {
                  label: "Nearest Fuel Pump",
                  query: "petrol fuel pump",
                  icon: Fuel,
                },
                {
                  label: "Clean Washroom Nearby",
                  query: "public washroom restroom",
                  icon: Navigation,
                },
                {
                  label: "Pharmacy / Medical Store",
                  query: "pharmacy chemist medical store",
                  icon: Pill,
                },
              ].map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <a
                    key={shortcut.label}
                    href={makeNearbyMapUrl(shortcut.query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)] border border-[var(--m3-outline-variant)] transition-colors flex items-center justify-between gap-2 text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                      <span>{shortcut.label}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  </a>
                );
              })}
            </div>

            {scheduleStatus.nextStop && (
              <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-[var(--m3-primary)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Up Next: {scheduleStatus.nextStop.placeName} ({scheduleStatus.nextStop.startTime}–
                    {scheduleStatus.nextStop.endTime})
                  </p>
                  <p className="text-[var(--m3-on-surface-variant)]">
                    {scheduleStatus.nextStop.hoursVerified && scheduleStatus.nextStop.openingHours
                      ? `Hours: ${scheduleStatus.nextStop.openingHours}`
                      : "Check live Google Maps Open Status before heading out."}
                  </p>
                </div>
                <Button
                  component="a"
                  href={
                    scheduleStatus.nextStop.googleMapsUrl ||
                    makeNearbyMapUrl(scheduleStatus.nextStop.placeName)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  size="small"
                  variant="outlined"
                  endIcon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  Live Open Status & Route
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
