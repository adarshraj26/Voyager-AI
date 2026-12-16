"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BedDouble,
  Bot,
  Calendar,
  CalendarPlus,
  ChevronDown,
  Compass,
  Copy,
  Download,
  Edit3,
  Info,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Navigation,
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
  X,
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
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { useM3Theme } from "@/theme/ThemeProvider";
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
import { MotionFlightArcBanner, MotionTilt3DCard } from "@/components/ui/MotionGraphics";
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
  const { setActiveMoodDestination } = useM3Theme();
  const [trip, setTrip] = useState<SerializedTrip>(initialTrip);
  const [activeTab, setActiveTab] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Edit Trip Title modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(initialTrip.title);
  const [pocketOpen, setPocketOpen] = useState(false);
  const [flyoverOpen, setFlyoverOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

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

  useEffect(() => {
    setActiveMoodDestination(trip.destination);
    return () => setActiveMoodDestination(null);
  }, [setActiveMoodDestination, trip.destination]);

  useEffect(() => {
    const handler = (e: Event) => {
      const action = (e as CustomEvent<{ action?: string }>).detail?.action;
      if (!action) return;
      if (action === "tab:1") setActiveTab(1);
      else if (action === "tab:2") setActiveTab(2);
      else if (action === "tab:3") setActiveTab(3);
      else if (action === "assistant" && !readOnly) setAssistantOpen(true);
      else if (action === "flyover") setFlyoverOpen(true);
      else if (action === "wrapped") setWrappedOpen(true);
      else if (action === "pocket") setPocketOpen(true);
      else if (action === "whatsapp") {
        const text = formatTripForWhatsApp(trip);
        void navigator.clipboard.writeText(text);
        notify("WhatsApp itinerary summary copied to clipboard!", "success");
      }
    };

    window.addEventListener("voyager:trip-action", handler);
    return () => window.removeEventListener("voyager:trip-action", handler);
  }, [notify, readOnly, trip]);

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
      <MotionTilt3DCard maxTilt={3}>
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
          <MotionFlightArcBanner
            className="absolute top-4 right-4 w-56 sm:w-88 opacity-80 z-10"
            strokeColor="var(--m3-primary-container)"
            nodeColor="#FFFFFF"
          />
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
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<Bot className="w-4 h-4" />}
                  onClick={() => setAssistantOpen(true)}
                >
                  AI Assistant
                </Button>
              )}
              <Button
                variant="contained"
                size="small"
                color="secondary"
                startIcon={<Play className="w-4 h-4" />}
                onClick={() => setFlyoverOpen(true)}
              >
                Trip Flyover
              </Button>
              {!readOnly && (
                <Button
                  variant="outlined"
                  size="small"
                  sx={{ color: "#fff", borderColor: "rgba(255,255,255,0.5)" }}
                  startIcon={<Share2 className="w-4 h-4" />}
                  onClick={() => setShareOpen(true)}
                >
                  Share
                </Button>
              )}
              <Button
                variant="outlined"
                size="small"
                sx={{
                  color: "#fff",
                  borderColor: "rgba(255,255,255,0.5)",
                  backgroundColor: "rgba(0,0,0,0.28)",
                  backdropFilter: "blur(8px)",
                }}
                endIcon={<ChevronDown className="w-4 h-4" />}
                onClick={() => setToolsOpen(true)}
              >
                Tools & Export
              </Button>

              {/* Expressive Bento Trip Studio & Exports Sheet */}
              <Dialog
                open={toolsOpen}
                onClose={() => setToolsOpen(false)}
                fullWidth
                maxWidth="xs"
                slotProps={{
                  paper: {
                    sx: {
                      borderRadius: "28px",
                      backgroundColor: "var(--m3-surface-low)",
                      border: "1px solid var(--m3-outline-variant)",
                      backgroundImage: "none",
                      overflow: "hidden",
                    },
                  },
                }}
              >
                <div className="p-5 space-y-5">
                  {/* Sheet Header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-sm">
                        <Sparkles className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="font-bold text-base leading-tight text-[var(--m3-on-surface)]">
                          Trip Studio & Exports
                        </h3>
                        <p className="text-xs text-[var(--m3-on-surface-variant)]">
                          Offline access, calendar sync & sharing
                        </p>
                      </div>
                    </div>
                    <IconButton
                      size="small"
                      onClick={() => setToolsOpen(false)}
                      aria-label="Close tools menu"
                      sx={{
                        backgroundColor: "var(--m3-surface-container)",
                        border: "1px solid var(--m3-outline-variant)",
                      }}
                    >
                      <X className="w-4 h-4" />
                    </IconButton>
                  </div>

                  {/* Smart Experiences Stack */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)] px-1">
                      Smart Travel Tools
                    </p>
                    {[
                      {
                        title: "Voyager Wrapped",
                        subtitle: "9:16 Story poster & MVP awards",
                        badge: "PNG",
                        icon: Trophy,
                        bgTint: "var(--m3-primary-container)",
                        iconColor: "var(--m3-on-primary-container)",
                        action: () => setWrappedOpen(true),
                      },
                      {
                        title: "Offline Pocket Pack",
                        subtitle: "Schedule, hotel pin & SOS offline",
                        badge: "Cached",
                        icon: WifiOff,
                        bgTint: "var(--m3-secondary-container)",
                        iconColor: "var(--m3-secondary)",
                        action: () => setPocketOpen(true),
                      },
                      {
                        title: "Calendar Sync",
                        subtitle: "Export stops & map links to calendar",
                        badge: ".ics",
                        icon: CalendarPlus,
                        bgTint: "var(--m3-tertiary-container)",
                        iconColor: "var(--m3-tertiary)",
                        action: () => {
                          downloadTripIcs(trip);
                          notify("Calendar (.ics) file downloaded!", "success");
                        },
                      },
                    ].map((tool) => {
                      const ToolIcon = tool.icon;
                      return (
                        <button
                          key={tool.title}
                          type="button"
                          onClick={() => {
                            setToolsOpen(false);
                            tool.action();
                          }}
                          className="w-full p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] flex items-center justify-between gap-3 text-left transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: tool.bgTint,
                                color: tool.iconColor,
                              }}
                            >
                              <ToolIcon className="w-4.5 h-4.5" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[var(--m3-on-surface)] truncate">
                                {tool.title}
                              </p>
                              <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                                {tool.subtitle}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface-variant)]">
                              {tool.badge}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Share & Document Grid */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-secondary)] px-1">
                      Share & Documents
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          label: "Copy WhatsApp",
                          sub: "Formatted text",
                          icon: MessageCircle,
                          action: handleCopyWhatsApp,
                        },
                        {
                          label: "Send WhatsApp",
                          sub: "Open in chat",
                          icon: Share2,
                          action: handleOpenWhatsApp,
                        },
                        {
                          label: "Download PDF",
                          sub: "Full itinerary",
                          icon: Download,
                          action: () => exportTripToPdf(trip),
                        },
                        {
                          label: "Print View",
                          sub: "Clean layout",
                          icon: Printer,
                          action: () => window.print(),
                        },
                      ].map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                              setToolsOpen(false);
                              item.action();
                            }}
                            className="p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] flex flex-col items-start gap-2 text-left transition-all cursor-pointer"
                          >
                            <span className="w-8 h-8 rounded-xl bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] flex items-center justify-center text-[var(--m3-primary)]">
                              <ItemIcon className="w-4 h-4" />
                            </span>
                            <div>
                              <p className="text-xs font-bold text-[var(--m3-on-surface)]">
                                {item.label}
                              </p>
                              <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                                {item.sub}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!readOnly && (
                    <Button
                      fullWidth
                      variant="outlined"
                      startIcon={<Edit3 className="w-4 h-4" />}
                      onClick={() => {
                        setToolsOpen(false);
                        setEditTitle(trip.title);
                        setEditOpen(true);
                      }}
                      sx={{ borderRadius: 9999 }}
                    >
                      Edit Trip Title
                    </Button>
                  )}
                </div>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Tier switcher bar */}
        {!readOnly && (
          <div className="no-print px-4 sm:px-5 py-3 bg-[var(--m3-surface-low)] border-t border-[var(--m3-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Switch Budget Itinerary Plan:
            </span>
            <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto sm:flex sm:flex-wrap sm:gap-2">
              {(["LOW", "MEDIUM", "HIGH"] as BudgetTierType[]).map((tier) => {
                const b = trip.budgets.find((item) => item.budgetType === tier);
                const active = trip.selectedBudgetTier === tier;
                return (
                  <Button
                    key={tier}
                    size="small"
                    variant={active ? "contained" : "outlined"}
                    onClick={() => switchBudgetTier(tier)}
                    sx={{
                      px: { xs: 1, sm: 2 },
                      py: { xs: 0.6, sm: 0.7 },
                      fontSize: { xs: "0.7rem", sm: "0.8rem" },
                      minWidth: 0,
                    }}
                  >
                    <span className="truncate">
                      {tier} · {b ? formatCurrency(b.totalEstimatedCost, trip.currency) : ""}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </Card>
      </MotionTilt3DCard>

      {/* LIVE ON-TRIP AUTOPILOT STRIP */}
      <OnTripAutopilotStrip
        trip={trip}
        days={activeDays}
        accommodations={activeAccommodations}
      />

      {/* 6 DASHBOARD OVERVIEW BENTO CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: "Total Days",
            value: `${trip.totalDays} Days`,
            icon: Calendar,
            tint: "var(--m3-primary-container)",
            iconColor: "var(--m3-on-primary-container)",
          },
          {
            label: "Total Budget",
            value: formatCurrency(activeBudget?.totalEstimatedCost ?? 0, trip.currency),
            icon: Wallet,
            tint: "var(--m3-secondary-container)",
            iconColor: "var(--m3-secondary)",
          },
          {
            label: "Places & Stops",
            value: String(totalAttractions),
            icon: MapPin,
            tint: "var(--m3-tertiary-container)",
            iconColor: "var(--m3-tertiary)",
          },
          {
            label: "Route Distance",
            value: `${totalDistanceKm} km`,
            icon: Route,
            tint: "var(--m3-primary-container)",
            iconColor: "var(--m3-on-primary-container)",
          },
          {
            label: "Stay Est.",
            value: formatCurrency(activeBudget?.breakdown.accommodation ?? 0, trip.currency),
            icon: BedDouble,
            tint: "var(--m3-secondary-container)",
            iconColor: "var(--m3-secondary)",
          },
          {
            label: "Transit Est.",
            value: formatCurrency(activeBudget?.breakdown.transportation ?? 0, trip.currency),
            icon: Navigation,
            tint: "var(--m3-tertiary-container)",
            iconColor: "var(--m3-tertiary)",
          },
        ].map((kpi, idx) => {
          const KpiIcon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.045 }}
              whileHover={{ y: -3 }}
            >
              <Card
                className="h-full border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] transition-colors"
              >
                <CardContent className="p-3.5 flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: kpi.tint, color: kpi.iconColor }}
                  >
                    <KpiIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                      {kpi.label}
                    </p>
                    <p className="text-sm sm:text-base font-extrabold text-[var(--m3-on-surface)] truncate">
                      {kpi.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* FLOATING GLASS PILL-TAB DOCK */}
      <div
        className="no-print p-1.5 rounded-3xl sm:rounded-full border border-[var(--m3-outline-variant)] backdrop-blur-xl overflow-x-auto shadow-xs"
        style={{
          backgroundColor: "color-mix(in srgb, var(--m3-surface-low) 84%, transparent)",
        }}
        role="tablist"
        aria-label="Trip dashboard sections"
      >
        <div className="flex items-center gap-1 min-w-max">
          {[
            { idx: 0, label: "Overview", icon: Compass },
            { idx: 1, label: "Itinerary", icon: Calendar },
            { idx: 2, label: "Map View", icon: MapIcon },
            { idx: 3, label: "Budget & Split", icon: Wallet },
            { idx: 4, label: "Stays & Nearby", icon: BedDouble },
            { idx: 5, label: "Food & Cafés", icon: Utensils },
            { idx: 6, label: "Travel & Docs", icon: Info },
          ].map((tabItem) => {
            const TabIcon = tabItem.icon;
            const active = activeTab === tabItem.idx;
            return (
              <button
                key={tabItem.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tabItem.idx)}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "text-[var(--m3-on-primary)]"
                    : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="trip-dashboard-active-tab"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[var(--m3-primary)] shadow-sm"
                  />
                )}
                <TabIcon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                <span className="relative z-10">{tabItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB CONTENT */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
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
      </motion.div>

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
