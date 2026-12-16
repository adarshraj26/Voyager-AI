"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Compass, Filter, MapPin, Sparkles } from "lucide-react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { INTEREST_OPTIONS } from "@/lib/validation/trip.schema";
import { recommendDestinations } from "@/lib/utilities/destinations";
import { CreatorTripStories } from "@/components/landing/TravelInspirationHubs";
import { TrackingCompassBuddy } from "@/components/landing/PlayfulMotifs";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import {
  MotionFlightArcBanner,
  MotionPageStage,
  MotionSkyBackdrop,
  MotionStaggerGrid,
  MotionStaggerItem,
  MotionTilt3DCard,
} from "@/components/ui/MotionGraphics";

export function ExploreClient() {
  const [budgetLevel, setBudgetLevel] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [days, setDays] = useState<number>(5);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const results = useMemo(() => {
    const ranked = recommendDestinations({
      budgetLevel,
      days,
      interests: selectedInterests,
    });
    if (!search.trim()) return ranked;
    const q = search.toLowerCase();
    return ranked.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q)
    );
  }, [budgetLevel, days, selectedInterests, search]);

  return (
    <MotionPageStage className="space-y-8">
      <div className="relative rounded-[28px] p-5 sm:p-7 border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-surface-low)] via-[var(--m3-surface-lowest)] to-[var(--m3-primary-container)]/25 overflow-hidden flex flex-wrap items-center justify-between gap-4">
        <MotionSkyBackdrop density="subtle" />
        <MotionFlightArcBanner className="absolute right-0 bottom-0 w-72 sm:w-96 opacity-55" />
        <div className="relative z-10 space-y-2">
          <Chip icon={<Sparkles className="w-3.5 h-3.5" />} label="Smart Destination Recommender" color="primary" size="small" />
          <h1 className="text-3xl sm:text-4xl font-bold leading-snug">
            <span className="font-editorial-serif italic font-semibold">Explore</span>{" "}
            Curated{" "}
            <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
              Destinations
            </ScribbleText>
          </h1>
          <p className="text-[var(--m3-on-surface-variant)] max-w-2xl">
            Filter destinations by your budget tier, trip duration, and travel interests—then launch a
            complete AI itinerary in one click.
          </p>
        </div>
        <TrackingCompassBuddy className="relative z-10 shrink-0 scale-90 sm:scale-100" />
      </div>

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <TextField
              label="Search destination or region"
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rajasthan, Kerala, Goa, Himalayas..."
            />
            <TextField
              select
              label="Preferred Budget"
              size="small"
              value={budgetLevel}
              onChange={(e) => setBudgetLevel(e.target.value as "LOW" | "MEDIUM" | "HIGH")}
            >
              <MenuItem value="LOW">Low Budget</MenuItem>
              <MenuItem value="MEDIUM">Medium Budget</MenuItem>
              <MenuItem value="HIGH">High Budget</MenuItem>
            </TextField>
            <TextField
              select
              label="Ideal Duration"
              size="small"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              {[3, 4, 5, 6, 7, 10].map((d) => (
                <MenuItem key={d} value={d}>
                  {d} Days
                </MenuItem>
              ))}
            </TextField>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              <Filter className="w-3.5 h-3.5" /> Match by Interests:
            </div>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.slice(0, 10).map((interest) => {
                const active = selectedInterests.includes(interest);
                return (
                  <motion.div key={interest} whileTap={{ scale: 0.93 }} whileHover={{ y: -1 }}>
                    <Chip
                      label={interest}
                      size="small"
                      clickable
                      color={active ? "primary" : "default"}
                      variant={active ? "filled" : "outlined"}
                      onClick={() => toggleInterest(interest)}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.map((dest) => {
          const perDay =
            budgetLevel === "LOW"
              ? dest.budgetPerDayInr.low
              : budgetLevel === "HIGH"
                ? dest.budgetPerDayInr.high
                : dest.budgetPerDayInr.medium;
          return (
            <MotionStaggerItem key={dest.slug} className="flex">
              <MotionTilt3DCard maxTilt={4} className="w-full flex">
              <Card className="w-full overflow-hidden flex flex-col justify-between group border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] hover:shadow-lg transition-all">
                <div>
                  <div className="relative h-48 bg-[var(--m3-surface-container)] overflow-hidden">
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/65 text-white">
                    {dest.region} · Best {dest.bestSeason}
                  </span>
                </div>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">{dest.name}</h2>
                      <p className="text-xs text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> {dest.country}
                      </p>
                    </div>
                    <Chip size="small" label={`~${dest.idealDays}d`} />
                  </div>
                  <p className="text-sm text-[var(--m3-on-surface-variant)]">{dest.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {dest.interests.slice(0, 3).map((tag) => (
                      <Chip key={tag} size="small" label={tag} variant="outlined" />
                    ))}
                  </div>
                </CardContent>
              </div>
              <div className="px-5 pb-5 flex items-center justify-between border-t border-[var(--m3-outline-variant)] pt-4">
                <div className="text-xs">
                  <span className="text-[var(--m3-on-surface-variant)]">Est. {budgetLevel.toLowerCase()} daily: </span>
                  <strong className="text-sm text-[var(--m3-primary)]">
                    ₹{perDay.toLocaleString("en-IN")}/day
                  </strong>
                </div>
                <Button
                  component={Link}
                  href={`/trips/new?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}&budgetTier=${budgetLevel}`}
                  variant="contained"
                  size="small"
                  startIcon={<Compass className="w-4 h-4" />}
                >
                  Plan Trip
                </Button>
              </div>
            </Card>
            </MotionTilt3DCard>
            </MotionStaggerItem>
          );
        })}
      </MotionStaggerGrid>

      <CreatorTripStories />
    </MotionPageStage>
  );
}
