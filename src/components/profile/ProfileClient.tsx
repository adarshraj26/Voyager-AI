"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Check,
  CheckCircle2,
  Compass,
  MapPin,
  Plane,
  RotateCw,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Stamp,
  User as UserIcon,
} from "lucide-react";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import { TrackingCompassBuddy } from "@/components/landing/PlayfulMotifs";
import {
  MotionFlightArcBanner,
  MotionOrbitalBeacon,
  MotionPageStage,
  MotionSkyBackdrop,
  MotionTilt3DCard,
} from "@/components/ui/MotionGraphics";
import { SharePassportModal } from "@/components/profile/SharePassportModal";
import {
  CURRENCIES,
  FOOD_PREFERENCES,
  INTEREST_OPTIONS,
  TRANSPORT_PREFERENCES,
  TRAVEL_PACES,
  type TravelPace,
} from "@/lib/validation/trip.schema";
import type { PassportStats } from "@/lib/utilities/passport";

interface ProfileData {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  preferredCurrency: string;
  preferredLanguage: string;
  defaultPreferences: {
    interests?: string[];
    pace?: TravelPace;
    transportPreference?: string;
    foodPreference?: string;
    visitedHubs?: string[];
    completedTripIds?: string[];
  } | null;
}

export function ProfileClient() {
  const { notify } = useNotification();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingHubs, setSavingHubs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stats, setStats] = useState<PassportStats | null>(null);
  const [passportSide, setPassportSide] = useState<"front" | "stamps">("front");
  const [shareOpen, setShareOpen] = useState(false);

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [language, setLanguage] = useState("en");
  const [interests, setInterests] = useState<string[]>(["Culture", "Food and restaurants"]);
  const [pace, setPace] = useState<TravelPace>("Balanced");
  const [transportPreference, setTransportPreference] = useState("Public transport");
  const [foodPreference, setFoodPreference] = useState("No preference");
  const [visitedHubs, setVisitedHubs] = useState<string[]>([]);
  const [completedTripIds, setCompletedTripIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/profile");
        const data = await res.json();
        if (!res.ok) {
          if (active) setError(data.error ?? "Unable to load profile");
          return;
        }
        if (active && data.user) {
          const u: ProfileData = data.user;
          setProfile(u);
          if (data.stats) setStats(data.stats);
          setName(u.name ?? "");
          setImage(u.image ?? "");
          setCurrency(u.preferredCurrency ?? "INR");
          setLanguage(u.preferredLanguage ?? "en");
          if (u.defaultPreferences) {
            setInterests(u.defaultPreferences.interests ?? ["Culture"]);
            setPace(u.defaultPreferences.pace ?? "Balanced");
            setTransportPreference(
              u.defaultPreferences.transportPreference ?? "Public transport"
            );
            setFoodPreference(u.defaultPreferences.foodPreference ?? "No preference");
            setVisitedHubs(u.defaultPreferences.visitedHubs ?? []);
            setCompletedTripIds(u.defaultPreferences.completedTripIds ?? []);
          }
        }
      } catch {
        if (active) setError("Failed to fetch profile.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const persistPassportTrackers = async (
    nextVisitedHubs: string[],
    nextCompletedTripIds: string[],
    toastMsg: string
  ) => {
    setSavingHubs(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultPreferences: {
            visitedHubs: nextVisitedHubs,
            completedTripIds: nextCompletedTripIds,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to update passport stamps", "error");
        return;
      }
      if (data.user) setProfile(data.user);
      if (data.stats) setStats(data.stats);
      notify(toastMsg, "success");
    } catch {
      notify("Network error updating passport stamps", "error");
    } finally {
      setSavingHubs(false);
    }
  };

  const toggleVisitedHub = (hubId: string, hubName: string) => {
    const exists = visitedHubs.includes(hubId);
    const next = exists ? visitedHubs.filter((id) => id !== hubId) : [...visitedHubs, hubId];
    setVisitedHubs(next);
    void persistPassportTrackers(
      next,
      completedTripIds,
      exists ? `Removed ${hubName} stamp` : `Stamped ${hubName} on your Passport!`
    );
  };

  const toggleTripCompleted = (tripId: string, tripTitle: string) => {
    const exists = completedTripIds.includes(tripId);
    const next = exists
      ? completedTripIds.filter((id) => id !== tripId)
      : [...completedTripIds, tripId];
    setCompletedTripIds(next);
    void persistPassportTrackers(
      visitedHubs,
      next,
      exists ? `Marked "${tripTitle}" as upcoming` : `Marked "${tripTitle}" Completed!`
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          image: image.trim() || null,
          preferredCurrency: currency,
          preferredLanguage: language,
          defaultPreferences: {
            interests,
            pace,
            transportPreference,
            foodPreference,
            visitedHubs,
            completedTripIds,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to save profile", "error");
        return;
      }
      setProfile(data.user);
      if (data.stats) setStats(data.stats);
      notify("Traveler Passport & defaults saved!", "success");
    } catch {
      notify("Network error saving profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <VoyagerRouteLoader variant="passport" />;
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Alert severity="warning">{error ?? "Profile unavailable."}</Alert>
        <Button component={Link} href="/dashboard" variant="contained">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const hubsPct = stats ? Math.round((stats.hubsVisitedCount / 12) * 100) : 0;

  return (
    <MotionPageStage>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* INTERACTIVE FLIPPABLE DIGITAL TRAVELER PASSPORT BOOKLET */}
        <MotionTilt3DCard maxTilt={3.5}>
          <div
            className="relative rounded-[30px] overflow-hidden border-2 text-white p-5 sm:p-7 shadow-2xl"
            style={{
              background:
                "linear-gradient(125deg, color-mix(in srgb, var(--m3-primary) 72%, #0D1117) 0%, color-mix(in srgb, var(--m3-secondary) 58%, #0D1117) 100%)",
              borderColor: "color-mix(in srgb, var(--m3-primary-container) 60%, transparent)",
            }}
          >
            <MotionSkyBackdrop density="subtle" />
            <MotionFlightArcBanner
              className="absolute right-4 top-2 w-56 sm:w-80 opacity-55"
              strokeColor="var(--m3-primary-container)"
              nodeColor="#FFFFFF"
            />

            {/* Top Action Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-white/15">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider">
                  <Award className="w-3.5 h-3.5 text-[#FFD99B]" />
                  {stats?.rankTitle ?? "Voyager"}
                </span>
                {stats && (
                  <span className="hidden sm:inline-flex text-[11px] font-mono text-white/75">
                    {stats.passportNumber} · Member since {stats.memberSince}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPassportSide((prev) => (prev === "front" ? "stamps" : "front"))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {passportSide === "front"
                    ? `Open Stamp Book (${stats?.stamps.length ?? 0})`
                    : "Front Cover"}
                </button>
                {stats && (
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-extrabold hover:opacity-95 shadow-sm transition-opacity cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share Passport
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {passportSide === "front" ? (
                <motion.div
                  key="front"
                  initial={{ opacity: 0, rotateY: -12 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: 12 }}
                  transition={{ duration: 0.28 }}
                  className="relative z-10 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-5">
                    <div className="flex items-center gap-4 min-w-0">
                      <MotionOrbitalBeacon className="p-1.5 shrink-0">
                        <Avatar
                          src={image || undefined}
                          sx={{
                            width: 74,
                            height: 74,
                            bgcolor: "var(--m3-primary-container)",
                            color: "var(--m3-on-primary-container)",
                            fontWeight: 800,
                            fontSize: "1.6rem",
                            border: "3px solid rgba(255, 255, 255, 0.75)",
                          }}
                        >
                          {(name || profile.email)[0]?.toUpperCase()}
                        </Avatar>
                      </MotionOrbitalBeacon>
                      <div className="min-w-0 space-y-1">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#8BF5E4] text-[10px] font-bold uppercase tracking-widest">
                          <Compass className="w-3 h-3" /> Digital Traveler Passport
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold truncate leading-snug">
                          <span className="font-editorial-serif italic font-semibold">
                            {name || "Voyager"}
                          </span>{" "}
                          <ScribbleText
                            variant="underline"
                            font="cursive"
                            color="text-[#8BF5E4]"
                            strokeColor="#6ED8C8"
                          >
                            Passport
                          </ScribbleText>
                        </h1>
                        <p className="text-xs text-white/80 truncate">
                          {stats?.personaTitle ?? profile.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <TrackingCompassBuddy className="hidden sm:inline-flex scale-90" />
                      <Button
                        component={Link}
                        href="/dashboard"
                        variant="outlined"
                        size="small"
                        sx={{
                          color: "#fff",
                          borderColor: "rgba(255,255,255,0.45)",
                          borderRadius: 9999,
                        }}
                      >
                        My Saved Trips
                      </Button>
                    </div>
                  </div>

                  {/* Live Passport Achievement Counters */}
                  {stats && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        {
                          label: "Trips Completed",
                          value: String(stats.tripsCompleted),
                          sub: `${stats.tripsUpcoming} upcoming`,
                        },
                        {
                          label: "Days Explored",
                          value: `${stats.totalDaysExplored}d`,
                          sub: `${stats.totalTripsPlanned} saved trips`,
                        },
                        {
                          label: "India Hubs",
                          value: `${stats.hubsVisitedCount}/12`,
                          sub: `${hubsPct}% conquered`,
                        },
                        {
                          label: "Route Mapped",
                          value: `${stats.totalDistanceKm} km`,
                          sub: `${stats.stamps.length} stamps`,
                        },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="p-3 rounded-2xl bg-black/25 border border-white/15 backdrop-blur-xs"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                            {kpi.label}
                          </p>
                          <p className="text-xl font-extrabold text-white mt-0.5">{kpi.value}</p>
                          <p className="text-[11px] text-[#8BF5E4] font-medium">{kpi.sub}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Preference Pills + MRZ Passport Barcode Footer */}
                  <div className="pt-3 border-t border-white/15 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <span className="px-2.5 py-1 rounded-full bg-white/12 font-semibold">
                        Currency: {currency}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white/12 font-semibold">
                        Pace: {pace}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white/12 font-semibold">
                        Transport: {transportPreference}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#6ED8C8]/20 text-[#8BF5E4] font-semibold inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Auto-applied to new trips
                      </span>
                    </div>
                    {stats && (
                      <p className="font-mono text-[11px] tracking-[0.14em] text-white/60 truncate">
                        {stats.mrzLine}
                      </p>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="stamps"
                  initial={{ opacity: 0, rotateY: 12 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: -12 }}
                  transition={{ duration: 0.28 }}
                  className="relative z-10 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#FFD99B] flex items-center gap-1.5">
                        <Stamp className="w-4 h-4" /> Collected Passport Visa &amp; Route Stamps
                      </p>
                      <p className="text-xs text-white/75">
                        Automatically minted when you plan trips or check off India hubs below.
                      </p>
                    </div>
                  </div>

                  {!stats || stats.stamps.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-black/25 border border-dashed border-white/25 text-center space-y-2">
                      <Stamp className="w-8 h-8 mx-auto text-[#8BF5E4] opacity-80" />
                      <p className="text-sm font-semibold">No passport stamps yet</p>
                      <p className="text-xs text-white/75">
                        Tick any India destination you&apos;ve visited below or plan a new AI trip to earn your first ink stamp!
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[290px] overflow-y-auto pr-1">
                      {stats.stamps.map((stamp, idx) => (
                        <motion.div
                          key={stamp.id}
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: "spring", stiffness: 260, damping: 20, delay: idx * 0.04 }}
                          style={{ rotate: `${stamp.rotationDeg * 0.45}deg` }}
                          className="p-3.5 rounded-2xl bg-black/30 border-2 border-dashed border-[#FFD99B]/75 flex flex-col justify-between gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#FFD99B] tracking-wider">
                              {stamp.code}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                stamp.status === "COMPLETED"
                                  ? "bg-emerald-400/20 text-emerald-200"
                                  : stamp.status === "MILESTONE"
                                    ? "bg-amber-400/20 text-amber-200"
                                    : "bg-sky-400/20 text-sky-200"
                              }`}
                            >
                              {stamp.status}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold tracking-wide text-white truncate">
                            {stamp.label}
                          </p>
                          <p className="text-[10px] font-mono text-white/70">
                            {stamp.subtitle} · {stamp.dateLabel}
                          </p>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MotionTilt3DCard>

        {/* INDIA HUBS CONQUERED & COMPLETED TRIPS TRACKER */}
        {stats && (
          <Card className="border border-[var(--m3-outline-variant)]">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[var(--m3-primary)]" />
                    <h2 className="text-base font-bold">India Hubs Conquered Tracker</h2>
                    <Chip
                      size="small"
                      label={`${stats.hubsVisitedCount} / 12 Visited (${hubsPct}%)`}
                      color="primary"
                    />
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                    Tap any hub you&apos;ve already visited to stamp your Passport, or click Plan to create a new trip there.
                  </p>
                </div>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Share2 className="w-3.5 h-3.5" />}
                  onClick={() => setShareOpen(true)}
                >
                  Export Social Card
                </Button>
              </div>

              {/* Animated Progress Track */}
              <div className="h-2.5 w-full rounded-full bg-[var(--m3-surface-container)] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, hubsPct)}%` }}
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                />
              </div>

              {/* 12 Classic India Hubs Interactive Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {stats.hubProgress.map((hub) => {
                  const isVisited = hub.state === "VISITED";
                  const isUpcoming = hub.state === "UPCOMING";
                  return (
                    <div
                      key={hub.id}
                      className={`p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
                        isVisited
                          ? "bg-[var(--m3-primary-container)]/35 border-[var(--m3-primary)]"
                          : isUpcoming
                            ? "bg-[var(--m3-secondary-container)]/25 border-[var(--m3-secondary)]/60"
                            : "bg-[var(--m3-surface-low)] border-[var(--m3-outline-variant)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold text-[var(--m3-primary)]">
                            {hub.code} · {hub.region}
                          </span>
                          <p className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                            {hub.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={savingHubs}
                          onClick={() => toggleVisitedHub(hub.id, hub.name)}
                          title={isVisited ? "Unmark visited" : "Mark visited & mint stamp"}
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isVisited
                              ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                              : "bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface-variant)] hover:border-[var(--m3-primary)]"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[var(--m3-outline-variant)]/50 text-[10px]">
                        <span className="font-semibold text-[var(--m3-on-surface-variant)]">
                          {isVisited ? "Stamped ✓" : isUpcoming ? "Upcoming" : "Bucket List"}
                        </span>
                        <Link
                          href={`/trips/new?destination=${encodeURIComponent(`${hub.name}, India`)}`}
                          className="font-bold text-[var(--m3-primary)] hover:underline inline-flex items-center gap-0.5"
                        >
                          <Plane className="w-2.5 h-2.5" /> Plan
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Saved Trips Completion Toggle Strip */}
              {stats.tripsSummary.length > 0 && (
                <div className="pt-3 border-t border-[var(--m3-outline-variant)] space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                    Your Voyager AI Trips (Toggle Completed Status)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {stats.tripsSummary.map((t) => (
                      <Chip
                        key={t.id}
                        size="small"
                        clickable
                        disabled={savingHubs}
                        icon={t.isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Compass className="w-3.5 h-3.5" />}
                        label={`${t.destination.split(",")[0]} (${t.totalDays}d) · ${t.isCompleted ? "Completed" : "Upcoming"}`}
                        color={t.isCompleted ? "primary" : "default"}
                        variant={t.isCompleted ? "filled" : "outlined"}
                        onClick={() => toggleTripCompleted(t.id, t.title)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* PREFERENCES & TRAVEL DNA FORM */}
        <form onSubmit={handleSave} className="space-y-6">
          <Card className="border border-[var(--m3-outline-variant)]">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 font-bold text-base">
                <UserIcon className="w-4 h-4 text-[var(--m3-primary)]" /> Identity &amp; Locale
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextField
                  fullWidth
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <TextField
                  fullWidth
                  label="Profile Image URL"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://..."
                />
                <TextField
                  select
                  fullWidth
                  label="Preferred Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <MenuItem key={c.code} value={c.code}>
                      {c.code} — {c.name} ({c.symbol})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Preferred Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <MenuItem value="en">English</MenuItem>
                  <MenuItem value="es">Español</MenuItem>
                  <MenuItem value="fr">Français</MenuItem>
                  <MenuItem value="de">Deutsch</MenuItem>
                  <MenuItem value="ja">日本語</MenuItem>
                  <MenuItem value="hi">हिन्दी</MenuItem>
                </TextField>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[var(--m3-outline-variant)]">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--m3-primary)]" />
                <div>
                  <h2 className="text-base font-bold">Default Travel DNA</h2>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    Pre-fills future trips in the Smart Trip Creation wizard.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <TextField
                  select
                  fullWidth
                  label="Travel Pace"
                  value={pace}
                  onChange={(e) => setPace(e.target.value as TravelPace)}
                >
                  {TRAVEL_PACES.map((p) => (
                    <MenuItem key={p} value={p}>
                      {p}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Transport"
                  value={transportPreference}
                  onChange={(e) => setTransportPreference(e.target.value)}
                >
                  {TRANSPORT_PREFERENCES.map((t) => (
                    <MenuItem key={t} value={t}>
                      {t}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Dietary Preference"
                  value={foodPreference}
                  onChange={(e) => setFoodPreference(e.target.value)}
                >
                  {FOOD_PREFERENCES.map((f) => (
                    <MenuItem key={f} value={f}>
                      {f}
                    </MenuItem>
                  ))}
                </TextField>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                  Default Interests
                </span>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => {
                    const active = interests.includes(interest);
                    return (
                      <Chip
                        key={interest}
                        label={interest}
                        clickable
                        size="small"
                        color={active ? "primary" : "default"}
                        variant={active ? "filled" : "outlined"}
                        onClick={() => toggleInterest(interest)}
                      />
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={saving}
              startIcon={<Save className="w-4 h-4" />}
              sx={{ borderRadius: 9999, px: 4 }}
            >
              {saving ? "Saving..." : "Save Traveler Passport"}
            </Button>
          </div>
        </form>

        {stats && (
          <SharePassportModal
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            travelerName={name || profile.name || "Voyager"}
            stats={stats}
          />
        )}
      </div>
    </MotionPageStage>
  );
}
