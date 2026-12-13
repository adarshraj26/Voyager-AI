"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  ExternalLink,
  MapPin,
  Navigation,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import type { SerializedActivity, SerializedItineraryDay, SerializedTrip } from "@/types/trip";

interface DayTimelineProps {
  tripId: string;
  currency: string;
  days: SerializedItineraryDay[];
  readOnly?: boolean;
  onTripUpdated: (trip: SerializedTrip) => void;
}

export function DayTimeline({
  tripId,
  currency,
  days,
  readOnly = false,
  onTripUpdated,
}: DayTimelineProps) {
  const { notify } = useNotification();
  const [selectedDayNum, setSelectedDayNum] = useState<number>(days[0]?.dayNumber ?? 1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [optimisticComplete, setOptimisticComplete] = useState<Record<string, boolean>>({});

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
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await patchActivity(
      {
        activityId: editing.id,
        startTime: editStart,
        endTime: editEnd,
        estimatedCost: Number(editCost) || 0,
        notes: editNotes || null,
        description: editDesc,
      },
      "Activity updated & budget recalculated"
    );
    setEditing(null);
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
          <Button
            variant="contained"
            size="small"
            startIcon={<Plus className="w-4 h-4" />}
            onClick={() => setAddOpen(true)}
          >
            Add Activity
          </Button>
        )}
      </div>

      {/* Day Header Card */}
      <Card>
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold">
              Day {activeDay.dayNumber}: {activeDay.title}
            </h2>
            {activeDay.description && (
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                {activeDay.description}
              </p>
            )}
            {activeDay.weatherNote && (
              <Chip size="small" label={activeDay.weatherNote} color="secondary" />
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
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
          </div>
        </CardContent>
      </Card>

      {/* Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-4 before:bottom-4 before:w-0.5 before:bg-[var(--m3-outline-variant)]">
        {activeDay.activities.map((act, idx) => {
          const isVerified = act.sourceStatus === "VERIFIED_PLACE";
          const isCompleted = optimisticComplete[act.id] ?? act.isCompleted;
          return (
            <div key={act.id} className="relative">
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
                sx={{
                  opacity: isCompleted ? 0.78 : 1,
                  transition: "opacity 160ms ease",
                }}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between">
                  <div className="flex gap-4 flex-1">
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

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--m3-on-surface-variant)] pt-1">
                        {act.address && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> {act.address}
                          </span>
                        )}
                        {idx > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Navigation className="w-3.5 h-3.5" /> {act.transportMode} ·{" "}
                            {act.distanceFromPrevKm} km ({act.travelDuration} min)
                          </span>
                        )}
                        <span>
                          Est. Cost:{" "}
                          <strong>{formatCurrency(act.estimatedCost, currency)}</strong>
                        </span>
                        <span>
                          Hours: {act.hoursVerified ? act.openingHours : "Unverified"}
                        </span>
                      </div>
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
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save Changes
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
