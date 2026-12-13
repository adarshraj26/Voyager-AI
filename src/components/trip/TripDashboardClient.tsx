"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  Bot,
  Calendar,
  CalendarPlus,
  Compass,
  Copy,
  Download,
  Edit3,
  Info,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Play,
  Printer,
  Route,
  Share2,
  Sparkles,
  Trophy,
  Users,
  Utensils,
  Wallet,
  WifiOff,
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
import Drawer from "@mui/material/Drawer";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { DayTimeline } from "@/components/itinerary/DayTimeline";
import { InteractiveTripMap } from "@/components/maps/InteractiveTripMap";
import { BudgetManager } from "@/components/budget/BudgetManager";
import { TripAssistantPanel } from "@/components/assistant/TripAssistantDrawer";
import {
  AccommodationsTab,
  FoodAndRestaurantsTab,
  TravelInfoTab,
} from "@/components/trip/TravelInfoAndChecklists";
import { formatCurrency } from "@/lib/utilities/currency";
import { getIndiaSeasonalAdvisories } from "@/lib/utilities/india-advisories";
import { downloadTripIcs } from "@/lib/utilities/ics-export";
import { exportTripToPdf } from "@/lib/utilities/pdf-export";
import { formatTripForWhatsApp } from "@/lib/utilities/whatsapp-summary";
import { OfflinePocketModal } from "@/components/trip/OfflinePocketModal";
import { OnTripAutopilotStrip } from "@/components/trip/OnTripAutopilotStrip";
import { TripFlyoverModal } from "@/components/trip/TripFlyoverModal";
import { VoyagerWrappedModal } from "@/components/trip/VoyagerWrappedModal";
import type { BudgetTierType } from "@/lib/validation/trip.schema";
import type { SerializedTrip } from "@/types/trip";

interface TripDashboardClientProps {
  initialTrip: SerializedTrip;
  readOnly?: boolean;
  collaborativeToken?: string;
}

