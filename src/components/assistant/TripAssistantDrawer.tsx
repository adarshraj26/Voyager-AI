"use client";

import React, { useState } from "react";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import type { SerializedTrip } from "@/types/trip";

interface TripAssistantProps {
  trip: SerializedTrip;
  onTripUpdated: (trip: SerializedTrip) => void;
}

const SUGGESTED_PROMPTS = [
  "Keep Day 2 in the same area & shift next zone to Day 3 morning",
  "Is Day 2 too packed?",
  "Suggest indoor alternatives if it rains",
  "Find affordable vegetarian restaurants near my hotel",
  "Switch to a lower budget tier",
  "What should I pack for this destination?",
];

export function TripAssistantPanel({ trip, onTripUpdated }: TripAssistantProps) {
  const { notify } = useNotification();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    setInput("");

    try {
      const res = await fetch(`/api/trips/${trip.id}/assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Assistant failed to reply.");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      if (data.appliedMutationLabel) {
        notify(data.appliedMutationLabel, "success");
      }
    } catch {
      setError("Network error communicating with AI assistant.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="flex flex-col h-full">
      <CardContent className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--m3-outline-variant)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base">AI Travel Assistant</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Aware of your {trip.destination} itinerary, weather & {trip.selectedBudgetTier} plan
              </p>
            </div>
          </div>
          <Chip size="small" icon={<Sparkles className="w-3.5 h-3.5" />} label="Gemini" color="primary" />
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {/* Quick suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <Chip
              key={prompt}
              label={prompt}
              size="small"
              clickable
              variant="outlined"
              onClick={() => sendMessage(prompt)}
            />
          ))}
        </div>

        {/* Message feed */}
        <div className="flex-1 min-h-[260px] max-h-[380px] overflow-y-auto space-y-3 pr-1">
          {trip.chats.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[var(--m3-surface-container)] text-sm text-[var(--m3-on-surface-variant)]">
              Ask me to swap attractions, optimize routes, suggest rainy-day backups, or adjust
              your budget directly on this trip.
            </div>
          ) : (
            trip.chats.map((msg) => {
              const isUser = msg.role === "USER";
              const mutationLabel =
                typeof msg.metadata === "object" &&
                msg.metadata !== null &&
                "appliedMutationLabel" in msg.metadata
                  ? String((msg.metadata as { appliedMutationLabel?: string }).appliedMutationLabel)
                  : null;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <span className="w-7 h-7 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0 mt-1">
                      <Bot className="w-4 h-4" />
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm space-y-1.5 ${
                      isUser
                        ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                        : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                    {mutationLabel && (
                      <Chip size="small" label={mutationLabel} color="secondary" />
                    )}
                  </div>
                  {isUser && (
                    <span className="w-7 h-7 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0 mt-1">
                      <User className="w-4 h-4" />
                    </span>
                  )}
                </div>
              );
            })
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-[var(--m3-on-surface-variant)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--m3-primary)]" />
              Analyzing your trip context...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2 pt-2 border-t border-[var(--m3-outline-variant)]"
        >
          <TextField
            fullWidth
            size="small"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask to modify a day, find restaurants, or optimize budget..."
            disabled={sending}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={sending || input.trim().length < 2}
            endIcon={<Send className="w-4 h-4" />}
          >
            Send
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
