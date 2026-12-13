"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BedDouble,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  Waves,
} from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import type { NearbyHotelRecommendation } from "@/app/api/trips/[tripId]/hotel-nearby/route";
import type {
  SerializedAccommodation,
  SerializedItineraryDay,
  SerializedTrip,
} from "@/types/trip";

const BOOKING_PLATFORMS = [
  "MakeMyTrip",
  "Goibibo",
  "Booking.com",
  "Airbnb",
  "Agoda",
  "Direct / Other",
];

const NEARBY_FILTERS: Array<{
  key: "ALL" | NearbyHotelRecommendation["category"];
  label: string;
}> = [
  { key: "ALL", label: "All Nearby" },
  { key: "BEACH", label: "Beaches & Nature" },
  { key: "MARKET", label: "Markets & Shopping" },
  { key: "RESTAURANT", label: "Cafés & Shacks" },
  { key: "ATTRACTION", label: "Attractions" },
  { key: "HIDDEN_GEM", label: "Hidden Gems" },
];

export function BookedHotelExplorer({
  tripId,
  tripDestination,
  currency,
  days,
  bookedHotels,
  readOnly,
  onTripUpdated,
}: {
  tripId: string;
  tripDestination: string;
  currency: string;
  days: SerializedItineraryDay[];
  bookedHotels: SerializedAccommodation[];
  readOnly: boolean;
  onTripUpdated: (trip: SerializedTrip) => void;
}) {
  const { notify } = useNotification();

  const [hotelName, setHotelName] = useState("");
  const [hotelUrl, setHotelUrl] = useState("");
  const [areaOrCity, setAreaOrCity] = useState(tripDestination);
  const [bookingSource, setBookingSource] = useState("MakeMyTrip");
  const [nightlyCost, setNightlyCost] = useState("");

  const [loadingNearby, setLoadingNearby] = useState(false);
  const [activeHotelId, setActiveHotelId] = useState<string | null>(
    bookedHotels[0]?.id ?? null
  );
  const [neighborhoodSummary, setNeighborhoodSummary] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<NearbyHotelRecommendation[]>([]);
  const [mapsVerified, setMapsVerified] = useState(false);
  const [categoryFilter, setCategoryFilter] =
    useState<(typeof NEARBY_FILTERS)[number]["key"]>("ALL");

  const [selectedDayMap, setSelectedDayMap] = useState<Record<string, string>>({});
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedMap, setAddedMap] = useState<Record<string, number>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const defaultDayId = days[0]?.id ?? "";

  const filteredRecommendations = useMemo(() => {
    if (categoryFilter === "ALL") return recommendations;
    return recommendations.filter((r) => r.category === categoryFilter);
  }, [categoryFilter, recommendations]);

  const handlePinAndExplore = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!hotelName.trim() && !hotelUrl.trim()) || loadingNearby) {
      notify("Enter your hotel name or paste the booking/Google Maps link.", "error");
      return;
    }
    setLoadingNearby(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/hotel-nearby`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hotelName: hotelName.trim() || undefined,
          hotelUrl: hotelUrl.trim() || undefined,
          areaOrCity: areaOrCity.trim() || tripDestination,
          bookingSource,
          nightlyCost: nightlyCost ? Number(nightlyCost) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Could not find nearby spots for this hotel.", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      if (data.hotel?.id) setActiveHotelId(data.hotel.id);
      setNeighborhoodSummary(data.neighborhoodSummary ?? null);
      setRecommendations(data.recommendations ?? []);
      setMapsVerified(Boolean(data.mapsVerified));
      setCategoryFilter("ALL");
      setAddedMap({});
      setHotelName("");
      setHotelUrl("");
      setNightlyCost("");
      notify("Booked hotel pinned & AI nearby places ready!", "success");
    } catch {
      notify("Failed to explore nearby places around your hotel.", "error");
    } finally {
      setLoadingNearby(false);
    }
  };

  const handleExploreExisting = async (hotel: SerializedAccommodation) => {
    if (loadingNearby) return;
    setLoadingNearby(true);
    setActiveHotelId(hotel.id);
    try {
      const res = await fetch(`/api/trips/${tripId}/hotel-nearby`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accommodationId: hotel.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to explore around this hotel.", "error");
        return;
      }
      setNeighborhoodSummary(data.neighborhoodSummary ?? null);
      setRecommendations(data.recommendations ?? []);
      setMapsVerified(Boolean(data.mapsVerified));
      setCategoryFilter("ALL");
      setAddedMap({});
      notify(`Loaded nearby spots around ${hotel.name}`, "success");
    } catch {
      notify("Network error while exploring nearby spots.", "error");
    } finally {
      setLoadingNearby(false);
    }
  };

  const handleDeleteHotel = async (accommodationId: string) => {
    setDeletingId(accommodationId);
    try {
      const res = await fetch(
        `/api/trips/${tripId}/hotel-nearby?accommodationId=${encodeURIComponent(
          accommodationId
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        if (activeHotelId === accommodationId) {
          setActiveHotelId(null);
          setRecommendations([]);
          setNeighborhoodSummary(null);
        }
        notify("Booked hotel removed", "info");
      }
    } catch {
      notify("Failed to remove booked hotel", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddRecommendationToDay = async (rec: NearbyHotelRecommendation) => {
    const targetDayId = selectedDayMap[rec.id] || defaultDayId;
    const targetDay = days.find((d) => d.id === targetDayId) ?? days[0];
    if (!targetDay) return;

    setAddingId(rec.id);
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itineraryDayId: targetDay.id,
          placeName: rec.placeName,
          category: rec.activityCategory,
          address: rec.address,
          startTime: rec.suggestedStartTime,
          endTime: rec.suggestedEndTime,
          duration: 75,
          estimatedCost: rec.estimatedCost,
          transportMode: rec.recommendedMode,
          description: `${rec.whyRecommended} (${rec.distanceLabel} · ${rec.travelTimeMin}m)`,
          recommendationReason: `Nearby your booked stay · Best: ${rec.bestTimeToVisit}`,
          latitude: rec.latitude ?? undefined,
          longitude: rec.longitude ?? undefined,
          googleMapsUrl: rec.googleMapsUrl,
          openingHours: rec.openingHours ?? undefined,
          hoursVerified: rec.hoursVerified,
          sourceStatus:
            rec.sourceStatus === "VERIFIED_PLACE"
              ? "VERIFIED_PLACE"
              : "USER_ADDED",
        }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        setAddedMap((prev) => ({ ...prev, [rec.id]: targetDay.dayNumber }));
        notify(`Added ${rec.placeName} to Day ${targetDay.dayNumber}!`, "success");
      } else {
        notify(data.error ?? "Failed to add activity", "error");
      }
    } catch {
      notify("Network error adding place to itinerary", "error");
    } finally {
      setAddingId(null);
    }
  };

  const getCategoryMeta = (cat: NearbyHotelRecommendation["category"]) => {
    if (cat === "BEACH") return { label: "Beach / Nature", icon: Waves };
    if (cat === "MARKET") return { label: "Market & Shopping", icon: ShoppingBag };
    if (cat === "RESTAURANT") return { label: "Café & Dining", icon: Utensils };
    if (cat === "HIDDEN_GEM") return { label: "Hidden Gem", icon: Sparkles };
    return { label: "Attraction", icon: Compass };
  };

  return (
    <div className="space-y-5">
      {/* Add Booked Hotel Form */}
      {!readOnly && (
        <Card
          className="border-2 border-[var(--m3-primary-container)]"
          sx={{ backgroundColor: "var(--m3-surface-low)" }}
        >
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
                    <BedDouble className="w-4 h-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold">
                    Already Booked Your Hotel Elsewhere?
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[var(--m3-on-surface-variant)] max-w-2xl">
                  Add a hotel or homestay you booked on MakeMyTrip, Airbnb, Goibibo, or
                  Booking.com. We&apos;ll pin it to your map and let AI suggest nearby beaches,
                  local markets, cafés, and sunset spots around it.
                </p>
              </div>
              <Chip
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="AI Nearby Concierge"
                color="primary"
                size="small"
              />
            </div>

            <form
              onSubmit={handlePinAndExplore}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
            >
              <div className="lg:col-span-4">
                <TextField
                  fullWidth
                  size="small"
                  label="Booked Hotel / Homestay Name"
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder="e.g., William's Beach Resort"
                />
              </div>
              <div className="lg:col-span-3">
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Locality / Zone"
                  value={areaOrCity}
                  onChange={(e) => setAreaOrCity(e.target.value)}
                  placeholder="e.g., Colva, South Goa"
                />
              </div>
              <div className="lg:col-span-3">
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Booked Via"
                  value={bookingSource}
                  onChange={(e) => setBookingSource(e.target.value)}
                >
                  {BOOKING_PLATFORMS.map((p) => (
                    <MenuItem key={p} value={p}>
                      {p}
                    </MenuItem>
                  ))}
                </TextField>
              </div>
              <div className="lg:col-span-2">
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="₹/Night (Optional)"
                  value={nightlyCost}
                  onChange={(e) => setNightlyCost(e.target.value)}
                  placeholder="1470"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-9">
                <TextField
                  fullWidth
                  size="small"
                  type="url"
                  label="Booking or Google Maps Link (Optional — helps AI pinpoint exact area)"
                  value={hotelUrl}
                  onChange={(e) => setHotelUrl(e.target.value)}
                  placeholder="https://www.agoda.com/... or https://maps.app.goo.gl/..."
                  slotProps={{
                    input: {
                      startAdornment: (
                        <Link2 className="w-4 h-4 mr-2 text-[var(--m3-primary)] shrink-0" />
                      ),
                    },
                  }}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loadingNearby}
                  startIcon={
                    loadingNearby ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Compass className="w-4 h-4" />
                    )
                  }
                  sx={{ height: 40 }}
                >
                  {loadingNearby ? "Analyzing..." : "Analyze & Explore"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* User-Booked Stays List */}
      {bookedHotels.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--m3-primary)]">
              Your Pinned Booked Stays ({bookedHotels.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookedHotels.map((stay) => {
              const isActive = activeHotelId === stay.id;
              return (
                <Card
                  key={stay.id}
                  className={`border-2 transition-colors ${
                    isActive
                      ? "border-[var(--m3-primary)]"
                      : "border-[var(--m3-outline-variant)]"
                  }`}
                >
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Chip
                          size="small"
                          color="primary"
                          icon={<ShieldCheck className="w-3.5 h-3.5" />}
                          label="Booked Stay · Base Pin"
                        />
                        {stay.priceEstimate > 0 && (
                          <Chip
                            size="small"
                            variant="outlined"
                            label={`${formatCurrency(stay.priceEstimate, currency)}/night`}
                          />
                        )}
                      </div>
                      {!readOnly && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => handleDeleteHotel(stay.id)}
                          disabled={deletingId === stay.id}
                          sx={{ minWidth: 32, p: 0.5 }}
                          aria-label={`Remove ${stay.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-base sm:text-lg">{stay.name}</h4>
                      <p className="text-xs text-[var(--m3-on-surface-variant)] flex items-start gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--m3-primary)]" />
                        <span>{stay.address}</span>
                      </p>
                      {stay.description && (
                        <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1">
                          {stay.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!readOnly && (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={loadingNearby}
                          onClick={() => handleExploreExisting(stay)}
                          startIcon={
                            loadingNearby && isActive ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          Find Nearby Places
                        </Button>
                      )}
                      {stay.bookingUrl && (
                        <Button
                          component="a"
                          href={stay.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          variant="outlined"
                          endIcon={<ExternalLink className="w-3.5 h-3.5" />}
                        >
                          {stay.bookingUrl.includes("google.com/maps") ||
                          stay.bookingUrl.includes("goo.gl")
                            ? "View on Maps"
                            : "Open Hotel Link"}
                        </Button>
                      )}
                      {stay.bookingUrl &&
                        !stay.bookingUrl.includes("google.com/maps") &&
                        !stay.bookingUrl.includes("goo.gl") && (
                          <Button
                            component="a"
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${stay.name} ${stay.address}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="small"
                            variant="outlined"
                            endIcon={<MapPin className="w-3.5 h-3.5" />}
                          >
                            Maps
                          </Button>
                        )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Nearby Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="space-y-4">
          {neighborhoodSummary && (
            <Alert severity="success" sx={{ borderRadius: 4 }}>
              <strong>Around Your Stay:</strong> {neighborhoodSummary}{" "}
              {mapsVerified
                ? "(Cross-checked with Google Places coordinates & hours)"
                : "(AI-curated nearby suggestions — check local timings before visiting)"}
            </Alert>
          )}

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg font-bold">
              Recommended Beaches, Markets, Cafés & Gems Nearby
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {NEARBY_FILTERS.map((f) => {
                const active = categoryFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setCategoryFilter(f.key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      active
                        ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]"
                        : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRecommendations.map((rec, idx) => {
              const meta = getCategoryMeta(rec.category);
              const CatIcon = meta.icon;
              const addedDay = addedMap[rec.id];
              const selectedDayId = selectedDayMap[rec.id] || defaultDayId;

              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.03 }}
                >
                  <Card className="h-full flex flex-col justify-between border border-[var(--m3-outline-variant)]">
                    <CardContent className="p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--m3-secondary-container)] text-[var(--m3-secondary)]">
                          <CatIcon className="w-3 h-3" /> {meta.label}
                        </span>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={rec.sourceStatus === "VERIFIED_PLACE" ? "primary" : "default"}
                          label={
                            rec.sourceStatus === "VERIFIED_PLACE"
                              ? "Verified Place"
                              : "AI Suggestion"
                          }
                        />
                      </div>

                      <div>
                        <h4 className="font-bold text-base">{rec.placeName}</h4>
                        <p className="text-xs text-[var(--m3-primary)] font-semibold flex items-center gap-1 mt-0.5">
                          <Navigation className="w-3 h-3" />
                          {rec.distanceLabel} · {rec.travelTimeMin}m ({rec.recommendedMode})
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                        {rec.whyRecommended}
                      </p>

                      <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-1 text-xs text-[var(--m3-on-surface-variant)]">
                        <p className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
                          <span>Best: {rec.bestTimeToVisit}</span>
                        </p>
                        <p>
                          Est. Spend:{" "}
                          <strong className="text-[var(--m3-on-surface)]">
                            {rec.estimatedCost === 0
                              ? "Free"
                              : formatCurrency(rec.estimatedCost, currency)}
                          </strong>
                          {rec.hoursVerified && rec.openingHours ? ` · ${rec.openingHours}` : ""}
                        </p>
                      </div>
                    </CardContent>

                    <div className="px-4 pb-4 pt-2 border-t border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-2">
                      <Button
                        component="a"
                        href={rec.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="small"
                        variant="outlined"
                        endIcon={<ExternalLink className="w-3 h-3" />}
                      >
                        Maps
                      </Button>

                      {!readOnly && days.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <TextField
                            select
                            size="small"
                            value={selectedDayId}
                            onChange={(e) =>
                              setSelectedDayMap((prev) => ({
                                ...prev,
                                [rec.id]: e.target.value,
                              }))
                            }
                            sx={{ minWidth: 88 }}
                          >
                            {days.map((d) => (
                              <MenuItem key={d.id} value={d.id}>
                                Day {d.dayNumber}
                              </MenuItem>
                            ))}
                          </TextField>

                          <Button
                            size="small"
                            variant={addedDay ? "outlined" : "contained"}
                            color="primary"
                            disabled={addingId === rec.id}
                            onClick={() => handleAddRecommendationToDay(rec)}
                            startIcon={
                              addingId === rec.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : addedDay ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )
                            }
                          >
                            {addedDay ? `Day ${addedDay}` : "Add"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
