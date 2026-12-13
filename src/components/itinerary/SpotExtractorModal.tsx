"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Clock,
  ExternalLink,
  Film,
  Link2,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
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
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import type { ExtractedTravelSpot } from "@/app/api/trips/[tripId]/extract-spots/route";
import type { SerializedItineraryDay, SerializedTrip } from "@/types/trip";

export function SpotExtractorModal({
  open,
  onClose,
  tripId,
  destination,
  currency,
  days,
  onTripUpdated,
}: {
  open: boolean;
  onClose: () => void;
  tripId: string;
  destination: string;
  currency: string;
  days: SerializedItineraryDay[];
  onTripUpdated: (trip: SerializedTrip) => void;
}) {
  const { notify } = useNotification();
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sourceTitle, setSourceTitle] = useState<string | null>(null);
  const [spots, setSpots] = useState<ExtractedTravelSpot[]>([]);
  const [daySelections, setDaySelections] = useState<Record<string, string>>({});
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedMap, setAddedMap] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceUrl.trim() && !rawText.trim()) {
      setErrorMsg("Paste a YouTube/blog/Reel URL or copy-pasted spots/captions.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/trips/${tripId}/extract-spots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl: sourceUrl.trim() || undefined,
          rawText: rawText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to extract spots.");
        return;
      }
      setSourceTitle(data.sourceTitle ?? null);
      const nextSpots: ExtractedTravelSpot[] = data.spots ?? [];
      setSpots(nextSpots);
      const defaults: Record<string, string> = {};
      for (const s of nextSpots) {
        const matchedDay =
          days.find((d) => d.dayNumber === s.suggestedDayNumber) ?? days[0];
        if (matchedDay) defaults[s.id] = matchedDay.id;
      }
      setDaySelections(defaults);
      setAddedMap({});
      notify(`Extracted ${nextSpots.length} spots with AI!`, "success");
    } catch {
      setErrorMsg("Network error extracting spots.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSpot = async (spot: ExtractedTravelSpot) => {
    const dayId = daySelections[spot.id] || days[0]?.id;
    const targetDay = days.find((d) => d.id === dayId) ?? days[0];
    if (!targetDay) return;

    setAddingId(spot.id);
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itineraryDayId: targetDay.id,
          placeName: spot.placeName,
          category: spot.category,
          address: `${spot.zone}, ${destination}`,
          startTime: spot.suggestedStartTime,
          endTime: spot.suggestedEndTime,
          duration: 90,
          estimatedCost: spot.estimatedCost,
          transportMode: spot.recommendedMode,
          description: spot.whyMentioned,
          recommendationReason: `Extracted from ${sourceTitle ?? "travel inspiration"} (${spot.zone})`,
          googleMapsUrl: spot.googleMapsUrl,
          sourceStatus: "USER_ADDED",
        }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        setAddedMap((prev) => ({ ...prev, [spot.id]: targetDay.dayNumber }));
        notify(`Added ${spot.placeName} to Day ${targetDay.dayNumber}`, "success");
      } else {
        notify(data.error ?? "Could not add spot", "error");
      }
    } catch {
      notify("Network error adding spot", "error");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <Film className="w-5 h-5 text-[var(--m3-primary)]" />
          Paste Travel Reel, Vlog or Blog → Extract Spots
        </span>
        <Chip size="small" color="primary" icon={<Sparkles className="w-3.5 h-3.5" />} label="Gemini Extractor" />
      </DialogTitle>

      <DialogContent className="space-y-4">
        <p className="text-xs sm:text-sm text-[var(--m3-on-surface-variant)]">
          Found places in a YouTube travel vlog, blog post, or Instagram Reel caption? Paste the
          URL or text below—AI will pull every beach, café, and hidden gem, tag its zone, and let
          you add it to your schedule in 1 click.
        </p>

        <form onSubmit={handleExtract} className="space-y-3">
          <TextField
            fullWidth
            size="small"
            type="url"
            label="YouTube Vlog / Blog / Public URL (Optional)"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or travel blog link"
            slotProps={{
              input: {
                startAdornment: <Link2 className="w-4 h-4 mr-2 text-[var(--m3-primary)] shrink-0" />,
              },
            }}
          />

          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            label="Or Paste Reel Captions / Spot List / Notes"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder='e.g. "Goa must-dos: Artjuna Cafe in Anjuna, Kakolem Beach secret cove in South Goa, Fontainhas bakery walk, and Gunpowder Assagao!"'
          />

          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setRawText(
                  `Hidden gems for ${destination}: Artjuna Garden Cafe, Cabo de Rama cliff sunset point, Gunpowder Assagao Courtyard, Fontainhas Latin Quarter bakery walk, and Mapusa Friday Market`
                )
              }
              className="text-xs font-semibold text-[var(--m3-primary)] hover:underline cursor-pointer"
            >
              Try sample caption list
            </button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              startIcon={
                loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />
              }
            >
              {loading ? "Extracting Spots..." : "Extract Spots with AI"}
            </Button>
          </div>
        </form>

        {spots.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
            {sourceTitle && (
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                Extracted from: {sourceTitle} ({spots.length} spots)
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {spots.map((spot, idx) => {
                const addedDay = addedMap[spot.id];
                const selectedDayId = daySelections[spot.id] || days[0]?.id || "";
                return (
                  <motion.div
                    key={spot.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.03 }}
                  >
                    <Card className="h-full border border-[var(--m3-outline-variant)] flex flex-col justify-between">
                      <CardContent className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Chip size="small" label={spot.category} color="secondary" />
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-primary)]">
                            <MapPin className="w-3 h-3" /> {spot.zone}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm">{spot.placeName}</h4>
                        <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                          {spot.whyMentioned}
                        </p>
                        <div className="flex flex-wrap items-center justify-between text-[11px] text-[var(--m3-on-surface-variant)] pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {spot.suggestedStartTime}–{spot.suggestedEndTime}
                          </span>
                          <strong>
                            {spot.estimatedCost === 0
                              ? "Free"
                              : formatCurrency(spot.estimatedCost, currency)}
                          </strong>
                        </div>
                      </CardContent>
                      <div className="px-3.5 pb-3 pt-2 border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
                        <Button
                          component="a"
                          href={spot.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          variant="text"
                          endIcon={<ExternalLink className="w-3 h-3" />}
                        >
                          Maps
                        </Button>
                        <div className="flex items-center gap-1.5">
                          <TextField
                            select
                            size="small"
                            value={selectedDayId}
                            onChange={(e) =>
                              setDaySelections((prev) => ({
                                ...prev,
                                [spot.id]: e.target.value,
                              }))
                            }
                            sx={{ minWidth: 84 }}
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
                            disabled={addingId === spot.id}
                            onClick={() => handleAddSpot(spot)}
                            startIcon={
                              addingId === spot.id ? (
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
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}
