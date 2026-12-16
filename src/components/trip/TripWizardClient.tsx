"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { TravelRangeCalendar } from "@/components/ui/TravelRangeCalendar";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import {
  MotionFlightArcBanner,
  MotionPageStage,
  MotionSkyBackdrop,
} from "@/components/ui/MotionGraphics";
import {
  BUDGET_TIERS,
  CURRENCIES,
  FOOD_PREFERENCES,
  INTERCITY_TRAVEL_MODES,
  INTEREST_OPTIONS,
  TRANSPORT_PREFERENCES,
  TRAVEL_PACES,
  TRIP_TYPES,
  getSuggestedStartingZones,
  validateDateRange,
  type BudgetTierType,
  type DestinationItem,
  type TravelPace,
  type TripType,
} from "@/lib/validation/trip.schema";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";

const STEPS = [
  "Destination",
  "Travel Dates",
  "Travellers",
  "Budget",
  "Preferences",
  "Review",
];

const BUDGET_CARDS: Array<{
  tier: BudgetTierType;
  title: string;
  subtitle: string;
  bullets: string[];
}> = [
  {
    tier: "LOW",
    title: "Low Budget",
    subtitle: "Smart & cost-efficient exploration",
    bullets: [
      "Budget hotels, hostels & affordable stays",
      "Public transportation & walkable clusters",
      "Local eateries & street food",
      "Free or low-cost landmarks & parks",
    ],
  },
  {
    tier: "MEDIUM",
    title: "Medium Budget",
    subtitle: "Balanced comfort and curated value",
    bullets: [
      "Comfortable 3–4 star or boutique hotels",
      "Mix of public transit & convenient taxis",
      "Popular neighborhood restaurants",
      "Paid top attractions & experiences",
    ],
  },
  {
    tier: "HIGH",
    title: "High Budget",
    subtitle: "Premium stays & effortless luxury",
    bullets: [
      "Premium hotels, resorts & suites",
      "Private transportation & direct transfers",
      "Fine dining & signature culinary experiences",
      "VIP passes & private guided tours",
    ],
  },
];

interface GenerationStage {
  step: number;
  label: string;
  detail?: string;
}

