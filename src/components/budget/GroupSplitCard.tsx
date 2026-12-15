"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Plus,
  QrCode,
  ReceiptIndianRupee,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import LinearProgress from "@mui/material/LinearProgress";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import {
  calculateGroupSettlements,
  getDefaultParticipants,
  type SettlementTransfer,
} from "@/services/split.service";
import type { SerializedTrip } from "@/types/trip";

interface GroupSplitCardProps {
  trip: SerializedTrip;
  displayCurrency: string;
  fxRate: number;
  readOnly?: boolean;
  onTripUpdated: (trip: SerializedTrip) => void;
}

const AVATAR_PALETTE = [
  "#006A60",
  "#3B6280",
  "#7A5528",
  "#2B7A78",
  "#6B4E71",
  "#B5651D",
];

export function GroupSplitCard({
  trip,
  displayCurrency,
  fxRate,
  readOnly = false,
  onTripUpdated,
}: GroupSplitCardProps) {
  const { notify } = useNotification();
  const [newMember, setNewMember] = useState("");
  const [settlingKey, setSettlingKey] = useState<string | null>(null);
  const [showUpiEditor, setShowUpiEditor] = useState(false);
  const [upiDrafts, setUpiDrafts] = useState<Record<string, string>>(
    () => trip.travelInfo?.upiIds ?? {}
  );
  const [savingUpis, setSavingUpis] = useState(false);
  const [activeUpiModal, setActiveUpiModal] = useState<SettlementTransfer | null>(null);
  const [modalUpiInput, setModalUpiInput] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const savedUpiIds = useMemo(() => trip.travelInfo?.upiIds ?? {}, [trip.travelInfo?.upiIds]);

  const participants = useMemo(
    () => getDefaultParticipants(trip.participants, trip.travelers),
    [trip.participants, trip.travelers]
  );

  const buildUpiUri = (payeeName: string, upiId: string, amount: number) => {
    const cleanId = upiId.trim();
    const note = `${trip.title.slice(0, 28)} trip split`;
    return `upi://pay?pa=${encodeURIComponent(cleanId)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  };

  const targetUpiForModal =
    activeUpiModal && modalUpiInput.trim().includes("@")
      ? buildUpiUri(activeUpiModal.to, modalUpiInput.trim(), activeUpiModal.amount)
      : null;

  useEffect(() => {
    if (!targetUpiForModal) return;
    let cancelled = false;
    QRCode.toDataURL(targetUpiForModal, { width: 220, margin: 2 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [targetUpiForModal]);

  const saveUpiMap = async (nextMap: Record<string, string>) => {
    setSavingUpis(true);
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(nextMap)) {
      if (v.trim()) cleaned[k] = v.trim();
    }
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiIds: cleaned }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        setUpiDrafts(cleaned);
        notify("UPI IDs saved for group settlements!", "success");
      } else {
        notify(data.error ?? "Failed to save UPI IDs", "error");
      }
    } catch {
      notify("Network error saving UPI IDs", "error");
    } finally {
      setSavingUpis(false);
    }
  };

  const summary = useMemo(
    () => calculateGroupSettlements(trip.expenses, participants),
    [trip.expenses, participants]
  );

  const scale = (v: number) => Math.round(v * fxRate * 100) / 100;

  const saveParticipants = async (nextList: string[]) => {
    const prev = trip.participants;
    onTripUpdated({ ...trip, participants: nextList });
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participants: nextList }),
      });
      if (!res.ok) {
        onTripUpdated({ ...trip, participants: prev });
        notify("Could not update group members", "error");
      }
    } catch {
      onTripUpdated({ ...trip, participants: prev });
      notify("Network error updating group members", "error");
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newMember.trim();
    if (!name) return;
    if (participants.some((p) => p.toLowerCase() === name.toLowerCase())) {
      notify("Member already in group", "info");
      return;
    }
    setNewMember("");
    saveParticipants([...participants, name]);
  };

  const handleRemoveMember = (name: string) => {
    if (participants.length <= 1) return;
    saveParticipants(participants.filter((p) => p !== name));
  };

  const handleSettleTransfer = async (transfer: SettlementTransfer) => {
    const key = `${transfer.from}->${transfer.to}`;
    setSettlingKey(key);
    try {
      const res = await fetch(`/api/trips/${trip.id}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "MISCELLANEOUS",
          description: `Settlement: ${transfer.from} paid ${transfer.to}`,
          estimatedAmount: 0,
          actualAmount: transfer.amount,
          paidBy: transfer.from,
          splitBetween: [transfer.to],
          currency: trip.currency,
        }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        notify(`Recorded settlement: ${transfer.from} → ${transfer.to}`, "success");
      } else {
        notify(data.error ?? "Failed to record settlement", "error");
      }
    } catch {
      notify("Network error recording settlement", "error");
    } finally {
      setSettlingKey(null);
    }
  };

  const copySplitSummary = async () => {
    const lines = [
      `*${trip.title} — Group Expense Split* 💸`,
      `Total Logged Group Spend: ${formatCurrency(
        scale(summary.totalTrackedSpend),
        displayCurrency
      )}`,
      "",
      "*Member Balances:*",
      ...summary.balances.map((b) => {
        const label =
          b.net > 0.5
            ? `gets back ${formatCurrency(scale(b.net), displayCurrency)}`
            : b.net < -0.5
              ? `owes ${formatCurrency(scale(-b.net), displayCurrency)}`
              : "settled";
        return `• ${b.name}: paid ${formatCurrency(scale(b.paid), displayCurrency)} (${label})`;
      }),
    ];

    if (summary.settlements.length > 0) {
      lines.push("", "*Who Owes Whom:*");
      for (const s of summary.settlements) {
        lines.push(
          `• ${s.from} ➡️ ${s.to}: *${formatCurrency(scale(s.amount), displayCurrency)}*`
        );
      }
    } else {
      lines.push("", "✅ All group expenses are settled!");
    }

    await navigator.clipboard.writeText(lines.join("\n"));
    notify("Group split summary copied for WhatsApp!", "success");
  };

  const maxSpend = Math.max(
    1,
    ...summary.balances.map((b) => Math.max(b.paid, b.share))
  );

  return (
    <Card
      sx={{
        background:
          "linear-gradient(135deg, var(--m3-surface-low) 0%, var(--m3-surface-container) 100%)",
        border: "1px solid var(--m3-outline-variant)",
      }}
    >
      <CardContent className="p-5 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shrink-0 shadow-sm">
              <ReceiptIndianRupee className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-bold">
                  Group Expense Split & Settlements
                </h3>
                <Chip
                  size="small"
                  icon={<Sparkles className="w-3 h-3" />}
                  label="Splitwise Mode"
                  color="primary"
                />
              </div>
              <p className="text-xs sm:text-sm text-[var(--m3-on-surface-variant)]">
                Tag <strong>Paid by</strong> and <strong>Split among</strong> on any actual expense
                below to auto-calculate who owes whom.
              </p>
            </div>
          </div>

          <Button
            size="small"
            variant="outlined"
            startIcon={<Copy className="w-4 h-4" />}
            onClick={copySplitSummary}
          >
            Copy Split
          </Button>
        </div>

        {/* Group Members Pill Strip */}
        <div className="p-4 rounded-2xl bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
              Travellers in Split ({participants.length})
            </span>
            <span className="text-xs text-[var(--m3-on-surface-variant)]">
              Logged Shared Spend:{" "}
              <strong className="text-[var(--m3-primary)]">
                {formatCurrency(scale(summary.totalTrackedSpend), displayCurrency)}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {participants.map((name, idx) => (
              <Chip
                key={name}
                avatar={
                  <Avatar
                    sx={{
                      bgcolor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
                      color: "#fff !important",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {name[0]?.toUpperCase()}
                  </Avatar>
                }
                label={name}
                variant="outlined"
                onDelete={
                  !readOnly && participants.length > 1
                    ? () => handleRemoveMember(name)
                    : undefined
                }
              />
            ))}

            {!readOnly && (
              <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={handleAddMember} className="inline-flex items-center gap-1.5">
                  <TextField
                    size="small"
                    placeholder="Add friend..."
                    value={newMember}
                    onChange={(e) => setNewMember(e.target.value)}
                    sx={{ width: 135 }}
                  />
                  <Button
                    type="submit"
                    size="small"
                    variant="contained"
                    disabled={!newMember.trim()}
                    startIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add
                  </Button>
                </form>
                <Button
                  size="small"
                  variant={showUpiEditor ? "contained" : "outlined"}
                  color="secondary"
                  startIcon={<QrCode className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setUpiDrafts(savedUpiIds);
                    setShowUpiEditor((p) => !p);
                  }}
                >
                  {showUpiEditor ? "Hide UPI IDs" : "UPI IDs"}
                </Button>
              </div>
            )}
          </div>

          {!readOnly && showUpiEditor && (
            <div className="pt-3 mt-2 border-t border-[var(--m3-outline-variant)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                  Add optional UPI IDs (e.g. <code>name@okicici</code>) for 1-tap GPay / PhonePe QR settlements:
                </p>
                <Button
                  size="small"
                  variant="contained"
                  disabled={savingUpis}
                  onClick={() => saveUpiMap(upiDrafts)}
                >
                  {savingUpis ? "Saving..." : "Save UPI IDs"}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {participants.map((name) => (
                  <TextField
                    key={name}
                    size="small"
                    label={`${name} UPI ID`}
                    placeholder="e.g. rahul@ybl"
                    value={upiDrafts[name] ?? ""}
                    onChange={(e) =>
                      setUpiDrafts((prev) => ({ ...prev, [name]: e.target.value }))
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Member Balance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {summary.balances.map((b, idx) => {
            const getsBack = b.net > 0.5;
            const owes = b.net < -0.5;
            const paidPct = Math.min(100, Math.round((b.paid / maxSpend) * 100));
            return (
              <div
                key={b.name}
                className="p-4 rounded-2xl bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        bgcolor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
                        fontSize: "0.85rem",
                        fontWeight: 700,
                      }}
                    >
                      {b.name[0]?.toUpperCase()}
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{b.name}</p>
                      <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                        Paid {formatCurrency(scale(b.paid), displayCurrency)} · Share{" "}
                        {formatCurrency(scale(b.share), displayCurrency)}
                      </p>
                    </div>
                  </div>
                </div>

                <LinearProgress
                  variant="determinate"
                  value={paidPct}
                  color={getsBack ? "primary" : owes ? "secondary" : "inherit"}
                  sx={{ height: 6, borderRadius: 999 }}
                />

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--m3-on-surface-variant)]">Net balance</span>
                  <span
                    className={`font-bold px-2.5 py-0.5 rounded-full ${
                      getsBack
                        ? "bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]"
                        : owes
                          ? "bg-[var(--m3-tertiary-container)] text-[var(--m3-on-tertiary-container)]"
                          : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]"
                    }`}
                  >
                    {getsBack
                      ? `+${formatCurrency(scale(b.net), displayCurrency)} owed back`
                      : owes
                        ? `Owes ${formatCurrency(scale(-b.net), displayCurrency)}`
                        : "Settled"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Who Owes Whom Settlement Cards */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            Who Owes Whom ({displayCurrency})
          </p>

          {summary.settlements.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] flex items-center gap-3 text-sm text-[var(--m3-on-surface-variant)]">
              <CheckCircle2 className="w-5 h-5 text-[var(--m3-primary)] shrink-0" />
              <span>
                {summary.totalTrackedSpend === 0
                  ? "Log an actual expense below and choose who paid to see instant group settlements."
                  : "Everything is settled up across the group!"}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {summary.settlements.map((s) => {
                const key = `${s.from}->${s.to}`;
                return (
                  <motion.div
                    key={key}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-[var(--m3-surface-lowest)] border-2 border-[var(--m3-primary-container)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2.5 py-1 rounded-xl bg-[var(--m3-tertiary-container)] text-[var(--m3-on-tertiary-container)] text-xs font-bold truncate">
                        {s.from}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                      <span className="px-2.5 py-1 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-bold truncate">
                        {s.to}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="text-base font-extrabold text-[var(--m3-primary)]">
                        {formatCurrency(scale(s.amount), displayCurrency)}
                      </span>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<QrCode className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setActiveUpiModal(s);
                          setModalUpiInput(savedUpiIds[s.to] ?? "");
                        }}
                      >
                        UPI / QR
                      </Button>
                      {!readOnly && (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={settlingKey === key}
                          onClick={() => handleSettleTransfer(s)}
                        >
                          {settlingKey === key ? "Saving..." : "Settle"}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>

      {/* UPI One-Tap Pay & QR Code Modal */}
      <Dialog
        open={Boolean(activeUpiModal)}
        onClose={() => setActiveUpiModal(null)}
        maxWidth="xs"
        fullWidth
      >
        {activeUpiModal && (
          <>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-base font-bold">
                <Smartphone className="w-5 h-5 text-[var(--m3-primary)]" />
                Pay {activeUpiModal.to} via UPI
              </span>
              <Chip
                size="small"
                label={`₹${activeUpiModal.amount.toLocaleString("en-IN")}`}
                color="primary"
              />
            </DialogTitle>
            <DialogContent className="space-y-4">
              <div className="p-3 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface-variant)] flex items-center justify-between">
                <span>
                  <strong className="text-[var(--m3-on-surface)]">{activeUpiModal.from}</strong> →{" "}
                  <strong className="text-[var(--m3-on-surface)]">{activeUpiModal.to}</strong>
                </span>
                <span className="font-semibold text-[var(--m3-primary)]">GPay · PhonePe · Paytm</span>
              </div>

              <div className="flex gap-2 items-center">
                <TextField
                  fullWidth
                  size="small"
                  label={`${activeUpiModal.to}'s UPI ID`}
                  placeholder="e.g. name@okicici or 9876543210@ybl"
                  value={modalUpiInput}
                  onChange={(e) => setModalUpiInput(e.target.value)}
                />
                {!readOnly &&
                  modalUpiInput.trim().includes("@") &&
                  modalUpiInput.trim() !== (savedUpiIds[activeUpiModal.to] ?? "") && (
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={savingUpis}
                      onClick={() =>
                        saveUpiMap({ ...savedUpiIds, [activeUpiModal.to]: modalUpiInput.trim() })
                      }
                    >
                      Save
                    </Button>
                  )}
              </div>

              {targetUpiForModal && qrDataUrl ? (
                <div className="flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-white text-neutral-900 border border-[var(--m3-outline-variant)] shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR code to pay ${activeUpiModal.to}`}
                    className="w-48 h-48 rounded-lg"
                  />
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-neutral-700">
                    <span>{modalUpiInput.trim()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(modalUpiInput.trim());
                        notify("UPI ID copied!", "success");
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-800 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-[var(--m3-outline-variant)] text-center text-xs text-[var(--m3-on-surface-variant)] space-y-1">
                  <QrCode className="w-8 h-8 mx-auto text-[var(--m3-primary)] opacity-70" />
                  <p>Enter a valid UPI ID (containing <code>@</code>) above to generate a live scannable QR code &amp; payment link.</p>
                </div>
              )}
            </DialogContent>
            <DialogActions className="px-6 pb-5 pt-1 flex-wrap gap-2 justify-between">
              <Button onClick={() => setActiveUpiModal(null)}>Close</Button>
              <div className="flex items-center gap-2 flex-wrap">
                {modalUpiInput.trim().includes("@") && (
                  <Button
                    component="a"
                    href={buildUpiUri(
                      activeUpiModal.to,
                      modalUpiInput.trim(),
                      activeUpiModal.amount
                    )}
                    variant="outlined"
                    size="small"
                    startIcon={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Open UPI App
                  </Button>
                )}
                {!readOnly && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    disabled={settlingKey === `${activeUpiModal.from}->${activeUpiModal.to}`}
                    onClick={async () => {
                      await handleSettleTransfer(activeUpiModal);
                      setActiveUpiModal(null);
                    }}
                  >
                    Mark as Settled
                  </Button>
                )}
              </div>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Card>
  );
}
