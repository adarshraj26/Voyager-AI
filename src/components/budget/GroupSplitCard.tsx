"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Plus,
  ReceiptIndianRupee,
  Sparkles,
  Users,
} from "lucide-react";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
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

  const participants = useMemo(
    () => getDefaultParticipants(trip.participants, trip.travelers),
    [trip.participants, trip.travelers]
  );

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
            )}
          </div>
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

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-base font-extrabold text-[var(--m3-primary)]">
                        {formatCurrency(scale(s.amount), displayCurrency)}
                      </span>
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
    </Card>
  );
}