export function TripWizardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useNotification();

  const today = new Date();
  const initialStart =
    searchParams.get("startDate") ||
    new Date(today.getTime() + 14 * 86400000).toISOString().slice(0, 10);
  const initialEnd =
    searchParams.get("endDate") ||
    new Date(today.getTime() + 18 * 86400000).toISOString().slice(0, 10);
  const initialDest = searchParams.get("destination") || "";
  const initialTravelers = Math.max(1, Number(searchParams.get("travelers") || 2));
  const initialTier = (searchParams.get("budgetTier") as BudgetTierType) || "MEDIUM";
  const initialVibe = searchParams.get("vibe") || "";
  const vibeLower = initialVibe.toLowerCase();

  const [activeStep, setActiveStep] = useState(0);

  // Step 1: Source, Intercity Mode, Destination(s) & First Zone
  const [originCity, setOriginCity] = useState("");
  const [arrivalTransportMode, setArrivalTransportMode] = useState<string>("Train (IRCTC)");
  const [startingZone, setStartingZone] = useState("");
  const [zoneNightsBreakdown, setZoneNightsBreakdown] = useState<
    Array<{ zone: string; nights: number }>
  >([]);
  const [customZoneInput, setCustomZoneInput] = useState("");
  const [searchQuery, setSearchQuery] = useState(initialDest);
  const [suggestions, setSuggestions] = useState<
    Array<{
      placeId: string;
      name: string;
      formattedAddress: string;
      latitude: number;
      longitude: number;
      photoUrl?: string;
      source: string;
    }>
  >([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [destinations, setDestinations] = useState<DestinationItem[]>(() =>
    initialDest
      ? [
          {
            name: initialDest,
            formattedAddress: initialDest,
          },
        ]
      : []
  );

  // Step 2: Dates
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);

  // Step 3: Travellers
  const [adults, setAdults] = useState(initialTravelers);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [tripType, setTripType] = useState<TripType>(
    initialTravelers === 1 ? "solo" : "couple"
  );

  // Step 4: Budget
  const [selectedBudgetTier, setSelectedBudgetTier] = useState<BudgetTierType>(
    BUDGET_TIERS.includes(initialTier) ? initialTier : "MEDIUM"
  );
  const [customBudget, setCustomBudget] = useState<string>("");
  const [currency, setCurrency] = useState("INR");

  // Step 5: Preferences
  const [interests, setInterests] = useState<string[]>([
    "Culture",
    "Food and restaurants",
    "Historical places",
  ]);
  const [pace, setPace] = useState<TravelPace>(
    vibeLower.includes("slow") || vibeLower.includes("relaxed") || vibeLower.includes("calm")
      ? "Relaxed"
      : "Balanced"
  );
  const [transportPreference, setTransportPreference] = useState(
    vibeLower.includes("scooty") || vibeLower.includes("bike")
      ? "Rental bike / Scooty"
      : "Public transport"
  );
  const [foodPreference, setFoodPreference] = useState(
    vibeLower.includes("vegetarian") ? "Vegetarian" : "No preference"
  );
  const [accommodationPreference, setAccommodationPreference] = useState("");
  const [accessibilityRequirements, setAccessibilityRequirements] = useState("");
  const [placesToAvoid, setPlacesToAvoid] = useState("");
  const [specialRequests, setSpecialRequests] = useState(initialVibe);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [stages, setStages] = useState<GenerationStage[]>([]);

  // Load user's saved default preferences if signed in
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.user) return;
        if (data.user.preferredCurrency) setCurrency(data.user.preferredCurrency);
        const defs = data.user.defaultPreferences;
        if (defs) {
          if (Array.isArray(defs.interests) && defs.interests.length > 0) {
            setInterests(defs.interests);
          }
          if (defs.pace) setPace(defs.pace);
          if (defs.transportPreference) setTransportPreference(defs.transportPreference);
          if (defs.foodPreference) setFoodPreference(defs.foodPreference);
        }
      })
      .catch(() => {});
  }, []);

  // Debounced destination autocomplete
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSuggestions(data.suggestions ?? []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const dateValidation = useMemo(
    () => validateDateRange(startDate, endDate),
    [startDate, endDate]
  );

  const primaryDestination = destinations[0];

  const matchedCurated = useMemo(() => {
    const name = primaryDestination?.name?.toLowerCase() ?? "";
    if (!name) return null;
    return (
      CURATED_DESTINATIONS.find(
        (d) => name.includes(d.name.toLowerCase()) || name.includes(d.country.toLowerCase())
      ) ?? null
    );
  }, [primaryDestination]);

  const addDestination = (item: DestinationItem) => {
    setDestinations((prev) => {
      if (prev.some((d) => d.name.toLowerCase() === item.name.toLowerCase())) {
        return prev;
      }
      return [...prev, item];
    });
    setSearchQuery("");
    setSuggestions([]);
  };

  const removeDestination = (idx: number) => {
    setDestinations((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const canAdvance = () => {
    if (activeStep === 0) {
      return destinations.length > 0 || searchQuery.trim().length >= 2;
    }
    if (activeStep === 1) {
      return dateValidation.valid;
    }
    if (activeStep === 2) {
      return adults >= 1;
    }
    return true;
  };

  const handleNext = () => {
    if (activeStep === 0 && destinations.length === 0 && searchQuery.trim().length >= 2) {
      addDestination({ name: searchQuery.trim(), formattedAddress: searchQuery.trim() });
    }
    if (!canAdvance()) return;
    setActiveStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleGenerateTrip = async () => {
    const finalDestinations =
      destinations.length > 0
        ? destinations
        : [{ name: searchQuery.trim(), formattedAddress: searchQuery.trim() }];

    if (finalDestinations.length === 0 || !finalDestinations[0].name) {
      notify("Please select a destination first.", "warning");
      setActiveStep(0);
      return;
    }

    setGenerating(true);
    setGenError(null);
    setStages([]);

    try {
      const payload = {
        destination: finalDestinations.map((d) => d.name).join(" & "),
        destinations: finalDestinations,
        country: finalDestinations[0].country,
        latitude: finalDestinations[0].latitude,
        longitude: finalDestinations[0].longitude,
        coverImage: finalDestinations[0].photoUrl || matchedCurated?.imageUrl,
        startDate,
        endDate,
        adults,
        children,
        infants,
        tripType,
        selectedBudgetTier,
        customBudget: customBudget.trim() ? Number(customBudget) : null,
        currency,
        preferences: {
          originCity: originCity.trim(),
          arrivalTransportMode,
          startingZone: (startingZone.trim() || zoneNightsBreakdown[0]?.zone || ""),
          zoneNightsBreakdown,
          interests: interests.length > 0 ? interests : ["Culture", "Food and restaurants"],
          pace,
          transportPreference,
          foodPreference,
          accommodationPreference,
          accessibilityRequirements,
          placesToAvoid,
          specialRequests,
        },
      };

      const res = await fetch("/api/trips/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setGenError(errData.error ?? `Request failed (${res.status})`);
        setGenerating(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setGenError("Streaming response unavailable.");
        setGenerating(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === "progress") {
            setStages((prev) => {
              const filtered = prev.filter((s) => s.step !== event.step);
              return [
                ...filtered,
                { step: event.step, label: event.label, detail: event.detail },
              ];
            });
          } else if (event.type === "error") {
            setGenError(event.error ?? "Generation failed.");
            setGenerating(false);
            return;
          } else if (event.type === "complete" && event.tripId) {
            notify("Your 3-tier AI itinerary is ready!", "success");
            router.push(`/trips/${event.tripId}`);
            return;
          }
        }
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Failed to generate trip.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <MotionPageStage className="max-w-4xl mx-auto space-y-6">
      <div className="relative rounded-[28px] p-5 sm:p-6 border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-surface-low)] via-[var(--m3-surface-lowest)] to-[var(--m3-primary-container)]/20 overflow-hidden space-y-2">
        <MotionSkyBackdrop density="subtle" />
        <MotionFlightArcBanner className="hidden sm:block absolute right-4 bottom-0 w-72 opacity-50" />
        <div className="relative z-10 space-y-2">
          <Chip
            icon={<Sparkles className="w-3.5 h-3.5" />}
            label="Smart Trip Creation Wizard"
            color="primary"
            size="small"
          />
          <h1 className="text-3xl sm:text-4xl font-bold leading-snug">
            <span className="font-editorial-serif italic font-semibold">Plan Your</span>{" "}
            <ScribbleText variant="wavy" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
              AI Trip
            </ScribbleText>
          </h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-2xl">
            Complete the 6 steps below to generate Low, Medium, and High budget itineraries with
            verified places, routes, and weather.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {/* Compact mobile step indicator */}
          <div className="sm:hidden space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--m3-primary)]">
                Step {activeStep + 1} of {STEPS.length}
              </span>
              <span className="text-[var(--m3-on-surface)]">{STEPS[activeStep]}</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5" aria-label="Wizard progress">
              {STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => idx <= activeStep && setActiveStep(idx)}
                  disabled={idx > activeStep}
                  title={label}
                  className={`relative h-2 rounded-full overflow-hidden transition-colors ${
                    idx <= activeStep
                      ? "bg-[var(--m3-primary)]"
                      : "bg-[var(--m3-outline-variant)]"
                  }`}
                >
                  {idx === activeStep && (
                    <motion.span
                      layoutId="wizard-active-step-glow"
                      transition={{ type: "spring", stiffness: 340, damping: 28 }}
                      className="absolute inset-0 bg-white/35"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden sm:block space-y-3">
            <Stepper activeStep={activeStep} alternativeLabel>
              {STEPS.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
            <div className="relative h-1.5 w-full rounded-full bg-[var(--m3-surface-container)] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)]"
                initial={false}
                animate={{ width: `${Math.round(((activeStep + 1) / STEPS.length) * 100)}%` }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {generating ? (
        <div className="rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[#0B1715] via-[#0F2420] to-[#132E29] text-white p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                <motion.span
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                  className="absolute inset-1 rounded-full border-2 border-[#6ED8C8]"
                />
                <motion.svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                  aria-hidden="true"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke="#6ED8C8"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                    strokeLinecap="round"
                  />
                </motion.svg>
                <div className="w-10 h-10 rounded-2xl bg-[#6ED8C8] text-[#04231F] flex items-center justify-center shadow-md">
                  <Compass className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8BF5E4]">
                  <Sparkles className="w-3.5 h-3.5" /> Live AI Route Forge
                </div>
                <h2 className="text-xl sm:text-2xl font-bold">Crafting Your Personalized Trip</h2>
                <p className="text-xs sm:text-sm text-white/75">
                  Real-time pipeline telemetry — each step updates only when verified by backend APIs.
                </p>
              </div>
            </div>

            <span className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#8BF5E4]">
              {primaryDestination?.name ?? (searchQuery.trim() || "India Trip")} ·{" "}
              {dateValidation.days || 1} Days
            </span>
          </div>

          <div className="relative h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              animate={{ x: ["-100%", "150%"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-[#6ED8C8] via-[#8BF5E4] to-[#CBE5FF]"
            />
          </div>

          <div className="space-y-2.5">
            {stages.length === 0 ? (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/8 border border-white/10 text-sm text-white/85">
                <Loader2 className="w-4 h-4 animate-spin text-[#6ED8C8] shrink-0" />
                <span>Connecting to Voyager AI generation pipeline...</span>
              </div>
            ) : (
              stages.map((st, idx) => {
                const isLatest = idx === stages.length - 1;
                return (
                  <motion.div
                    key={st.step}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: "spring", stiffness: 220, damping: 24 }}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border ${
                      isLatest
                        ? "bg-[#6ED8C8]/15 border-[#6ED8C8]/50"
                        : "bg-white/8 border-white/10"
                    }`}
                  >
                    {isLatest ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#6ED8C8] shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-[#6ED8C8] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-white">{st.label}</p>
                      {st.detail && (
                        <p className="text-xs text-white/70">{st.detail}</p>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
          >
            <Card>
              <CardContent className="p-6 sm:p-8 space-y-6">
                {genError && <Alert severity="error">{genError}</Alert>}

                {/* STEP 1: ROUTE & DESTINATION */}
                {activeStep === 0 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xl font-bold">Where are you travelling from & to?</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        Tell us your starting city, how you&apos;re travelling there, your destination(s),
                        and which area you want to explore first.
                      </p>
                    </div>

                    {/* Source City + Intercity Travel Mode */}
                    <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TextField
                          fullWidth
                          size="small"
                          label="Starting From (Source City)"
                          value={originCity}
                          onChange={(e) => setOriginCity(e.target.value)}
                          placeholder="e.g., Mumbai, Delhi, Bengaluru, Pune"
                        />
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="How are you travelling there?"
                          value={arrivalTransportMode}
                          onChange={(e) => setArrivalTransportMode(e.target.value)}
                        >
                          {INTERCITY_TRAVEL_MODES.map((mode) => (
                            <MenuItem key={mode} value={mode}>
                              {mode}
                            </MenuItem>
                          ))}
                        </TextField>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mr-1">
                          Quick source:
                        </span>
                        {["Mumbai", "Delhi", "Bengaluru", "Pune", "Hyderabad", "Chennai"].map(
                          (city) => (
                            <Chip
                              key={city}
                              size="small"
                              label={city}
                              clickable
                              variant={originCity === city ? "filled" : "outlined"}
                              color={originCity === city ? "primary" : "default"}
                              onClick={() => setOriginCity(city)}
                            />
                          )
                        )}
                      </div>
                    </div>

                    <div className="relative space-y-2">
                      <div className="flex gap-2">
                        <TextField
                          fullWidth
                          label="Search destination"
                          value={searchQuery}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSearchQuery(val);
                            if (val.trim().length < 2) setSuggestions([]);
                          }}
                          placeholder="Type an Indian city or state (e.g., Jaipur, Goa, Manali, Munnar)"
                          slotProps={{
                            input: {
                              startAdornment: (
                                <MapPin className="w-4 h-4 mr-2 text-[var(--m3-primary)]" />
                              ),
                              endAdornment: searchingPlaces ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : null,
                            },
                          }}
                        />
                        <Button
                          variant="outlined"
                          disabled={searchQuery.trim().length < 2}
                          onClick={() =>
                            addDestination({
                              name: searchQuery.trim(),
                              formattedAddress: searchQuery.trim(),
                            })
                          }
                          startIcon={<Plus className="w-4 h-4" />}
                        >
                          Add
                        </Button>
                      </div>

                      {suggestions.length > 0 && (
                        <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] divide-y divide-[var(--m3-outline-variant)] shadow-lg overflow-hidden">
                          {suggestions.map((s) => (
                            <button
                              key={s.placeId}
                              type="button"
                              onClick={() =>
                                addDestination({
                                  name: s.name,
                                  formattedAddress: s.formattedAddress,
                                  placeId: s.placeId,
                                  latitude: s.latitude,
                                  longitude: s.longitude,
                                  photoUrl: s.photoUrl,
                                })
                              }
                              className="w-full text-left px-4 py-3 hover:bg-[var(--m3-surface-container)] flex items-center justify-between gap-3 transition-colors"
                            >
                              <div>
                                <p className="text-sm font-semibold">{s.name}</p>
                                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                                  {s.formattedAddress}
                                </p>
                              </div>
                              <Chip
                                size="small"
                                label={
                                  s.source === "google-places"
                                    ? "Google Places"
                                    : s.source === "curated"
                                      ? "Popular India"
                                      : "India Geocoded"
                                }
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {destinations.length > 0 && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                            Selected Destinations ({destinations.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {destinations.map((d, idx) => (
                              <Chip
                                key={d.name}
                                label={`${idx + 1}. ${d.name}`}
                                color="primary"
                                onDelete={() => removeDestination(idx)}
                                deleteIcon={<Trash2 className="w-3.5 h-3.5" />}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Which zone/area to explore first */}
                        <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] space-y-3">
                          <div>
                            <p className="text-sm font-bold">
                              Which area would you like to explore first?
                            </p>
                            <p className="text-xs text-[var(--m3-on-surface-variant)]">
                              Day 1 stay and activities will start in your chosen zone before moving to other areas.
                            </p>
                          </div>
                          <TextField
                            fullWidth
                            size="small"
                            label="First Area / Zone (or custom order)"
                            value={startingZone}
                            onChange={(e) => setStartingZone(e.target.value)}
                            placeholder="e.g., South Goa first, then Old Goa & North Goa"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {getSuggestedStartingZones(
                              destinations.map((d) => d.name).join(" ")
                            ).map((zone) => {
                              const active = startingZone === zone;
                              return (
                                <Chip
                                  key={zone}
                                  size="small"
                                  label={zone}
                                  clickable
                                  color={active ? "primary" : "default"}
                                  variant={active ? "filled" : "outlined"}
                                  onClick={() => setStartingZone(active ? "" : zone)}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Quick destination inspiration */}
                    <div className="space-y-2 pt-2">
                      <p className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                        Popular Quick Picks:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {CURATED_DESTINATIONS.slice(0, 4).map((d) => (
                          <button
                            key={d.slug}
                            type="button"
                            onClick={() =>
                              addDestination({
                                name: `${d.name}, ${d.country}`,
                                country: d.country,
                                latitude: d.latitude,
                                longitude: d.longitude,
                                photoUrl: d.imageUrl,
                                description: d.tagline,
                              })
                            }
                            className="text-left rounded-2xl overflow-hidden border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] transition-colors bg-[var(--m3-surface-container)]"
                          >
                            <img
                              src={d.imageUrl}
                              alt={d.name}
                              className="w-full h-20 object-cover"
                            />
                            <div className="p-2.5">
                              <p className="text-xs font-bold truncate">{d.name}</p>
                              <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                                {d.country}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {matchedCurated && (
                      <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-[var(--m3-surface-container)] items-center">
                        <img
                          src={matchedCurated.imageUrl}
                          alt={matchedCurated.name}
                          className="w-full sm:w-32 h-24 rounded-xl object-cover"
                        />
                        <div className="space-y-1">
                          <p className="text-sm font-bold">
                            {matchedCurated.name}, {matchedCurated.country}
                          </p>
                          <p className="text-xs text-[var(--m3-on-surface-variant)]">
                            {matchedCurated.description}
                          </p>
                          <p className="text-xs font-semibold text-[var(--m3-primary)]">
                            Best season: {matchedCurated.bestSeason} · Ideal duration:{" "}
                            {matchedCurated.idealDays} days
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 2: TRAVEL DATES */}
                {activeStep === 1 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xl font-bold">When are you travelling?</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        We use exact dates to pull weather forecasts and structure day-by-day schedules.
                      </p>
                    </div>

                    <TravelRangeCalendar
                      startDate={startDate}
                      endDate={endDate}
                      onChange={(nextStart, nextEnd) => {
                        setStartDate(nextStart);
                        setEndDate(nextEnd);
                      }}
                    />

                    {!dateValidation.valid && (
                      <Alert severity="error">{dateValidation.error}</Alert>
                    )}

                    {/* Visual Nights Breakdown by Sub-Zone */}
                    {dateValidation.valid && dateValidation.days > 1 && (() => {
                      const totalNights = dateValidation.days - 1;
                      const allocatedNights = zoneNightsBreakdown.reduce(
                        (sum, item) => sum + item.nights,
                        0
                      );
                      const remainingNights = Math.max(0, totalNights - allocatedNights);
                      const destNames =
                        destinations.map((d) => d.name).join(" ") || searchQuery || "India";
                      const suggestedZones = getSuggestedStartingZones(destNames);
                      const barColors = [
                        "#006A60",
                        "#3B6280",
                        "#7A5528",
                        "#2B7A78",
                        "#6B4E71",
                      ];

                      const addZoneNights = (zoneName: string) => {
                        const clean = zoneName.trim();
                        if (!clean) return;
                        if (
                          zoneNightsBreakdown.some(
                            (z) => z.zone.toLowerCase() === clean.toLowerCase()
                          )
                        ) {
                          return;
                        }
                        const defaultNights = Math.max(
                          1,
                          remainingNights > 0 ? Math.min(2, remainingNights) : 1
                        );
                        setZoneNightsBreakdown((prev) => [
                          ...prev,
                          { zone: clean, nights: defaultNights },
                        ]);
                        setCustomZoneInput("");
                      };

                      return (
                        <div className="p-4 sm:p-5 rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)] space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold">
                                Visual Nights Breakdown by Sub-Zone (Optional)
                              </p>
                              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                                Split your {totalNights} night(s) across zones (e.g., 2N South Goa
                                → 2N North Goa) to get stays & routes for each area.
                              </p>
                            </div>
                            <Chip
                              size="small"
                              color={
                                allocatedNights === totalNights
                                  ? "primary"
                                  : allocatedNights > totalNights
                                    ? "error"
                                    : "default"
                              }
                              label={`${allocatedNights} / ${totalNights} nights allocated`}
                            />
                          </div>

                          {/* Proportional Visual Bar */}
                          {zoneNightsBreakdown.length > 0 && (
                            <div className="min-h-9 rounded-2xl overflow-x-auto flex border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]">
                              {zoneNightsBreakdown.map((item, idx) => {
                                const pct = Math.max(
                                  12,
                                  Math.round(
                                    (item.nights / Math.max(totalNights, allocatedNights)) * 100
                                  )
                                );
                                return (
                                  <div
                                    key={item.zone}
                                    style={{
                                      width: `${pct}%`,
                                      backgroundColor: barColors[idx % barColors.length],
                                    }}
                                    className="min-w-[78px] shrink-0 sm:shrink text-white text-xs font-bold px-2.5 py-2 flex items-center justify-center truncate"
                                    title={`${item.zone}: ${item.nights} night(s)`}
                                  >
                                    {item.zone} · {item.nights}N
                                  </div>
                                );
                              })}
                              {remainingNights > 0 && (
                                <div className="flex-1 min-w-[78px] text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center justify-center px-2 py-2 truncate">
                                  +{remainingNights}N flexible
                                </div>
                              )}
                            </div>
                          )}

                          {/* Quick Suggested Zone Chips */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mr-1">
                              Add zone:
                            </span>
                            {suggestedZones.map((zone) => {
                              const added = zoneNightsBreakdown.some(
                                (z) => z.zone.toLowerCase() === zone.toLowerCase()
                              );
                              return (
                                <Chip
                                  key={zone}
                                  size="small"
                                  label={added ? `✓ ${zone}` : `+ ${zone}`}
                                  clickable={!added}
                                  color={added ? "primary" : "default"}
                                  variant={added ? "filled" : "outlined"}
                                  onClick={() => !added && addZoneNights(zone)}
                                />
                              );
                            })}
                          </div>

                          {/* Custom Zone Input */}
                          <div className="flex gap-2">
                            <TextField
                              size="small"
                              fullWidth
                              label="Or add custom sub-zone"
                              value={customZoneInput}
                              onChange={(e) => setCustomZoneInput(e.target.value)}
                              placeholder="e.g., Old Goa, Agonda, Jodhpur..."
                            />
                            <Button
                              variant="outlined"
                              size="small"
                              disabled={customZoneInput.trim().length < 2}
                              onClick={() => addZoneNights(customZoneInput)}
                              startIcon={<Plus className="w-4 h-4" />}
                            >
                              Add
                            </Button>
                          </div>

                          {/* Per-Zone Steppers */}
                          {zoneNightsBreakdown.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {zoneNightsBreakdown.map((item, idx) => (
                                <div
                                  key={item.zone}
                                  className="p-3 rounded-2xl bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="w-3 h-3 rounded-full shrink-0"
                                      style={{
                                        backgroundColor: barColors[idx % barColors.length],
                                      }}
                                    />
                                    <span className="text-sm font-semibold truncate">
                                      {idx + 1}. {item.zone}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        setZoneNightsBreakdown((prev) =>
                                          prev.map((z) =>
                                            z.zone === item.zone
                                              ? { ...z, nights: Math.max(1, z.nights - 1) }
                                              : z
                                          )
                                        )
                                      }
                                      aria-label={`Decrease nights in ${item.zone}`}
                                    >
                                      -
                                    </IconButton>
                                    <span className="w-8 text-center text-xs font-bold">
                                      {item.nights}N
                                    </span>
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        setZoneNightsBreakdown((prev) =>
                                          prev.map((z) =>
                                            z.zone === item.zone
                                              ? { ...z, nights: Math.min(totalNights, z.nights + 1) }
                                              : z
                                          )
                                        )
                                      }
                                      aria-label={`Increase nights in ${item.zone}`}
                                    >
                                      +
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      color="error"
                                      onClick={() =>
                                        setZoneNightsBreakdown((prev) =>
                                          prev.filter((z) => z.zone !== item.zone)
                                        )
                                      }
                                      aria-label={`Remove ${item.zone}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </IconButton>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* STEP 3: TRAVELLERS */}
                {activeStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-bold">Who is going?</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        Traveller counts calibrate room estimates, activity pacing, and per-person budgets.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { label: "Adults (13+)", val: adults, set: setAdults, min: 1 },
                        { label: "Children (2–12)", val: children, set: setChildren, min: 0 },
                        { label: "Infants (<2)", val: infants, set: setInfants, min: 0 },
                      ].map((group) => (
                        <div
                          key={group.label}
                          className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] flex items-center justify-between"
                        >
                          <span className="text-sm font-semibold">{group.label}</span>
                          <div className="flex items-center gap-2">
                            <IconButton
                              size="small"
                              onClick={() => group.set(Math.max(group.min, group.val - 1))}
                              aria-label={`Decrease ${group.label}`}
                            >
                              -
                            </IconButton>
                            <span className="w-6 text-center font-bold">{group.val}</span>
                            <IconButton
                              size="small"
                              onClick={() => group.set(group.val + 1)}
                              aria-label={`Increase ${group.label}`}
                            >
                              +
                            </IconButton>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                        Trip Group Style
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {TRIP_TYPES.map((type) => {
                          const active = tripType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setTripType(type)}
                              className={`p-3.5 rounded-2xl border text-sm font-semibold capitalize transition-all ${
                                active
                                  ? "border-[var(--m3-primary)] bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]"
                                  : "border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]"
                              }`}
                            >
                              <Users className="w-4 h-4 mx-auto mb-1" />
                              {type}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: BUDGET */}
                {activeStep === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-bold">Select Your Primary Budget Style</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        We generate all 3 plans (Low, Medium, High) so you can compare and switch anytime.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {BUDGET_CARDS.map((card) => {
                        const active = selectedBudgetTier === card.tier;
                        return (
                          <button
                            key={card.tier}
                            type="button"
                            onClick={() => setSelectedBudgetTier(card.tier)}
                            className={`text-left p-5 rounded-3xl border transition-all space-y-3 ${
                              active
                                ? "border-2 border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/40 shadow-sm"
                                : "border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-base">{card.title}</span>
                              {active && <Check className="w-5 h-5 text-[var(--m3-primary)]" />}
                            </div>
                            <p className="text-xs text-[var(--m3-on-surface-variant)]">
                              {card.subtitle}
                            </p>
                            <ul className="space-y-1.5 text-xs text-[var(--m3-on-surface-variant)]">
                              {card.bullets.map((b) => (
                                <li key={b} className="flex items-start gap-1.5">
                                  <Wallet className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0 mt-0.5" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <TextField
                        select
                        label="Currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                      >
                        {CURRENCIES.map((c) => (
                          <MenuItem key={c.code} value={c.code}>
                            {c.code} ({c.symbol}) — {c.name}
                          </MenuItem>
                        ))}
                      </TextField>
                      <TextField
                        type="number"
                        label={`Optional Total Budget Target (${currency})`}
                        value={customBudget}
                        onChange={(e) => setCustomBudget(e.target.value)}
                        placeholder="Leave blank for AI calculated estimate"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 5: PREFERENCES */}
                {activeStep === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-bold">Tailor Your Travel Preferences</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        Select interests, pace, transport, dining, and accessibility needs.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                        Interests
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {INTEREST_OPTIONS.map((interest) => {
                          const active = interests.includes(interest);
                          return (
                            <Chip
                              key={interest}
                              label={interest}
                              clickable
                              color={active ? "primary" : "default"}
                              variant={active ? "filled" : "outlined"}
                              onClick={() => toggleInterest(interest)}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <TextField
                        select
                        label="Preferred Pace"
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
                        label="Preferred Transport"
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
                        label="Food Preference"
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <TextField
                        label="Accommodation Preference (Optional)"
                        value={accommodationPreference}
                        onChange={(e) => setAccommodationPreference(e.target.value)}
                        placeholder="e.g., Near old town, quiet boutique hotel"
                      />
                      <TextField
                        label="Accessibility Requirements (Optional)"
                        value={accessibilityRequirements}
                        onChange={(e) => setAccessibilityRequirements(e.target.value)}
                        placeholder="e.g., Wheelchair-accessible routes, minimal stairs"
                      />
                      <TextField
                        label="Places to Avoid (Optional)"
                        value={placesToAvoid}
                        onChange={(e) => setPlacesToAvoid(e.target.value)}
                        placeholder="e.g., Crowded nightclubs, steep hikes"
                      />
                      <TextField
                        label="Special Requests (Optional)"
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        placeholder="e.g., Anniversary dinner on Day 2, sunrise spot"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 6: REVIEW */}
                {activeStep === 5 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xl font-bold">Review & Generate Your Trip</h2>
                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        Confirm your details below. Voyager AI will build Low, Medium, and High
                        itineraries in one pass.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-1">
                        <p className="text-xs font-semibold text-[var(--m3-primary)] uppercase">
                          Route & Travel Mode
                        </p>
                        <p className="font-bold">
                          {originCity.trim() ? `${originCity.trim()} → ` : ""}
                          {destinations.map((d) => d.name).join(" → ") || searchQuery}
                        </p>
                        <p className="text-xs text-[var(--m3-on-surface-variant)]">
                          Via {arrivalTransportMode}
                          {startingZone.trim() ? ` · First area: ${startingZone.trim()}` : ""}
                        </p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-1">
                        <p className="text-xs font-semibold text-[var(--m3-primary)] uppercase">
                          Dates & Duration
                        </p>
                        <p className="font-bold">
                          {startDate} to {endDate} ({dateValidation.days} days)
                        </p>
                        {zoneNightsBreakdown.length > 0 && (
                          <p className="text-xs text-[var(--m3-on-surface-variant)]">
                            Nights:{" "}
                            {zoneNightsBreakdown
                              .map((z) => `${z.nights}N ${z.zone}`)
                              .join(" → ")}
                          </p>
                        )}
                      </div>
                      <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-1">
                        <p className="text-xs font-semibold text-[var(--m3-primary)] uppercase">
                          Travellers
                        </p>
                        <p className="font-bold capitalize">
                          {adults} Adults, {children} Children, {infants} Infants ({tripType})
                        </p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-1">
                        <p className="text-xs font-semibold text-[var(--m3-primary)] uppercase">
                          Budget & Currency
                        </p>
                        <p className="font-bold">
                          {selectedBudgetTier} Tier · {currency}
                          {customBudget ? ` (Target: ${customBudget})` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-2">
                      <p className="text-xs font-semibold text-[var(--m3-primary)] uppercase">
                        Preferences
                      </p>
                      <p className="text-sm">
                        <strong>Pace:</strong> {pace} · <strong>Transport:</strong>{" "}
                        {transportPreference} · <strong>Food:</strong> {foodPreference}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {interests.map((i) => (
                          <Chip key={i} size="small" label={i} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <Divider />

                <div className="flex items-center justify-between gap-3">
                  <Button
                    variant="outlined"
                    disabled={activeStep === 0}
                    onClick={() => {
                      setActiveStep((s) => Math.max(0, s - 1));
                      window.scrollTo({ top: 0, behavior: "instant" });
                    }}
                    startIcon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back
                  </Button>

                  {activeStep < STEPS.length - 1 ? (
                    <Button
                      variant="contained"
                      disabled={!canAdvance()}
                      onClick={handleNext}
                      endIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      size="large"
                      onClick={handleGenerateTrip}
                      startIcon={<Compass className="w-5 h-5" />}
                    >
                      Generate My AI Trip
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      )}
    </MotionPageStage>
  );
}
