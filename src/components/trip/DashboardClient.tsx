"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Compass,
  Copy,
  MapPin,
  Plus,
  Search,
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
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useNotification } from "@/components/ui/NotificationProvider";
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
  const [deleteTarget, setDeleteTarget] = useState<TripSummaryItem | null>(null);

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">My Trips</h1>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Reopen, duplicate, customize, or manage budgets for your AI-planned trips.
          </p>
        </div>
        <Button
          component={Link}
          href="/trips/new"
          variant="contained"
          size="large"
          startIcon={<Plus className="w-4 h-4" />}
        >
          Plan New Trip
        </Button>
      </div>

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
            startAdornment: <Search className="w-4 h-4 mr-2 text-[var(--m3-on-surface-variant)]" />,
          },
        }}
      />

      {error && <Alert severity="warning">{error}</Alert>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} variant="rounded" height={320} sx={{ borderRadius: 6 }} />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-4">
            <span className="w-14 h-14 mx-auto rounded-3xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
              <Compass className="w-7 h-7" />
            </span>
            <h2 className="text-xl font-bold">No trips planned yet</h2>
            <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md mx-auto">
              Start the 6-step smart trip wizard to generate Low, Medium, and High budget
              itineraries with real maps, weather, and expenses.
            </p>
            <Button component={Link} href="/trips/new" variant="contained" size="large">
              Plan Your First Trip
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip) => {
              const selectedBudget = trip.budgets.find(
                (b) => b.budgetType === trip.selectedBudgetTier
              );
              return (
                <Card
                  key={trip.id}
                  className="overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    <Link href={`/trips/${trip.id}`} className="block relative h-44 bg-[var(--m3-surface-container)]">
                      <img
                        src={
                          trip.coverImage ||
                          "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=900&q=80"
                        }
                        alt={trip.destination}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <Chip
                        size="small"
                        label={`${trip.selectedBudgetTier} PLAN`}
                        color="primary"
                        sx={{ position: "absolute", top: 12, left: 12, fontWeight: 700 }}
                      />
                    </Link>
                    <CardContent className="p-5 space-y-2.5">
                      <Link href={`/trips/${trip.id}`} className="hover:text-[var(--m3-primary)]">
                        <h2 className="text-lg font-bold line-clamp-1">{trip.title}</h2>
                      </Link>
                      <p className="text-xs text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                        {trip.destination}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[var(--m3-on-surface-variant)]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {trip.startDate.slice(0, 10)} ({trip.totalDays}d)
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {trip.travelers}
                        </span>
                      </div>
                      {selectedBudget && (
                        <p className="text-sm font-semibold text-[var(--m3-primary)]">
                          Est. {formatCurrency(selectedBudget.totalEstimatedCost, trip.currency)}
                        </p>
                      )}
                    </CardContent>
                  </div>

                  <div className="px-5 pb-4 pt-3 border-t border-[var(--m3-outline-variant)] flex items-center justify-between">
                    <Button component={Link} href={`/trips/${trip.id}`} size="small" variant="contained">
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
              );
            })}
          </div>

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
    </div>
  );
}