export function TripDashboardClient({
  initialTrip,
  readOnly = false,
  collaborativeToken,
}: TripDashboardClientProps) {
  const { notify } = useNotification();
  const [trip, setTrip] = useState<SerializedTrip>(initialTrip);
  const [activeTab, setActiveTab] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Edit Trip Title modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(initialTrip.title);
  const [pocketOpen, setPocketOpen] = useState(false);
  const [flyoverOpen, setFlyoverOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);

  // Share modal
  const [shareOpen, setShareOpen] = useState(false);
  const [sharePermission, setSharePermission] = useState<"VIEW" | "EDIT">("EDIT");
  const [creatingShare, setCreatingShare] = useState(false);

  const activeDays = useMemo(
    () => trip.days.filter((d) => d.budgetType === trip.selectedBudgetTier),
    [trip.days, trip.selectedBudgetTier]
  );

  const activeBudget = useMemo(
    () => trip.budgets.find((b) => b.budgetType === trip.selectedBudgetTier),
    [trip.budgets, trip.selectedBudgetTier]
  );

  const activeAccommodations = useMemo(
    () =>
      trip.accommodations
        .filter((a) => !a.isEstimatedPrice || a.budgetType === trip.selectedBudgetTier)
        .sort((a, b) => Number(a.isEstimatedPrice) - Number(b.isEstimatedPrice)),
    [trip.accommodations, trip.selectedBudgetTier]
  );

  const totalAttractions = useMemo(
    () =>
      activeDays.reduce(
        (sum, d) =>
          sum +
          d.activities.filter((a) => a.category !== "RESTAURANT" && a.category !== "HOTEL")
            .length,
        0
      ),
    [activeDays]
  );

  const totalDistanceKm = useMemo(
    () =>
      Math.round(
        activeDays.reduce((sum, d) => sum + (d.totalDistanceKm || 0), 0) * 10
      ) / 10,
    [activeDays]
  );

  const seasonalAdvisories = useMemo(
    () =>
      getIndiaSeasonalAdvisories({
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
      }),
    [trip.destination, trip.startDate, trip.endDate]
  );

  const handleCopyWhatsApp = async () => {
    const text = formatTripForWhatsApp(trip);
    await navigator.clipboard.writeText(text);
    notify("WhatsApp itinerary summary copied to clipboard!", "success");
  };

  const handleOpenWhatsApp = () => {
    const text = formatTripForWhatsApp(trip);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const switchBudgetTier = async (tier: BudgetTierType) => {
    if (readOnly || tier === trip.selectedBudgetTier) return;
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedBudgetTier: tier }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        setTrip(data.trip);
        notify(`Switched to ${tier} budget itinerary`, "success");
      }
    } catch {
      notify("Failed to switch budget tier", "error");
    }
  };

  const handleTitleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        setTrip(data.trip);
        setEditOpen(false);
        notify("Trip updated", "success");
      }
    } catch {
      notify("Failed to update trip", "error");
    }
  };

  const createShareLink = async () => {
    setCreatingShare(true);
    try {
      const res = await fetch(`/api/trips/${trip.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permission: sharePermission }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        setTrip(data.trip);
        notify(
          sharePermission === "EDIT"
            ? "Group Trip Room link created!"
            : "Read-only share link created!",
          "success"
        );
      }
    } catch {
      notify("Failed to create share link", "error");
    } finally {
      setCreatingShare(false);
    }
  };

  const toggleShareActive = async (shareId: string, isActive: boolean) => {
    try {
      const res = await fetch(`/api/trips/${trip.id}/share`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareId, isActive }),
      });
      const data = await res.json();
      if (res.ok && data.trip) setTrip(data.trip);
    } catch {
      notify("Failed to update share visibility", "error");
    }
  };

  const copyShareUrl = async (token: string) => {
    const url = `${window.location.origin}/share/${token}`;
    await navigator.clipboard.writeText(url);
    notify("Share link copied to clipboard", "success");
  };

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert severity={collaborativeToken ? "success" : "info"}>
          {collaborativeToken
            ? "Group Trip Room active — vote 👍 Must-Do / 🤔 Maybe / 👎 Skip in Day-by-Day Itinerary and log shared expenses inside Budget Breakdown!"
            : "You are viewing a shared read-only trip itinerary."}
        </Alert>
      )}

      {/* HERO HEADER */}
      <Card className="overflow-hidden">
        <div className="relative min-h-[260px] sm:min-h-[280px] flex flex-col justify-end bg-[var(--m3-surface-container)]">
          <img
            src={
              trip.coverImage ||
              "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1400&q=80"
            }
            alt={trip.destination}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
          <div className="relative z-10 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4 text-white">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Chip
                  size="small"
                  label={`${trip.selectedBudgetTier} BUDGET`}
                  color="primary"
                  sx={{ fontWeight: 700 }}
                />
                <span className="inline-flex items-center gap-1 text-xs bg-black/45 px-2.5 py-1 rounded-full">
                  <MapPin className="w-3.5 h-3.5" /> {trip.destination}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold">{trip.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {trip.startDate.slice(0, 10)} → {trip.endDate.slice(0, 10)} ({trip.totalDays}{" "}
                  days)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {trip.travelers} Travellers ({trip.tripType})
                </span>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              {!readOnly && (
                <>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Bot className="w-4 h-4" />}
                    onClick={() => setAssistantOpen(true)}
                  >
                    AI Assistant
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                    startIcon={<Edit3 className="w-4 h-4" />}
                    onClick={() => {
                      setEditTitle(trip.title);
                      setEditOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                    startIcon={<Share2 className="w-4 h-4" />}
                    onClick={() => setShareOpen(true)}
                  >
                    Share
                  </Button>
                </>
              )}
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<MessageCircle className="w-4 h-4" />}
                onClick={handleCopyWhatsApp}
              >
                Copy WhatsApp
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                onClick={handleOpenWhatsApp}
              >
                WhatsApp
              </Button>
              <Button
                variant="contained"
                size="small"
                color="secondary"
                startIcon={<Play className="w-4 h-4" />}
                onClick={() => setFlyoverOpen(true)}
              >
                Trip Flyover
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<Trophy className="w-4 h-4" />}
                onClick={() => setWrappedOpen(true)}
              >
                Wrapped
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<CalendarPlus className="w-4 h-4" />}
                onClick={() => {
                  downloadTripIcs(trip);
                  notify("Calendar (.ics) file downloaded!", "success");
                }}
              >
                Calendar (.ics)
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<WifiOff className="w-4 h-4" />}
                onClick={() => setPocketOpen(true)}
              >
                Offline Pocket
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<Download className="w-4 h-4" />}
                onClick={() => exportTripToPdf(trip)}
              >
                PDF
              </Button>
              <Button
                variant="outlined"
                size="small"
                sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                startIcon={<Printer className="w-4 h-4" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
            </div>
          </div>
        </div>

        {/* Tier switcher bar */}
        {!readOnly && (
          <div className="no-print px-5 py-3 bg-[var(--m3-surface-low)] border-t border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Switch Budget Itinerary Plan:
            </span>
            <div className="flex flex-wrap gap-2">
              {(["LOW", "MEDIUM", "HIGH"] as BudgetTierType[]).map((tier) => {
                const b = trip.budgets.find((item) => item.budgetType === tier);
                const active = trip.selectedBudgetTier === tier;
                return (
                  <Button
                    key={tier}
                    size="small"
                    variant={active ? "contained" : "outlined"}
                    onClick={() => switchBudgetTier(tier)}
                  >
                    {tier} · {b ? formatCurrency(b.totalEstimatedCost, trip.currency) : ""}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* LIVE ON-TRIP AUTOPILOT STRIP */}
      <OnTripAutopilotStrip
        trip={trip}
        days={activeDays}
        accommodations={activeAccommodations}
      />

      {/* 6 DASHBOARD OVERVIEW CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Travel Days", value: `${trip.totalDays} Days` },
          {
            label: "Total Est. Budget",
            value: formatCurrency(activeBudget?.totalEstimatedCost ?? 0, trip.currency),
          },
          { label: "Attractions & Stops", value: String(totalAttractions) },
          { label: "Est. Route Distance", value: `${totalDistanceKm} km` },
          {
            label: "Accommodation Est.",
            value: formatCurrency(activeBudget?.breakdown.accommodation ?? 0, trip.currency),
          },
          {
            label: "Transport Est.",
            value: formatCurrency(activeBudget?.breakdown.transportation ?? 0, trip.currency),
          },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] text-[var(--m3-on-surface-variant)]">{kpi.label}</p>
              <p className="text-base sm:text-lg font-bold text-[var(--m3-primary)]">
                {kpi.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* MAIN NAVIGATION TABS */}
      <Card className="no-print">
        <Tabs
          value={activeTab}
          onChange={(_e, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Trip dashboard sections"
        >
          <Tab icon={<Compass className="w-4 h-4" />} iconPosition="start" label="Overview" />
          <Tab
            icon={<Calendar className="w-4 h-4" />}
            iconPosition="start"
            label="Day-by-Day Itinerary"
          />
          <Tab icon={<MapIcon className="w-4 h-4" />} iconPosition="start" label="Map View" />
          <Tab
            icon={<Wallet className="w-4 h-4" />}
            iconPosition="start"
            label="Budget Breakdown"
          />
          <Tab
            icon={<BedDouble className="w-4 h-4" />}
            iconPosition="start"
            label="Accommodation"
          />
          <Tab
            icon={<Utensils className="w-4 h-4" />}
            iconPosition="start"
            label="Food & Restaurants"
          />
          <Tab
            icon={<Info className="w-4 h-4" />}
            iconPosition="start"
            label="Travel Information"
          />
        </Tabs>
      </Card>

      {/* TAB CONTENT */}
      {activeTab === 0 && (
        <div className="space-y-5">
          {seasonalAdvisories.length > 0 && (
            <div className="space-y-2.5">
              {seasonalAdvisories.map((adv) => (
                <Alert
                  key={adv.id}
                  severity={adv.severity}
                  sx={{ borderRadius: 4 }}
                >
                  <strong>{adv.title}:</strong> {adv.description}
                </Alert>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--m3-primary)]" />
                  <h2 className="text-xl font-bold">
                    {trip.selectedBudgetTier} Plan Overview
                  </h2>
                </div>
                <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
                  {activeBudget?.overview?.summary || trip.travelInfo?.summary}
                </p>
                {activeBudget?.overview?.highlights && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                      Key Highlights
                    </p>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                      {activeBudget.overview.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {trip.travelInfo?.bestLocalTips && trip.travelInfo.bestLocalTips.length > 0 && (
              <Card>
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Route className="w-5 h-5 text-[var(--m3-secondary)]" />
                    <h3 className="font-bold text-lg">Local Logistics & Tips</h3>
                  </div>
                  <ul className="list-disc pl-5 text-sm text-[var(--m3-on-surface-variant)] space-y-1.5">
                    {trip.travelInfo.bestLocalTips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {!readOnly && (
              <Card className="border border-[var(--m3-primary-container)] bg-[var(--m3-surface-low)]">
                <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold flex items-center gap-2">
                      <BedDouble className="w-4 h-4 text-[var(--m3-primary)]" />
                      {activeAccommodations.some((a) => !a.isEstimatedPrice)
                        ? `Pinned Stay: ${
                            activeAccommodations.find((a) => !a.isEstimatedPrice)?.name
                          }`
                        : "Already booked your hotel on another app?"}
                    </p>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      Pin your booked hotel or homestay and let AI suggest nearby beaches, markets,
                      cafés, and sunset spots around it.
                    </p>
                  </div>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Compass className="w-4 h-4" />}
                    onClick={() => setActiveTab(4)}
                  >
                    {activeAccommodations.some((a) => !a.isEstimatedPrice)
                      ? "Explore Nearby"
                      : "Add Booked Hotel"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {!readOnly && (
            <div className="lg:col-span-5">
              <TripAssistantPanel trip={trip} onTripUpdated={setTrip} />
            </div>
          )}
        </div>
        </div>
      )}

      {activeTab === 1 && (
        <DayTimeline
          tripId={trip.id}
          destination={trip.destination}
          currency={trip.currency}
          days={activeDays}
          readOnly={readOnly}
          collaborativeToken={collaborativeToken}
          votesMap={trip.travelInfo?.activityVotes}
          defaultVoterName={collaborativeToken ? "Friend" : "Organizer"}
          onTripUpdated={setTrip}
        />
      )}

      {activeTab === 2 && (
        <InteractiveTripMap
          destination={trip.destination}
          centerLat={trip.latitude}
          centerLng={trip.longitude}
          days={activeDays}
          accommodations={activeAccommodations}
        />
      )}

      {activeTab === 3 && (
        <BudgetManager
          trip={trip}
          readOnly={readOnly}
          collaborativeToken={collaborativeToken}
          onTripUpdated={setTrip}
        />
      )}

      {activeTab === 4 && (
        <AccommodationsTab
          tripId={trip.id}
          tripDestination={trip.destination}
          accommodations={activeAccommodations}
          days={activeDays}
          currency={trip.currency}
          totalDays={trip.totalDays}
          readOnly={readOnly}
          onTripUpdated={setTrip}
        />
      )}

      {activeTab === 5 && (
        <FoodAndRestaurantsTab
          days={activeDays}
          currency={trip.currency}
          foodPreference={trip.preferences.foodPreference}
        />
      )}

      {activeTab === 6 && (
        <TravelInfoTab trip={trip} readOnly={readOnly} onTripUpdated={setTrip} />
      )}

      {/* AI Assistant Drawer */}
      <Drawer
        anchor="right"
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: "100%", sm: 440 },
              p: 2,
              backgroundColor: "var(--m3-surface)",
            },
          },
        }}
      >
        <TripAssistantPanel trip={trip} onTripUpdated={setTrip} />
      </Drawer>

      {/* Edit Title Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleTitleSave}>
          <DialogTitle>Edit Trip Title</DialogTitle>
          <DialogContent className="pt-2">
            <TextField
              fullWidth
              required
              label="Trip Title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Share Trip Dialog */}
      <Dialog open={shareOpen} onClose={() => setShareOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Share & Collaborate on Your Trip</DialogTitle>
        <DialogContent className="space-y-4 pt-2">
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Create a <strong>Read-Only</strong> link to show your schedule, or a{" "}
            <strong>Group Trip Room</strong> link so friends can vote 👍/🤔/👎 on stops and log
            split expenses directly.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                perm: "EDIT" as const,
                title: "Group Trip Room",
                desc: "Friends can vote on stops & add shared expenses",
              },
              {
                perm: "VIEW" as const,
                title: "Read-Only Link",
                desc: "Friends can only view itinerary, map & stays",
              },
            ].map((opt) => {
              const selected = sharePermission === opt.perm;
              return (
                <button
                  key={opt.perm}
                  type="button"
                  onClick={() => setSharePermission(opt.perm)}
                  className={`p-3 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                    selected
                      ? "border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/35"
                      : "border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]"
                  }`}
                >
                  <p className="text-sm font-bold">{opt.title}</p>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          <Button
            variant="contained"
            onClick={createShareLink}
            disabled={creatingShare}
            startIcon={<Share2 className="w-4 h-4" />}
          >
            {creatingShare
              ? "Generating..."
              : sharePermission === "EDIT"
                ? "Create Group Trip Room Link"
                : "Create Read-Only Share Link"}
          </Button>

          {trip.shares.length > 0 && (
            <div className="space-y-2 pt-2">
              {trip.shares.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-2xl bg-[var(--m3-surface-container)] flex items-center justify-between gap-2"
                >
                  <div className="truncate text-xs">
                    <p className="font-mono truncate">/share/{s.shareToken}</p>
                    <p className="text-[var(--m3-on-surface-variant)]">
                      {s.isActive
                        ? s.permission === "EDIT"
                          ? "Active · Group Room (Vote & Split)"
                          : "Active · Read-only"
                        : "Revoked"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Copy className="w-3.5 h-3.5" />}
                      onClick={() => copyShareUrl(s.shareToken)}
                      disabled={!s.isActive}
                    >
                      Copy
                    </Button>
                    <Button
                      size="small"
                      color={s.isActive ? "error" : "primary"}
                      onClick={() => toggleShareActive(s.id, !s.isActive)}
                    >
                      {s.isActive ? "Revoke" : "Restore"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <OfflinePocketModal
        open={pocketOpen}
        onClose={() => setPocketOpen(false)}
        trip={trip}
      />
      <TripFlyoverModal
        open={flyoverOpen}
        onClose={() => setFlyoverOpen(false)}
        trip={trip}
      />
      <VoyagerWrappedModal
        open={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        trip={trip}
      />
    </div>
  );
}
