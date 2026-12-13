"use client";

import React, { useEffect, useState } from "react";
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  MapPin,
  PhoneCall,
  WifiOff,
} from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import type { SerializedTrip } from "@/types/trip";

const OFFLINE_KEY_PREFIX = "voyager-offline-trip-";

interface CachedPocketSnapshot {
  cachedAt: string;
  trip: SerializedTrip;
}

export function OfflinePocketModal({
  open,
  onClose,
  trip,
}: {
  open: boolean;
  onClose: () => void;
  trip: SerializedTrip;
}) {
  const { notify } = useNotification();
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState<"schedule" | "stays" | "docs">("schedule");

  const storageKey = `${OFFLINE_KEY_PREFIX}${trip.id}`;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setIsOnline(navigator.onLine);
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as CachedPocketSnapshot;
          setCachedAt(parsed.cachedAt);
        } else {
          // Automatically cache current trip when user opens Pocket Pack
          const payload: CachedPocketSnapshot = {
            cachedAt: new Date().toISOString(),
            trip,
          };
          window.localStorage.setItem(storageKey, JSON.stringify(payload));
          setCachedAt(payload.cachedAt);
        }
      } catch {
        // Ignore storage quota issues
      }
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [storageKey, trip]);

  const handleRefreshCache = () => {
    try {
      const nowIso = new Date().toISOString();
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ cachedAt: nowIso, trip })
      );
      setCachedAt(nowIso);
      notify("Updated Offline Pocket snapshot in this browser!", "success");
    } catch {
      notify("Could not write to browser storage.", "error");
    }
  };

  const activeDays = trip.days
    .filter((d) => d.budgetType === trip.selectedBudgetTier)
    .sort((a, b) => a.dayNumber - b.dayNumber);

  const pinnedStays = trip.accommodations.filter((a) => !a.isEstimatedPrice);
  const emergency = trip.travelInfo?.emergencyInfo;
  const docsWithAttachments = (trip.documentChecklist ?? []).filter(
    (d) => (d.attachments?.length ?? 0) > 0 || d.isChecked
  );

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <WifiOff className="w-5 h-5 text-[var(--m3-primary)]" />
          Offline Pocket Pack
        </span>
        <Chip
          size="small"
          color={isOnline ? "primary" : "warning"}
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          label={isOnline ? "Saved for Offline" : "Offline Mode Active"}
        />
      </DialogTitle>

      <DialogContent className="space-y-4">
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          Your itinerary, pinned hotel address, emergency contacts, and Ticket Vault links are
          cached directly in this browser for weak-signal zones (beach stretches, hills, flights).
          {cachedAt && (
            <span className="block text-[11px] mt-0.5 opacity-80">
              Last synced: {cachedAt.slice(0, 16).replace("T", " ")} UTC
            </span>
          )}
        </Alert>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "schedule", label: `Schedule (${activeDays.length}D)` },
            { id: "stays", label: "Hotel & Emergency" },
            { id: "docs", label: `Docs & Tickets (${docsWithAttachments.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as "schedule" | "stays" | "docs")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border transition-all ${
                activeTab === t.id
                  ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]"
                  : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "schedule" && (
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {activeDays.map((day) => (
              <div
                key={day.id}
                className="p-3.5 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                    Day {day.dayNumber}: {day.title}
                  </p>
                  <span className="text-xs font-semibold text-[var(--m3-primary)]">
                    {formatCurrency(day.estimatedDayCost, trip.currency)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {day.activities.map((a) => (
                    <div
                      key={a.id}
                      className="text-xs p-2 rounded-xl bg-[var(--m3-surface-container)] flex items-start justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[var(--m3-on-surface)]">
                          <Clock className="w-3 h-3 inline mr-1 text-[var(--m3-primary)]" />
                          {a.startTime}–{a.endTime} · {a.placeName}
                        </p>
                        {a.address && (
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                            {a.address}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono font-semibold">
                        {a.estimatedCost > 0
                          ? formatCurrency(a.estimatedCost, trip.currency)
                          : "Free"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "stays" && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)] flex items-center gap-1.5">
                <BedDouble className="w-4 h-4" /> Booked Accommodation(s)
              </p>
              {pinnedStays.length === 0 ? (
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  No booked hotel pinned yet. Pin your stay in the Accommodation tab to carry its
                  exact address offline.
                </p>
              ) : (
                pinnedStays.map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-[var(--m3-surface-container)] text-xs space-y-1"
                  >
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className="text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> {s.address}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-error)] flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4" /> Emergency Numbers (India)
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-xl bg-[var(--m3-surface-container)]">
                  <span className="block text-[var(--m3-on-surface-variant)]">Police / SOS</span>
                  <strong>{emergency?.police || "112 / 100"}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[var(--m3-surface-container)]">
                  <span className="block text-[var(--m3-on-surface-variant)]">Ambulance</span>
                  <strong>{emergency?.ambulance || "108 / 102"}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[var(--m3-surface-container)]">
                  <span className="block text-[var(--m3-on-surface-variant)]">Fire</span>
                  <strong>{emergency?.fire || "101"}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "docs" && (
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
            {(trip.documentChecklist ?? []).map((doc) => (
              <div
                key={doc.id}
                className="p-3 rounded-2xl bg-[var(--m3-surface-container)] text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                    {doc.title}
                  </span>
                  <Chip
                    size="small"
                    label={doc.isChecked ? "Ready" : "Pending"}
                    color={doc.isChecked ? "primary" : "default"}
                  />
                </div>
                {doc.attachments && doc.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {doc.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={att.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[11px] font-medium hover:border-[var(--m3-primary)]"
                      >
                        {att.fileName} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
      <DialogActions className="px-6 pb-4">
        <Button size="small" onClick={handleRefreshCache}>
          Refresh Offline Sync
        </Button>
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
