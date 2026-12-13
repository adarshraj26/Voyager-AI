"use client";

import React, { useState } from "react";
import {
  BedDouble,
  CheckSquare,
  CloudRain,
  ExternalLink,
  FileCheck2,
  Link2,
  MapPin,
  Paperclip,
  PhoneCall,
  Plus,
  ShieldAlert,
  Square,
  Sun,
  Trash2,
  Upload,
  Utensils,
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
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { BookedHotelExplorer } from "@/components/trip/BookedHotelExplorer";
import { formatCurrency } from "@/lib/utilities/currency";
import { getIndiaArrivalHubGuide } from "@/lib/utilities/india-arrival-hub";
import type {
  DocumentChecklistItem,
  SerializedAccommodation,
  SerializedItineraryDay,
  SerializedTrip,
} from "@/types/trip";

export function AccommodationsTab({
  tripId,
  tripDestination,
  accommodations,
  days,
  currency,
  totalDays,
  readOnly,
  onTripUpdated,
}: {
  tripId: string;
  tripDestination: string;
  accommodations: SerializedAccommodation[];
  days: SerializedItineraryDay[];
  currency: string;
  totalDays: number;
  readOnly: boolean;
  onTripUpdated: (trip: SerializedTrip) => void;
}) {
  const nights = Math.max(1, totalDays - 1);
  const bookedHotels = accommodations.filter((a) => !a.isEstimatedPrice);
  const suggestedHotels = accommodations.filter((a) => a.isEstimatedPrice);

  return (
    <div className="space-y-6">
      <BookedHotelExplorer
        tripId={tripId}
        tripDestination={tripDestination}
        currency={currency}
        days={days}
        bookedHotels={bookedHotels}
        readOnly={readOnly}
        onTripUpdated={onTripUpdated}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">AI-Suggested Stays for Your Budget Tier</h3>
          <Chip size="small" variant="outlined" label="Estimated Prices · Not Booked" />
        </div>

        <Alert severity="info">
          Suggested accommodation options below are tailored to your selected budget tier. Price
          figures are estimates—no booking has been made. Check live availability via external
          links.
        </Alert>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {suggestedHotels.map((stay) => (
          <Card key={stay.id} className="flex flex-col justify-between">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="w-10 h-10 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                  <BedDouble className="w-5 h-5" />
                </span>
                <Chip size="small" label={stay.category} color="secondary" />
              </div>
              <h3 className="text-lg font-bold">{stay.name}</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)] flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--m3-primary)]" />
                <span>{stay.address}</span>
              </p>
              {stay.description && (
                <p className="text-sm text-[var(--m3-on-surface-variant)]">{stay.description}</p>
              )}
              <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-1 text-xs">
                <p>
                  Est. per night:{" "}
                  <strong className="text-sm text-[var(--m3-primary)]">
                    {formatCurrency(stay.priceEstimate, currency)}
                  </strong>{" "}
                  (est.)
                </p>
                <p className="text-[var(--m3-on-surface-variant)]">
                  Est. {nights}-night stay:{" "}
                  <strong>{formatCurrency(stay.priceEstimate * nights, currency)}</strong>
                  {stay.rating ? ` · ★ ${stay.rating}` : ""}
                </p>
              </div>
            </CardContent>
            <div className="px-5 pb-5">
              <Button
                component="a"
                href={
                  stay.bookingUrl ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    stay.name + " " + stay.address
                  )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                fullWidth
                variant="outlined"
                endIcon={<ExternalLink className="w-4 h-4" />}
              >
                Check External Availability
              </Button>
            </div>
          </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FoodAndRestaurantsTab({
  days,
  currency,
  foodPreference,
}: {
  days: SerializedItineraryDay[];
  currency: string;
  foodPreference: string;
}) {
  const restaurants = days.flatMap((d) =>
    d.activities
      .filter((a) => a.category === "RESTAURANT" || a.category === "MARKET")
      .map((a) => ({ ...a, dayNumber: d.dayNumber }))
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Food & Restaurant Recommendations</h2>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Dining stops embedded along your daily clusters · Dietary setting:{" "}
            <strong>{foodPreference}</strong>
          </p>
        </div>
      </div>

      {restaurants.length === 0 ? (
        <Alert severity="info">
          No dining stops listed in this tier yet. Add one in Day-by-Day Itinerary or ask the AI
          Assistant!
        </Alert>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {restaurants.map((rest) => (
            <Card key={rest.id}>
              <CardContent className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <Utensils className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-bold">{rest.placeName}</h3>
                      <p className="text-xs text-[var(--m3-on-surface-variant)]">
                        Day {rest.dayNumber} · {rest.startTime}–{rest.endTime}
                      </p>
                    </div>
                  </div>
                  <Chip
                    size="small"
                    label={formatCurrency(rest.estimatedCost, currency)}
                    color="primary"
                  />
                </div>
                <p className="text-sm text-[var(--m3-on-surface-variant)]">{rest.description}</p>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Hours: {rest.hoursVerified ? rest.openingHours : "Hours unverified"} ·{" "}
                  {rest.address || "Address unverified"}
                </p>
                {rest.googleMapsUrl && (
                  <Button
                    component="a"
                    href={rest.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="small"
                    variant="outlined"
                    endIcon={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Google Maps Directions
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function TravelInfoTab({
  trip,
  readOnly = false,
  onTripUpdated,
}: {
  trip: SerializedTrip;
  readOnly?: boolean;
  onTripUpdated: (trip: SerializedTrip) => void;
}) {
  const { notify } = useNotification();
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Clothing");

  // Ticket & Voucher Vault modal state
  const [vaultDocId, setVaultDocId] = useState<string | null>(null);
  const [vaultCustomTitle, setVaultCustomTitle] = useState("");
  const [vaultLinkName, setVaultLinkName] = useState("");
  const [vaultLinkUrl, setVaultLinkUrl] = useState("");
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);

  const weather = trip.weatherSummary;
  const info = trip.travelInfo;
  const docs: DocumentChecklistItem[] = trip.documentChecklist ?? [];
  const arrivalHub = getIndiaArrivalHubGuide({
    destination: trip.destination,
    originCity: trip.preferences?.originCity,
    arrivalTransportMode: trip.preferences?.arrivalTransportMode,
    startingZone: trip.preferences?.startingZone,
    zoneNightsBreakdown: trip.preferences?.zoneNightsBreakdown,
  });

  const togglePacking = async (itemId: string, isPacked: boolean) => {
    if (readOnly) return;
    const prevItems = trip.packingItems;
    onTripUpdated({
      ...trip,
      packingItems: prevItems.map((it) =>
        it.id === itemId ? { ...it, isPacked } : it
      ),
    });

    try {
      const res = await fetch(`/api/trips/${trip.id}/packing`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, isPacked }),
      });
      if (!res.ok) {
        onTripUpdated({ ...trip, packingItems: prevItems });
        notify("Failed to update packing checklist", "error");
      }
    } catch {
      onTripUpdated({ ...trip, packingItems: prevItems });
      notify("Failed to update packing checklist", "error");
    }
  };

  const addPackingItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) return;
    const tempId = `temp-${Date.now()}`;
    const prevItems = trip.packingItems;
    onTripUpdated({
      ...trip,
      packingItems: [
        ...prevItems,
        {
          id: tempId,
          tripId: trip.id,
          itemName: trimmed,
          category: newItemCategory,
          quantity: 1,
          reason: null,
          isPacked: false,
        },
      ],
    });
    setNewItemName("");

    try {
      const res = await fetch(`/api/trips/${trip.id}/packing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemName: trimmed, category: newItemCategory }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        onTripUpdated({
          ...trip,
          packingItems: prevItems.concat(data.item),
        });
      } else {
        onTripUpdated({ ...trip, packingItems: prevItems });
        notify("Failed to add packing item", "error");
      }
    } catch {
      onTripUpdated({ ...trip, packingItems: prevItems });
      notify("Failed to add packing item", "error");
    }
  };

  const deletePackingItem = async (itemId: string) => {
    const prevItems = trip.packingItems;
    onTripUpdated({
      ...trip,
      packingItems: prevItems.filter((it) => it.id !== itemId),
    });

    try {
      const res = await fetch(
        `/api/trips/${trip.id}/packing?itemId=${encodeURIComponent(itemId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        onTripUpdated({ ...trip, packingItems: prevItems });
        notify("Failed to delete item", "error");
      }
    } catch {
      onTripUpdated({ ...trip, packingItems: prevItems });
      notify("Failed to delete item", "error");
    }
  };

  const toggleDocument = async (docId: string) => {
    if (readOnly) return;
    const prevDocs = docs;
    const nextDocs = docs.map((d) =>
      d.id === docId ? { ...d, isChecked: !d.isChecked } : d
    );
    onTripUpdated({ ...trip, documentChecklist: nextDocs });

    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentChecklist: nextDocs }),
      });
      if (!res.ok) {
        onTripUpdated({ ...trip, documentChecklist: prevDocs });
        notify("Failed to update document checklist", "error");
      }
    } catch {
      onTripUpdated({ ...trip, documentChecklist: prevDocs });
      notify("Failed to update document checklist", "error");
    }
  };

  const handleVaultFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !vaultDocId) return;
    setVaultBusy(true);
    setVaultError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentId", vaultDocId);
      if (vaultCustomTitle.trim()) fd.append("customTitle", vaultCustomTitle.trim());

      const res = await fetch(`/api/trips/${trip.id}/vault`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setVaultError(data.error ?? "Upload failed.");
        return;
      }
      if (data.documentChecklist) {
        onTripUpdated({ ...trip, documentChecklist: data.documentChecklist });
      }
      setVaultDocId(null);
      setVaultCustomTitle("");
      notify(`Uploaded "${file.name}" to Ticket Vault`, "success");
    } catch {
      setVaultError("Network error uploading file.");
    } finally {
      setVaultBusy(false);
    }
  };

  const handleVaultLinkAttach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultDocId || !vaultLinkUrl.trim()) return;
    setVaultBusy(true);
    setVaultError(null);
    try {
      const res = await fetch(`/api/trips/${trip.id}/vault`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: vaultDocId,
          customTitle: vaultCustomTitle.trim() || undefined,
          fileName: vaultLinkName.trim() || "Booking Confirmation",
          fileUrl: vaultLinkUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVaultError(data.error ?? "Could not attach link.");
        return;
      }
      if (data.documentChecklist) {
        onTripUpdated({ ...trip, documentChecklist: data.documentChecklist });
      }
      setVaultDocId(null);
      setVaultCustomTitle("");
      setVaultLinkName("");
      setVaultLinkUrl("");
      notify("Voucher link saved to Ticket Vault", "success");
    } catch {
      setVaultError("Network error attaching voucher link.");
    } finally {
      setVaultBusy(false);
    }
  };

  const handleDeleteAttachment = async (documentId: string, attachmentId: string) => {
    const prevDocs = docs;
    const nextDocs = docs.map((d) =>
      d.id === documentId
        ? { ...d, attachments: (d.attachments ?? []).filter((a) => a.id !== attachmentId) }
        : d
    );
    onTripUpdated({ ...trip, documentChecklist: nextDocs });
    try {
      const res = await fetch(
        `/api/trips/${trip.id}/vault?documentId=${encodeURIComponent(
          documentId
        )}&attachmentId=${encodeURIComponent(attachmentId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        onTripUpdated({ ...trip, documentChecklist: prevDocs });
        notify("Failed to remove attachment", "error");
      }
    } catch {
      onTripUpdated({ ...trip, documentChecklist: prevDocs });
      notify("Failed to remove attachment", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* A. WEATHER FORECAST */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-[var(--m3-primary)]" />
              <h3 className="text-lg font-bold">Weather Forecast (Open-Meteo)</h3>
            </div>
            {weather?.message && <Chip size="small" label={weather.message} />}
          </div>

          {!weather?.available || weather.daily.length === 0 ? (
            <Alert severity="info">
              {weather?.message || "Weather forecast unavailable for these coordinates."}
            </Alert>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {weather.daily.map((w) => (
                <div
                  key={w.date}
                  className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] space-y-1.5"
                >
                  <p className="text-xs font-bold">{w.date}</p>
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    {w.isRainyRisk ? (
                      <CloudRain className="w-4 h-4 text-[var(--m3-secondary)]" />
                    ) : (
                      <Sun className="w-4 h-4 text-[var(--m3-tertiary)]" />
                    )}
                    <span>
                      {w.tempMinC}° / {w.tempMaxC}°C
                    </span>
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    {w.conditionLabel}
                  </p>
                  {w.precipitationProbability !== null && (
                    <p className="text-[11px] text-[var(--m3-secondary)]">
                      Rain prob: {w.precipitationProbability}%
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {info?.rainyDayAlternatives && info.rainyDayAlternatives.length > 0 && (
            <div className="p-4 rounded-2xl bg-[var(--m3-secondary-container)]/50 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider">
                Rainy-Day Indoor Alternatives
              </p>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {info.rainyDayAlternatives.map((alt) => (
                  <li key={alt}>{alt}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* A2. INDIA ARRIVAL HUB & LAST-MILE GUIDE */}
      <Card className="border border-[var(--m3-outline-variant)]">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-lg font-bold">{arrivalHub.destinationLabel}</h3>
              <p className="text-xs text-[var(--m3-primary)] font-semibold">
                {arrivalHub.originSummary}
              </p>
            </div>
            <Chip size="small" color="secondary" label="Last-Mile Playbook" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {arrivalHub.recommendedHubs.map((hub) => (
              <div
                key={hub.name}
                className="p-4 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Chip size="small" label={hub.type} color="primary" variant="outlined" />
                  <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                    {hub.codeOrArea}
                  </span>
                </div>
                <p className="font-bold text-sm">{hub.name}</p>
                <p className="text-[11px] font-semibold text-[var(--m3-primary)]">
                  Best for: {hub.bestForZone}
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                  {hub.lastMileTip}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                Local Transit & Scooty / Cab Options
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--m3-on-surface-variant)]">
                {arrivalHub.lastMileOptions.map((opt) => (
                  <li key={opt}>{opt}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--m3-tertiary-container)]/40 border border-[var(--m3-outline-variant)] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-tertiary)]">
                Early Check-In & ID Reminder
              </p>
              <p className="text-xs text-[var(--m3-on-surface)] leading-relaxed">
                {arrivalHub.earlyCheckInTip}
              </p>
              <p className="text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                {arrivalHub.rentalAndIdNote}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* B. SMART PACKING CHECKLIST */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Smart Packing Checklist</h3>
              <Chip
                size="small"
                color="primary"
                label={`${trip.packingItems.filter((i) => i.isPacked).length}/${
                  trip.packingItems.length
                } packed`}
              />
            </div>

            {!readOnly && (
              <form onSubmit={addPackingItem} className="flex gap-2">
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Add custom packing item..."
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                />
                <TextField
                  size="small"
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  sx={{ width: 130 }}
                />
                <Button type="submit" variant="outlined" size="small" startIcon={<Plus className="w-4 h-4" />}>
                  Add
                </Button>
              </form>
            )}

            <div className="space-y-2">
              {trip.packingItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--m3-surface-container)]"
                >
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => togglePacking(item.id, !item.isPacked)}
                    className="flex items-start gap-2.5 text-left flex-1"
                  >
                    {item.isPacked ? (
                      <CheckSquare className="w-4 h-4 text-[var(--m3-primary)] mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-[var(--m3-on-surface-variant)] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          item.isPacked ? "line-through opacity-60" : ""
                        }`}
                      >
                        {item.itemName} {item.quantity > 1 ? `×${item.quantity}` : ""}
                      </p>
                      <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                        {item.category}
                        {item.reason ? ` · ${item.reason}` : ""}
                      </p>
                    </div>
                  </button>
                  {!readOnly && (
                    <IconButton
                      size="small"
                      onClick={() => deletePackingItem(item.id)}
                      aria-label="Remove packing item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </IconButton>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* C. TRAVEL DOCUMENT & TICKET VAULT */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[var(--m3-primary)]" />
                <h3 className="text-lg font-bold">Document Checklist & Ticket Vault</h3>
              </div>
              {!readOnly && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    setVaultError(null);
                    setVaultDocId("new");
                  }}
                >
                  Add Ticket / Voucher
                </Button>
              )}
            </div>
            <Alert severity="warning">
              {info?.visaNote ||
                "Ensure valid government IDs are carried. Attach IRCTC tickets, hotel confirmations, or scooty receipts below."}
            </Alert>
            <div className="space-y-2.5">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 rounded-xl bg-[var(--m3-surface-container)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => toggleDocument(doc.id)}
                      className="flex items-start gap-2.5 text-left flex-1"
                    >
                      {doc.isChecked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--m3-primary)] mt-0.5 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--m3-on-surface-variant)] mt-0.5 shrink-0" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            doc.isChecked ? "line-through opacity-60" : ""
                          }`}
                        >
                          {doc.title}
                        </p>
                        {doc.note && (
                          <p className="text-xs text-[var(--m3-on-surface-variant)]">{doc.note}</p>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {!readOnly && (
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<Paperclip className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setVaultError(null);
                            setVaultDocId(doc.id);
                          }}
                        >
                          Attach
                        </Button>
                      )}
                      {doc.officialUrl && (
                        <Button
                          component="a"
                          href={doc.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          endIcon={<ExternalLink className="w-3 h-3" />}
                        >
                          Verify
                        </Button>
                      )}
                    </div>
                  </div>

                  {doc.attachments && doc.attachments.length > 0 && (
                    <div className="pl-6 flex flex-wrap gap-2">
                      {doc.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-xs"
                        >
                          <a
                            href={att.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[var(--m3-primary)] hover:underline inline-flex items-center gap-1"
                          >
                            <Paperclip className="w-3 h-3" />
                            {att.fileName}
                          </a>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(doc.id, att.id)}
                              className="text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-error)] ml-1"
                              aria-label="Remove attachment"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* J. EMERGENCY INFORMATION */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[var(--m3-error)]" />
            <h3 className="text-lg font-bold">Local Emergency & Essential Contacts</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)]">
              <p className="text-xs text-[var(--m3-on-surface-variant)]">Police</p>
              <p className="font-bold flex items-center gap-1.5 mt-1">
                <PhoneCall className="w-4 h-4 text-[var(--m3-primary)]" />
                {info?.emergencyInfo?.police || "Check local emergency number"}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)]">
              <p className="text-xs text-[var(--m3-on-surface-variant)]">Ambulance / Medical</p>
              <p className="font-bold flex items-center gap-1.5 mt-1">
                <PhoneCall className="w-4 h-4 text-[var(--m3-primary)]" />
                {info?.emergencyInfo?.ambulance || "Check local emergency number"}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)]">
              <p className="text-xs text-[var(--m3-on-surface-variant)]">Fire Department</p>
              <p className="font-bold flex items-center gap-1.5 mt-1">
                <PhoneCall className="w-4 h-4 text-[var(--m3-primary)]" />
                {info?.emergencyInfo?.fire || "Check local emergency number"}
              </p>
            </div>
          </div>

          {(info?.emergencyInfo?.hospitals?.length ||
            info?.emergencyInfo?.policeStations?.length ||
            info?.emergencyInfo?.pharmacies?.length) ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {[
                { label: "Nearby Hospitals (Google Places)", items: info?.emergencyInfo?.hospitals },
                { label: "Police Stations (Google Places)", items: info?.emergencyInfo?.policeStations },
                { label: "Pharmacies (Google Places)", items: info?.emergencyInfo?.pharmacies },
              ].map(
                (group) =>
                  group.items &&
                  group.items.length > 0 && (
                    <div key={group.label} className="space-y-2">
                      <p className="font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                        {group.label}
                      </p>
                      {group.items.map((place) => (
                        <div
                          key={place.name + place.address}
                          className="p-3 rounded-xl bg-[var(--m3-surface-container)] space-y-1"
                        >
                          <p className="font-semibold">{place.name}</p>
                          <p className="text-[var(--m3-on-surface-variant)]">{place.address}</p>
                        </div>
                      ))}
                    </div>
                  )
              )}
            </div>
          ) : (
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              {info?.emergencyInfo?.generalNotes ||
                "Verify local emergency numbers and nearest hospitals upon arrival (configure GOOGLE_MAPS_SERVER_API_KEY to auto-populate verified local hospitals, police stations, and pharmacies)."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Ticket & Voucher Vault Dialog */}
      <Dialog
        open={Boolean(vaultDocId)}
        onClose={() => setVaultDocId(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Ticket & Voucher Vault</DialogTitle>
        <DialogContent className="space-y-4 pt-2">
          {vaultError && <Alert severity="error">{vaultError}</Alert>}

          {vaultDocId === "new" && (
            <TextField
              fullWidth
              label="Voucher Title"
              value={vaultCustomTitle}
              onChange={(e) => setVaultCustomTitle(e.target.value)}
              placeholder="e.g., Konkan Kanya Express Ticket / Hotel Confirmation"
            />
          )}

          <div className="p-4 rounded-2xl border border-dashed border-[var(--m3-outline)] bg-[var(--m3-surface-low)] space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)] flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Upload PDF or Image (Cloudinary)
            </p>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              Supports PDF, JPG, PNG up to 8 MB when <code>CLOUDINARY_*</code> keys are configured.
            </p>
            <Button
              component="label"
              variant="outlined"
              size="small"
              disabled={vaultBusy}
              startIcon={<Upload className="w-4 h-4" />}
            >
              {vaultBusy ? "Uploading..." : "Choose File"}
              <input
                type="file"
                hidden
                accept=".pdf,image/*"
                onChange={handleVaultFileUpload}
              />
            </Button>
          </div>

          <form onSubmit={handleVaultLinkAttach} className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-secondary)] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" /> Or Attach Confirmation URL
            </p>
            <TextField
              fullWidth
              size="small"
              label="Label"
              value={vaultLinkName}
              onChange={(e) => setVaultLinkName(e.target.value)}
              placeholder="e.g., IRCTC PNR PDF / Google Drive Link"
            />
            <TextField
              fullWidth
              required
              size="small"
              type="url"
              label="Confirmation URL"
              value={vaultLinkUrl}
              onChange={(e) => setVaultLinkUrl(e.target.value)}
              placeholder="https://..."
            />
            <DialogActions sx={{ px: 0 }}>
              <Button onClick={() => setVaultDocId(null)}>Close</Button>
              <Button type="submit" variant="contained" disabled={vaultBusy}>
                Save Link
              </Button>
            </DialogActions>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
