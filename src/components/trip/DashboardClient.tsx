"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Compass,
  Copy,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Pagination from "@mui/material/Pagination";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useNotification } from "@/components/ui/NotificationProvider";
import { VoyagerRouteLoader } from "@/components/ui/VoyagerLoaders";
import { ScribbleText } from "@/components/ui/EditorialScribbles";
import { TrackingBackpackBuddy } from "@/components/landing/PlayfulMotifs";
import {
  MotionFlightArcBanner,
  MotionOrbitalBeacon,
  MotionPageStage,
  MotionSkyBackdrop,
  MotionStaggerGrid,
  MotionStaggerItem,
  MotionTilt3DCard,
} from "@/components/ui/MotionGraphics";
import { formatCurrency } from "@/lib/utilities/currency";

interface TripSummaryItem {
  id: string;
  title: string;
  destination: string;
  coverImage: string | null;
  startDate: string;
  endDate: string;
  totalDays: number;
  travelers: number;
  selectedBudgetTier: "LOW" | "MEDIUM" | "HIGH";
  currency: string;
  budgets: Array<{
    budgetType: string;
    totalEstimatedCost: number;
    currency: string;
    isSelected: boolean;
  }>;
}

export function DashboardClient() {
  const router = useRouter();
  const { notify } = useNotification();
  const [trips, setTrips] = useState<TripSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"ALL" | "LOW" | "MEDIUM" | "HIGH">("ALL");
  const [deleteTarget, setDeleteTarget] = useState<TripSummaryItem | null>(null);

  const visibleTrips = useMemo(() => {
    if (tierFilter === "ALL") return trips;
    return trips.filter((t) => t.selectedBudgetTier === tierFilter);
  }, [trips, tierFilter]);

  const spotlightTrip =
    page === 1 && !search.trim() && tierFilter === "ALL" && visibleTrips.length > 0
      ? visibleTrips[0]
      : null;

  const fetchTrips = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/trips?page=${targetPage}&limit=9&search=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load trips");
        return;
      }
      setTrips(data.trips ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch {
      setError("Network error loading saved trips.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTrips(page, search);
    }, 200);
    return () => clearTimeout(timer);
  }, [page, search, fetchTrips]);

  const handleDuplicate = async (tripId: string) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/duplicate`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Could not duplicate trip", "error");
        return;
      }
      notify("Trip duplicated!", "success");
      router.push(`/trips/${data.tripId}`);
    } catch {
      notify("Network error duplicating trip", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/trips/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        notify("Failed to delete trip", "error");
        return;
      }
      notify("Trip deleted", "info");
      setDeleteTarget(null);
      fetchTrips(page, search);
    } catch {
      notify("Network error deleting trip", "error");
    }
  };

  return (
    <MotionPageStage className="space-y-8">
      <div className="relative rounded-[28px] p-5 sm:p-6 border border-[var(--m3-outline-variant)] bg-gradient-to-br from-[var(--m3-surface-low)] via-[var(--m3-surface-lowest)] to-[var(--m3-primary-container)]/20 overflow-hidden flex flex-wrap items-center justify-between gap-4">
        <MotionSkyBackdrop density="subtle" />
        <MotionFlightArcBanner className="hidden sm:block absolute right-12 bottom-0 w-72 opacity-45" />
        <div className="relative z-10 space-y-1.5">
          <Chip
            icon={<Sparkles className="w-3.5 h-3.5" />}
            label="Saved Trips & Passes"
            size="small"
            color="primary"
          />
          <h1 className="text-3xl sm:text-4xl font-bold leading-snug">
            <span className="font-editorial-serif italic font-semibold">My</span>{" "}
            <ScribbleText variant="underline" font="cursive" color="text-[var(--m3-primary)]" tilt="-rotate-1">
              Saved Trips
            </ScribbleText>
          </h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Reopen, duplicate, customize, or track group expenses for your AI-planned trips.
          </p>
        </div>
        <div className="relative z-10 flex items-center gap-3 shrink-0">
          <TrackingBackpackBuddy className="scale-85 sm:scale-100" />
          <Button
            component={Link}
            href="/trips/new"
            variant="contained"
            size="large"
            startIcon={<Plus className="w-4 h-4" />}
            sx={{ borderRadius: 9999 }}
          >
            Plan New Trip
          </Button>
        </div>
      </div>

      {/* Frosted Search + Budget Tier Filter Pills */}
      <div className="p-3 sm:p-4 rounded-3xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <TextField
          fullWidth
          size="small"
          placeholder="Search saved trips by destination or title..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          slotProps={{
            input: {
              startAdornment: <Search className="w-4 h-4 mr-2 text-[var(--m3-primary)]" />,
            },
          }}
        />
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {(["ALL", "LOW", "MEDIUM", "HIGH"] as const).map((tier) => {
            const active = tierFilter === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer border ${
                  active
                    ? "text-[var(--m3-on-primary)] border-transparent"
                    : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboard-tier-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[var(--m3-primary)] shadow-xs"
                  />
                )}
                <span className="relative z-10">
                  {tier === "ALL" ? "All Tiers" : `${tier} Tier`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <Alert severity="warning">{error}</Alert>}

      {loading ? (
        <VoyagerRouteLoader variant="dashboard" />
      ) : visibleTrips.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-4">
            <MotionOrbitalBeacon className="w-16 h-16 mx-auto">
              <span className="w-12 h-12 rounded-3xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </span>
            </MotionOrbitalBeacon>
            <h2 className="text-xl font-bold">
              {trips.length === 0 ? "No trips planned yet" : "No trips match this filter"}
            </h2>
            <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md mx-auto">
              Start the 6-step smart trip wizard to generate Low, Medium, and High budget
              itineraries with real maps, weather, and group expense splitting.
            </p>
            <Button component={Link} href="/trips/new" variant="contained" size="large">
              Plan Your First Trip
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Upcoming / Latest Spotlight Banner */}
          {spotlightTrip && (() => {
            const spotlightBudget = spotlightTrip.budgets.find(
              (b) => b.budgetType === spotlightTrip.selectedBudgetTier
            );
            return (
              <MotionTilt3DCard maxTilt={3.5}>
              <Card className="overflow-hidden border-2 border-[var(--m3-primary-container)]">
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <Link
                    href={`/trips/${spotlightTrip.id}`}
                    className="lg:col-span-5 relative min-h-[210px] bg-[var(--m3-surface-container)] block overflow-hidden group"
                  >
                    <img
                      src={
                        spotlightTrip.coverImage ||
                        "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=80"
                      }
                      alt={spotlightTrip.destination}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-md">
                      Latest Trip Spotlight
                    </span>
                  </Link>
                  <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[var(--m3-surface-low)]">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip
                          size="small"
                          label={`${spotlightTrip.selectedBudgetTier} BUDGET`}
                          color="secondary"
                        />
                        <span className="text-xs font-semibold text-[var(--m3-primary)] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {spotlightTrip.destination}
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                        {spotlightTrip.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[var(--m3-on-surface-variant)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[var(--m3-primary)]" />
                          {spotlightTrip.startDate.slice(0, 10)} →{" "}
                          {spotlightTrip.endDate.slice(0, 10)} ({spotlightTrip.totalDays} days)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-[var(--m3-secondary)]" />
                          {spotlightTrip.travelers} Travellers
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-dashed border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-3">
                      {spotlightBudget && (
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-[var(--m3-on-surface-variant)] block">
                            Est. Total
                          </span>
                          <strong className="text-xl font-extrabold text-[var(--m3-primary)]">
                            {formatCurrency(
                              spotlightBudget.totalEstimatedCost,
                              spotlightTrip.currency
                            )}
                          </strong>
                        </div>
                      )}
                      <Button
                        component={Link}
                        href={`/trips/${spotlightTrip.id}`}
                        variant="contained"
                        endIcon={<ArrowRight className="w-4 h-4" />}
                        sx={{ borderRadius: 9999 }}
                      >
                        Resume Planning
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
              </MotionTilt3DCard>
            );
          })()}

          <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleTrips.map((trip) => {
              const selectedBudget = trip.budgets.find(
                (b) => b.budgetType === trip.selectedBudgetTier
              );
              return (
                <MotionStaggerItem key={trip.id} className="flex">
                <MotionTilt3DCard maxTilt={4} className="w-full flex">
                <Card
                  className="w-full overflow-hidden flex flex-col justify-between border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] hover:shadow-lg transition-all group"
                >
                  <div>
                    <Link
                      href={`/trips/${trip.id}`}
                      className="block relative h-44 bg-[var(--m3-surface-container)] overflow-hidden"
                    >
                      <img
                        src={
                          trip.coverImage ||
                          "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=900&q=80"
                        }
                        alt={trip.destination}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      <Chip
                        size="small"
                        label={`${trip.selectedBudgetTier} PLAN`}
                        color="primary"
                        sx={{ position: "absolute", top: 12, left: 12, fontWeight: 700 }}
                      />
                      <span className="absolute bottom-3 left-3 text-xs font-bold text-white flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#8BF5E4]" /> {trip.destination}
                      </span>
                    </Link>
                    <CardContent className="p-5 space-y-2.5">
                      <Link href={`/trips/${trip.id}`} className="hover:text-[var(--m3-primary)]">
                        <h2 className="text-lg font-bold line-clamp-1">{trip.title}</h2>
                      </Link>
                      <div className="flex items-center justify-between text-xs text-[var(--m3-on-surface-variant)]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                          {trip.startDate.slice(0, 10)} ({trip.totalDays}d)
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[var(--m3-secondary)]" />
                          {trip.travelers} Travellers
                        </span>
                      </div>
                      {selectedBudget && (
                        <div className="pt-1 flex items-center justify-between">
                          <span className="text-xs text-[var(--m3-on-surface-variant)]">
                            Est. Total
                          </span>
                          <span className="text-sm font-extrabold text-[var(--m3-primary)]">
                            {formatCurrency(selectedBudget.totalEstimatedCost, trip.currency)}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </div>

                  <div className="px-5 pb-4 pt-3 border-t border-dashed border-[var(--m3-outline-variant)] flex items-center justify-between bg-[var(--m3-surface-low)]/60">
                    <Button
                      component={Link}
                      href={`/trips/${trip.id}`}
                      size="small"
                      variant="contained"
                      sx={{ borderRadius: 9999 }}
                    >
                      Open Trip
                    </Button>
                    <div className="flex items-center gap-1">
                      <Tooltip title="Duplicate trip">
                        <IconButton
                          size="small"
                          onClick={() => handleDuplicate(trip.id)}
                          aria-label="Duplicate trip"
                        >
                          <Copy className="w-4 h-4" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete trip">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(trip)}
                          aria-label="Delete trip"
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </div>
                </Card>
                </MotionTilt3DCard>
                </MotionStaggerItem>
              );
            })}
          </MotionStaggerGrid>

          {totalPages > 1 && (
            <div className="flex justify-center pt-2">
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_e, v) => setPage(v)}
                color="primary"
              />
            </div>
          )}
        </>
      )}

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete Trip?</DialogTitle>
        <DialogContent>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Are you sure you want to permanently delete{" "}
            <strong>{deleteTarget?.title}</strong>? This action cannot be undone.
          </p>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </MotionPageStage>
  );
}
