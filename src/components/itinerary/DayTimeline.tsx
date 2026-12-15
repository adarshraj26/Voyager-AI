"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  CloudRain,
  Edit3,
  ExternalLink,
  Film,
  GripVertical,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Route,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useNotification } from "@/components/ui/NotificationProvider";
import { SpotExtractorModal } from "@/components/itinerary/SpotExtractorModal";
import { formatCurrency } from "@/lib/utilities/currency";
import type {
  SerializedActivity,
  SerializedItineraryDay,
  SerializedTrip,
  VoteOption,
} from "@/types/trip";

interface DayTimelineProps {
  tripId: string;
  destination: string;
  currency: string;
  days: SerializedItineraryDay[];
  readOnly?: boolean;
  collaborativeToken?: string;
  votesMap?: Record<string, Record<string, VoteOption>>;
  defaultVoterName?: string;
  onTripUpdated: (trip: SerializedTrip) => void;
}

export function DayTimeline({
  tripId,
  destination,
  currency,
  days,
  readOnly = false,
  collaborativeToken,
  votesMap = {},
  defaultVoterName = "You",
  onTripUpdated,
}: DayTimelineProps) {
  const { notify } = useNotification();
  const [selectedDayNum, setSelectedDayNum] = useState<number>(days[0]?.dayNumber ?? 1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [optimisticComplete, setOptimisticComplete] = useState<Record<string, boolean>>({});
  const [planBBusy, setPlanBBusy] = useState<"RAIN_PROOF" | "LESS_PACKED" | null>(null);
  const [optimizingRoute, setOptimizingRoute] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [extractorOpen, setExtractorOpen] = useState(false);

  // Delayed Bus / Shift Arrival Time Auto-Reschedule Dialog
  const [delayModalOpen, setDelayModalOpen] = useState(false);
  const [delayAnchorId, setDelayAnchorId] = useState<string>("");
  const [delayNewStart, setDelayNewStart] = useState<string>("11:00");
  const [delayReason, setDelayReason] = useState<string>("Bus / train arriving later than planned");
  const [delayBusy, setDelayBusy] = useState(false);
  const [voterName, setVoterName] = useState(defaultVoterName);
  const [votingActivityId, setVotingActivityId] = useState<string | null>(null);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  // Add Activity Dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<SerializedActivity["category"]>("ACTIVITY");
  const [newStart, setNewStart] = useState("15:00");
  const [newEnd, setNewEnd] = useState("16:30");
  const [newCost, setNewCost] = useState("0");
  const [newTransport, setNewTransport] = useState("Walk");
  const [newDesc, setNewDesc] = useState("");

  // Edit Activity Dialog
  const [editing, setEditing] = useState<SerializedActivity | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editCost, setEditCost] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCascadeDay, setEditCascadeDay] = useState(true);

  const activeDay = days.find((d) => d.dayNumber === selectedDayNum) ?? days[0];

  const patchActivity = async (payload: Record<string, unknown>, successMsg?: string) => {
    setBusyId(String(payload.activityId ?? "busy"));
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to update activity", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      if (successMsg) notify(successMsg, "success");
    } catch {
      notify("Network error updating activity", "error");
    } finally {
      setBusyId(null);
    }
  };

  const deleteActivity = async (activityId: string) => {
    setBusyId(activityId);
    try {
      const res = await fetch(
        `/api/trips/${tripId}/activities?activityId=${encodeURIComponent(activityId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to remove activity", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      notify("Activity removed and budget updated", "info");
    } catch {
      notify("Network error removing activity", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay) return;
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itineraryDayId: activeDay.id,
          placeName: newName,
          category: newCategory,
          startTime: newStart,
          endTime: newEnd,
          duration: 90,
          estimatedCost: Number(newCost) || 0,
          transportMode: newTransport,
          description: newDesc || "Custom stop added to itinerary.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Could not add activity", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      setAddOpen(false);
      setNewName("");
      setNewDesc("");
      notify("Activity added to Day " + activeDay.dayNumber, "success");
    } catch {
      notify("Network error adding activity", "error");
    }
  };

  const openEditModal = (act: SerializedActivity) => {
    setEditing(act);
    setEditStart(act.startTime);
    setEditEnd(act.endTime);
    setEditCost(String(act.estimatedCost));
    setEditNotes(act.notes ?? "");
    setEditDesc(act.description);
    setEditCascadeDay(true);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !activeDay) return;
    const timingChanged = editStart !== editing.startTime || editEnd !== editing.endTime;

    await patchActivity(
      {
        activityId: editing.id,
        startTime: editStart,
        endTime: editEnd,
        estimatedCost: Number(editCost) || 0,
        notes: editNotes || null,
        description: editDesc,
      },
      timingChanged && editCascadeDay ? undefined : "Activity updated & budget recalculated"
    );

    if (timingChanged && editCascadeDay) {
      setDelayBusy(true);
      try {
        const res = await fetch(`/api/trips/${tripId}/reschedule-day`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dayId: activeDay.id,
            anchorActivityId: editing.id,
            newStartTime: editStart,
            newEndTime: editEnd,
            reason: `User shifted "${editing.placeName}" from ${editing.startTime} to ${editStart}`,
          }),
        });
        const data = await res.json();
        if (res.ok && data.trip) {
          onTripUpdated(data.trip);
          notify(data.changeSummary ?? "Day schedule automatically updated!", "success");
        }
      } catch {
        notify("Updated activity timing (auto-cascade unavailable)", "info");
      } finally {
        setDelayBusy(false);
      }
    }
    setEditing(null);
  };

  const openDelayModal = () => {
    if (!activeDay || activeDay.activities.length === 0) return;
    const preferredAnchor =
      activeDay.activities.find(
        (a) =>
          a.category === "TRANSIT" ||
          /arrival|bus|train|flight|check[- ]?in|pickup/i.test(a.placeName)
      ) ?? activeDay.activities[0];
    setDelayAnchorId(preferredAnchor.id);
    setDelayNewStart("11:00");
    setDelayModalOpen(true);
  };

  const handleDelayReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay || !delayAnchorId) return;
    setDelayBusy(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/reschedule-day`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayId: activeDay.id,
          anchorActivityId: delayAnchorId,
          newStartTime: delayNewStart,
          reason: delayReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to reschedule day", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      setDelayModalOpen(false);
      notify(data.changeSummary ?? `Day ${activeDay.dayNumber} rescheduled cleanly!`, "success");
    } catch {
      notify("Network error rescheduling day", "error");
    } finally {
      setDelayBusy(false);
    }
  };

  const handleOptimizeRoute = async () => {
    if (!activeDay || optimizingRoute || readOnly) return;
    setOptimizingRoute(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/optimize-route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayId: activeDay.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Route optimization failed", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      if (data.reordered && data.savedKm > 0) {
        notify(
          `Optimized Day ${activeDay.dayNumber}: saved ${data.savedKm} km & ~${data.savedMinutes}m transit!`,
          "success"
        );
      } else {
        notify(`Day ${activeDay.dayNumber} route is already in optimal order!`, "info");
      }
    } catch {
      notify("Network error optimizing route", "error");
    } finally {
      setOptimizingRoute(false);
    }
  };

  const handleDropReorder = async (targetId: string) => {
    if (!draggedId || !activeDay || draggedId === targetId || readOnly) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = activeDay.activities.map((a) => a.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = [...ids];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    setDraggedId(null);
    setDragOverId(null);
    await patchActivity(
      { activityId: draggedId, reorderIds: reordered },
      "Reordered activity sequence"
    );
  };

  const canVote = !readOnly || Boolean(collaborativeToken);

  const handlePlanB = async (mode: "RAIN_PROOF" | "LESS_PACKED") => {
    if (!activeDay || planBBusy || readOnly) return;
    setPlanBBusy(mode);
    try {
      const res = await fetch(`/api/trips/${tripId}/plan-b`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayId: activeDay.id, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Plan B optimization failed", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      notify(
        data.swapSummary ||
          (mode === "RAIN_PROOF"
            ? `Day ${activeDay.dayNumber} switched to Rain-Proof Plan B!`
            : `Day ${activeDay.dayNumber} paced smoothly!`),
        "success"
      );
    } catch {
      notify("Network error applying Plan B", "error");
    } finally {
      setPlanBBusy(null);
    }
  };

  const handleVote = async (activityId: string, option: VoteOption) => {
    if (!canVote) return;
    const cleanName = voterName.trim() || "Traveller";
    const currentVote = votesMap[activityId]?.[cleanName] ?? null;
    const nextVote = currentVote === option ? null : option;

    setVotingActivityId(activityId);
    try {
      const endpoint = collaborativeToken
        ? `/api/share/${collaborativeToken}/vote`
        : `/api/trips/${tripId}/vote`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityId,
          voterName: cleanName,
          vote: nextVote,
        }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
      } else {
        notify(data.error ?? "Could not save vote", "error");
      }
    } catch {
      notify("Failed to record vote", "error");
    } finally {
      setVotingActivityId(null);
    }
  };

  if (!activeDay) {
    return <p className="text-sm text-[var(--m3-on-surface-variant)]">No days found.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Day Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {days.map((d) => {
            const active = d.dayNumber === activeDay.dayNumber;
            return (
              <Button
                key={d.id}
                variant={active ? "contained" : "outlined"}
                size="small"
                onClick={() => setSelectedDayNum(d.dayNumber)}
              >
                Day {d.dayNumber} · {d.date.slice(5, 10)}
              </Button>
            );
          })}
        </div>
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              size="small"
              startIcon={<Film className="w-4 h-4" />}
              onClick={() => setExtractorOpen(true)}
            >
              Paste Reel / Vlog / Blog
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<Plus className="w-4 h-4" />}
              onClick={() => setAddOpen(true)}
            >
              Add Activity
            </Button>
          </div>
        )}
      </div>

      {/* Collaborative Voter Bar */}
      {collaborativeToken && (
        <Card className="border border-[var(--m3-primary-container)] bg-[var(--m3-surface-low)]">
          <CardContent className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <strong className="text-[var(--m3-primary)]">Group Trip Room Active:</strong>{" "}
              Vote 👍 Must-Do, 🤔 Maybe, or 👎 Skip on any activity below—and add shared expenses in
              Budget Breakdown!
            </div>
            <TextField
              size="small"
              label="Your Name for Voting"
              value={voterName}
              onChange={(e) => setVoterName(e.target.value)}
              sx={{ width: 190 }}
            />
          </CardContent>
        </Card>
      )}

      {/* Day Header Card */}
      <Card>
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">
                Day {activeDay.dayNumber}: {activeDay.title}
              </h2>
              {activeDay.weatherNote &&
                /rain|shower|drizzle|storm/i.test(activeDay.weatherNote) && (
                  <Chip
                    size="small"
                    color="warning"
                    icon={<CloudRain className="w-3.5 h-3.5" />}
                    label="Rain Expected — Plan B Recommended"
                  />
                )}
            </div>
            {activeDay.description && (
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                {activeDay.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {activeDay.weatherNote && (
                <Chip size="small" label={activeDay.weatherNote} color="secondary" />
              )}
              {!readOnly && (
                <>
                  <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    disabled={planBBusy !== null}
                    onClick={() => handlePlanB("RAIN_PROOF")}
                    startIcon={
                      planBBusy === "RAIN_PROOF" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudRain className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {planBBusy === "RAIN_PROOF" ? "Swapping Indoor..." : "Rain-Proof Day"}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={planBBusy !== null}
                    onClick={() => handlePlanB("LESS_PACKED")}
                    startIcon={
                      planBBusy === "LESS_PACKED" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {planBBusy === "LESS_PACKED" ? "Relaxing Pace..." : "Make Less Packed"}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={optimizingRoute || activeDay.activities.length < 3}
                    onClick={handleOptimizeRoute}
                    startIcon={
                      optimizingRoute ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Route className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {optimizingRoute ? "Optimizing..." : "Optimize Route"}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    disabled={delayBusy || activeDay.activities.length === 0}
                    onClick={openDelayModal}
                    startIcon={<Bus className="w-3.5 h-3.5" />}
                  >
                    Bus / Arrival Delayed?
                  </Button>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="px-3.5 py-2 rounded-2xl bg-[var(--m3-surface-container)]">
              <span className="text-[var(--m3-on-surface-variant)] block">Day Est.</span>
              <strong className="text-sm text-[var(--m3-primary)]">
                {formatCurrency(activeDay.estimatedDayCost, currency)}
              </strong>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-[var(--m3-surface-container)]">
              <span className="text-[var(--m3-on-surface-variant)] block">Route Transit</span>
              <strong className="text-sm">
                {activeDay.totalDistanceKm} km · {activeDay.totalTravelMinutes}m
              </strong>
            </div>
            {activeDay.activities.length >= 2 && (
              <Button
                component="a"
                href={(() => {
                  const pts = activeDay.activities.map((a) =>
                    a.latitude && a.longitude
                      ? `${a.latitude},${a.longitude}`
                      : encodeURIComponent(a.address || a.placeName)
                  );
                  const origin = pts[0];
                  const dest = pts[pts.length - 1];
                  const wp = pts.slice(1, -1).join("|");
                  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${wp ? `&waypoints=${encodeURIComponent(wp)}` : ""}`;
                })()}
                target="_blank"
                rel="noopener noreferrer"
                size="small"
                variant="outlined"
                startIcon={<Navigation className="w-3.5 h-3.5" />}
              >
                Open Day in Maps
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {(planBBusy || optimizingRoute || delayBusy) && (
        <div className="relative overflow-hidden rounded-2xl border border-[var(--m3-primary)]/50 bg-[var(--m3-primary-container)]/25 p-4 flex items-center gap-3.5">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            className="w-9 h-9 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shrink-0"
          >
            <Sparkles className="w-4 h-4" />
          </motion.div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs font-bold text-[var(--m3-primary)]">
              {planBBusy === "RAIN_PROOF"
                ? `Re-engineering Day ${activeDay.dayNumber} for Rain-Proof Indoor Stops...`
                : planBBusy === "LESS_PACKED"
                  ? `Relaxing Day ${activeDay.dayNumber} Schedule & Pacing...`
                  : optimizingRoute
                    ? `Computing Optimal Nearest-Neighbor Route for Day ${activeDay.dayNumber}...`
                    : `AI is Cascading Arrival Timings & Meals Across Day ${activeDay.dayNumber}...`}
            </p>
            <div className="h-1 w-full rounded-full bg-[var(--m3-surface-container)] overflow-hidden">
              <motion.div
                animate={{ x: ["-100%", "150%"] }}
                transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[var(--m3-primary)] to-[var(--m3-secondary)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-4 before:bottom-4 before:w-0.5 before:bg-[var(--m3-outline-variant)]">
        {activeDay.activities.map((act, idx) => {
          const isVerified = act.sourceStatus === "VERIFIED_PLACE";
          const isCompleted = optimisticComplete[act.id] ?? act.isCompleted;
          return (
            <div key={act.id} className="relative space-y-2">
              {idx > 0 && (act.travelDuration > 0 || act.distanceFromPrevKm > 0) && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                  <Navigation className="w-3 h-3 text-[var(--m3-primary)]" />
                  <span>
                    {act.travelDuration}m · {act.transportMode}
                    {act.distanceFromPrevKm > 0 ? ` · ${act.distanceFromPrevKm} km from prev stop` : ""}
                  </span>
                </div>
              )}
              <span
                className={`absolute -left-6 sm:-left-8 top-5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border-2 ${
                  isCompleted
                    ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]"
                    : "bg-[var(--m3-surface-lowest)] text-[var(--m3-primary)] border-[var(--m3-primary)]"
                }`}
              >
                {idx + 1}
              </span>

              <Card
                draggable={!readOnly}
                onDragStart={() => setDraggedId(act.id)}
                onDragOver={(e) => {
                  if (!readOnly && draggedId && draggedId !== act.id) {
                    e.preventDefault();
                    setDragOverId(act.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverId === act.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropReorder(act.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                sx={{
                  opacity: isCompleted ? 0.78 : draggedId === act.id ? 0.5 : 1,
                  transition: "opacity 160ms ease, border-color 160ms ease",
                  border:
                    dragOverId === act.id
                      ? "2px dashed var(--m3-primary)"
                      : undefined,
                }}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between">
                  <div className="flex gap-3 sm:gap-4 flex-1">
                    {!readOnly && (
                      <span
                        title="Drag to reorder activity"
                        className="hidden sm:flex items-center self-start pt-1 text-[var(--m3-on-surface-variant)]/60 hover:text-[var(--m3-primary)] cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                    )}
                    {act.photoUrl && (
                      <img
                        src={act.photoUrl}
                        alt={act.placeName}
                        loading="lazy"
                        className="hidden sm:block w-24 h-24 rounded-2xl object-cover shrink-0 bg-[var(--m3-surface-container)]"
                      />
                    )}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
                          <Clock className="w-3 h-3" /> {act.startTime} – {act.endTime}
                        </span>
                        <Chip size="small" label={act.category} variant="outlined" />
                        <Chip
                          size="small"
                          icon={
                            isVerified ? (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            ) : (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            )
                          }
                          label={isVerified ? "Verified Place" : "Estimated / Custom"}
                          color={isVerified ? "primary" : "default"}
                          variant="outlined"
                        />
                      </div>

                      <h3
                        className={`text-lg font-bold ${
                          isCompleted ? "line-through" : ""
                        }`}
                      >
                        {act.placeName}
                      </h3>

                      <p className="text-sm text-[var(--m3-on-surface-variant)]">
                        {act.description}
                      </p>

                      {act.recommendationReason && (
                        <p className="text-xs text-[var(--m3-primary)] font-medium">
                          Why recommended: {act.recommendationReason}
                        </p>
                      )}

                      {act.notes && (
                        <p className="text-xs px-3 py-1.5 rounded-xl bg-[var(--m3-tertiary-container)] text-[var(--m3-on-tertiary-container)]">
                          Note: {act.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)]">
                          Est.{" "}
                          <strong className="text-[var(--m3-primary)]">
                            {act.estimatedCost > 0
                              ? formatCurrency(act.estimatedCost, currency)
                              : "Free"}
                          </strong>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDetails((prev) => ({
                              ...prev,
                              [act.id]: !prev[act.id],
                            }))
                          }
                          className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-[var(--m3-primary)] cursor-pointer"
                        >
                          {expandedDetails[act.id] ? "Hide Details" : "Address & Hours"}
                          {expandedDetails[act.id] ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div
                        className={`${
                          expandedDetails[act.id] ? "flex" : "hidden sm:flex"
                        } flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--m3-on-surface-variant)] pt-1`}
                      >
                        {act.address && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--m3-primary)]" />{" "}
                            {act.address}
                          </span>
                        )}
                        {idx > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Navigation className="w-3.5 h-3.5 shrink-0" /> {act.transportMode} ·{" "}
                            {act.distanceFromPrevKm} km ({act.travelDuration} min)
                          </span>
                        )}
                        <span>
                          Hours: {act.hoursVerified ? act.openingHours : "Unverified"}
                        </span>
                      </div>

                      {/* Group Voting Pill Strip */}
                      {(() => {
                        const actVotes = votesMap[act.id] ?? {};
                        const entries = Object.values(actVotes);
                        const mustCount = entries.filter((v) => v === "MUST_DO").length;
                        const maybeCount = entries.filter((v) => v === "MAYBE").length;
                        const skipCount = entries.filter((v) => v === "SKIP").length;
                        const myVote = actVotes[voterName.trim() || "You"] ?? null;
                        if (!canVote && entries.length === 0) return null;

                        const voteButtons: Array<{
                          key: VoteOption;
                          emoji: string;
                          label: string;
                          count: number;
                        }> = [
                          { key: "MUST_DO", emoji: "👍", label: "Must-Do", count: mustCount },
                          { key: "MAYBE", emoji: "🤔", label: "Maybe", count: maybeCount },
                          { key: "SKIP", emoji: "👎", label: "Skip", count: skipCount },
                        ];

                        return (
                          <div className="pt-2 flex flex-wrap items-center gap-1.5">
                            {voteButtons.map((vb) => {
                              const active = myVote === vb.key;
                              return (
                                <button
                                  key={vb.key}
                                  type="button"
                                  disabled={!canVote || votingActivityId === act.id}
                                  onClick={() => handleVote(act.id, vb.key)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border transition-all cursor-pointer ${
                                    active
                                      ? "bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-[var(--m3-primary)]"
                                      : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                                  }`}
                                >
                                  <span>{vb.emoji}</span>
                                  <span>{vb.label}</span>
                                  {vb.count > 0 && (
                                    <span className="ml-0.5 font-bold text-[var(--m3-primary)]">
                                      {vb.count}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Action column */}
                  <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                      {act.googleMapsUrl && (
                        <Button
                          component="a"
                          href={act.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          variant="outlined"
                          endIcon={<ExternalLink className="w-3.5 h-3.5" />}
                        >
                          Directions
                        </Button>
                      )}
                    </div>

                    {!readOnly && (
                      <div className="flex items-center gap-0.5">
                        <Tooltip title={isCompleted ? "Mark incomplete" : "Mark completed"}>
                          <IconButton
                            size="small"
                            onClick={() => {
                              const nextVal = !isCompleted;
                              setOptimisticComplete((prev) => ({
                                ...prev,
                                [act.id]: nextVal,
                              }));
                              patchActivity({
                                activityId: act.id,
                                isCompleted: nextVal,
                              });
                            }}
                            aria-label="Toggle completed"
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-4 h-4 text-[var(--m3-primary)]" />
                            ) : (
                              <Circle className="w-4 h-4" />
                            )}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Move earlier">
                          <span>
                            <IconButton
                              size="small"
                              disabled={idx === 0 || busyId === act.id}
                              onClick={() =>
                                patchActivity({ activityId: act.id, moveDirection: "UP" })
                              }
                              aria-label="Move activity up"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Move later">
                          <span>
                            <IconButton
                              size="small"
                              disabled={
                                idx === activeDay.activities.length - 1 || busyId === act.id
                              }
                              onClick={() =>
                                patchActivity({ activityId: act.id, moveDirection: "DOWN" })
                              }
                              aria-label="Move activity down"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Edit activity & notes">
                          <IconButton
                            size="small"
                            onClick={() => openEditModal(act)}
                            aria-label="Edit activity"
                          >
                            <Edit3 className="w-4 h-4" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Remove activity">
                          <IconButton
                            size="small"
                            color="error"
                            disabled={busyId === act.id}
                            onClick={() => deleteActivity(act.id)}
                            aria-label="Remove activity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Add Activity Dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleAddSubmit}>
          <DialogTitle>Add Activity to Day {activeDay.dayNumber}</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <TextField
              fullWidth
              required
              label="Place / Activity Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                select
                label="Category"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as SerializedActivity["category"])
                }
              >
                <MenuItem value="ATTRACTION">Attraction</MenuItem>
                <MenuItem value="RESTAURANT">Restaurant</MenuItem>
                <MenuItem value="MARKET">Market</MenuItem>
                <MenuItem value="ACTIVITY">Activity</MenuItem>
                <MenuItem value="TRANSIT">Transit</MenuItem>
              </TextField>
              <TextField
                type="number"
                label={`Estimated Cost (${currency})`}
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
              />
              <TextField
                type="time"
                label="Start Time"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                type="time"
                label="End Time"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </div>
            <TextField
              fullWidth
              label="Transport Mode"
              value={newTransport}
              onChange={(e) => setNewTransport(e.target.value)}
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Add to Day {activeDay.dayNumber}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Activity Dialog */}
      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <form onSubmit={handleEditSave}>
          <DialogTitle>Edit {editing?.placeName}</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <TextField
                type="time"
                label="Start Time"
                value={editStart}
                onChange={(e) => setEditStart(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                type="time"
                label="End Time"
                value={editEnd}
                onChange={(e) => setEditEnd(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                type="number"
                label={`Cost (${currency})`}
                value={editCost}
                onChange={(e) => setEditCost(e.target.value)}
              />
            </div>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Description"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Personal Notes"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Ticket reference, dress code, or reminder..."
            />
            {editing && (editStart !== editing.startTime || editEnd !== editing.endTime) && (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={editCascadeDay}
                    onChange={(e) => setEditCascadeDay(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <span className="text-xs font-medium">
                    Auto-reschedule subsequent stops & meals on Day {activeDay.dayNumber} with AI
                  </span>
                }
              />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={delayBusy}>
              {delayBusy ? "Rescheduling Day..." : "Save Changes"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delayed Arrival / Shift Transit Time & AI Auto-Reschedule Dialog */}
      <Dialog
        open={delayModalOpen}
        onClose={() => !delayBusy && setDelayModalOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <form onSubmit={handleDelayReschedule}>
          <DialogTitle className="flex items-center gap-2">
            <Bus className="w-5 h-5 text-[var(--m3-primary)]" />
            Shift Arrival / Bus Timing (Day {activeDay.dayNumber})
          </DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
              Arriving at 10:00 or 11:00 instead of 08:00? Pick your updated stop time below and AI
              will automatically adjust check-in, meals, and sightseeing for the rest of Day{" "}
              {activeDay.dayNumber}.
            </p>
            <TextField
              select
              fullWidth
              label="Which stop / transit shifted?"
              value={delayAnchorId}
              onChange={(e) => setDelayAnchorId(e.target.value)}
            >
              {activeDay.activities.map((a, i) => (
                <MenuItem key={a.id} value={a.id}>
                  #{i + 1} · {a.startTime} — {a.placeName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              type="time"
              fullWidth
              required
              label="New Start Time"
              value={delayNewStart}
              onChange={(e) => setDelayNewStart(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                Quick Reason:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Bus / train arriving late",
                  "Flight delayed",
                  "Starting relaxed morning",
                ].map((preset) => (
                  <Chip
                    key={preset}
                    size="small"
                    label={preset}
                    clickable
                    color={delayReason === preset ? "primary" : "default"}
                    variant={delayReason === preset ? "filled" : "outlined"}
                    onClick={() => setDelayReason(preset)}
                  />
                ))}
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDelayModalOpen(false)} disabled={delayBusy}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={delayBusy}
              startIcon={
                delayBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />
              }
            >
              {delayBusy ? "Adjusting Schedule..." : "Auto-Reschedule Day"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Paste Reel / Vlog / Blog Spot Extractor Modal */}
      {!readOnly && (
        <SpotExtractorModal
          open={extractorOpen}
          onClose={() => setExtractorOpen(false)}
          tripId={tripId}
          destination={destination}
          currency={currency}
          days={days}
          onTripUpdated={onTripUpdated}
        />
      )}
    </div>
  );
}
