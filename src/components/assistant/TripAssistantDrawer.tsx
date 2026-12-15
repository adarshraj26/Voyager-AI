"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Bot, Mic, MicOff, Send, Sparkles, User, Volume2 } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useNotification } from "@/components/ui/NotificationProvider";
import type { SerializedTrip } from "@/types/trip";

interface TripAssistantProps {
  trip: SerializedTrip;
  onTripUpdated: (trip: SerializedTrip) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

const SUGGESTED_PROMPTS = [
  "Kal subah ke baad ek local café daal do",
  "Swap Day 2 dinner to pure veg near my hotel",
  "Keep Day 2 in the same area & shift next zone to Day 3 morning",
  "Is Day 2 too packed?",
  "Suggest indoor alternatives if it rains",
  "Switch to a lower budget tier",
];

export function TripAssistantPanel({ trip, onTripUpdated }: TripAssistantProps) {
  const { notify } = useNotification();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice Concierge state
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [interimTranscript, setInterimTranscript] = useState("");
  const voiceSupported = useSyncExternalStore(
    () => () => {},
    () => {
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor;
        webkitSpeechRecognition?: SpeechRecognitionCtor;
      };
      return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    },
    () => false
  );
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartedRef = useRef(false);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;
      setSending(true);
      setError(null);
      setInput("");
      setInterimTranscript("");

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
    },
    [notify, onTripUpdated, sending, trip.id]
  );

  const stopVoice = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    setListening(false);
  }, []);

  const startVoice = useCallback(() => {
    if (sending) return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      notify("Voice recognition requires Chrome, Edge, or Safari.", "info");
      return;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore previous session cleanup
    }

    const recognition = new Ctor();
    recognition.lang = voiceLang;
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalBuffer = "";
    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalBuffer += `${piece} `;
        } else {
          interim += piece;
        }
      }
      const combined = `${finalBuffer}${interim}`.trim();
      setInterimTranscript(combined);
      if (combined) setInput(combined);
    };

    recognition.onerror = (ev) => {
      setListening(false);
      if (ev.error && ev.error !== "aborted" && ev.error !== "no-speech") {
        notify(`Microphone error: ${ev.error}`, "error");
      }
    };

    recognition.onend = () => {
      setListening(false);
      const spoken = finalBuffer.trim();
      setInterimTranscript("");
      if (spoken && autoSendVoice) {
        void sendMessage(spoken);
      }
    };

    recognitionRef.current = recognition;
    setError(null);
    setInterimTranscript("");
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      notify("Could not access microphone.", "error");
    }
  }, [autoSendVoice, notify, sendMessage, sending, voiceLang]);

  return (
    <Card className="flex flex-col h-full">
      <CardContent className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--m3-outline-variant)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base">AI Voice &amp; Chat Concierge</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Speak English or Hinglish · {trip.destination} · {trip.selectedBudgetTier}
              </p>
            </div>
          </div>
          <Chip size="small" icon={<Sparkles className="w-3.5 h-3.5" />} label="Gemini" color="primary" />
        </div>

        {/* Voice Concierge Bar */}
        <div className="p-2.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Volume2 className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span className="font-semibold text-[var(--m3-on-surface)]">Voice Mode:</span>
            <div className="inline-flex rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] p-0.5">
              {(
                [
                  { code: "en-IN", label: "EN / Hinglish" },
                  { code: "hi-IN", label: "Hindi" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setVoiceLang(opt.code)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                    voiceLang === opt.code
                      ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                      : "text-[var(--m3-on-surface-variant)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--m3-on-surface-variant)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSendVoice}
              onChange={(e) => setAutoSendVoice(e.target.checked)}
              className="accent-[var(--m3-primary)] rounded cursor-pointer"
            />
            Auto-send after speech
          </label>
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
        <div className="flex-1 min-h-[240px] max-h-[360px] overflow-y-auto space-y-3 pr-1">
          {trip.chats.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[var(--m3-surface-container)] text-sm text-[var(--m3-on-surface-variant)] space-y-1.5">
              <p className="font-semibold text-[var(--m3-on-surface)]">
                Try speaking or typing in English or Hinglish:
              </p>
              <p className="text-xs">
                &ldquo;Kal subah Fort ke baad Baga Beach daal do&rdquo; or &ldquo;Swap Day 2 dinner
                to pure veg near Calangute&rdquo;.
              </p>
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
            <div className="flex gap-2.5 items-start">
              <span className="w-7 h-7 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0 mt-1">
                <Bot className="w-4 h-4" />
              </span>
              <div className="rounded-2xl px-4 py-3 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] space-y-1.5">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.16 }}
                      className="w-2 h-2 rounded-full bg-[var(--m3-primary)]"
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                  Copilot is checking stops, transit & ₹ budget...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Live listening waveform banner */}
        {listening && (
          <div className="px-3 py-2 rounded-2xl bg-[var(--m3-primary-container)]/45 border border-[var(--m3-primary)] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
              <span className="font-bold text-[var(--m3-on-primary-container)] truncate">
                {interimTranscript || "Listening... speak in English or Hinglish"}
              </span>
            </div>
            <button
              type="button"
              onClick={stopVoice}
              className="text-[11px] font-bold text-[var(--m3-primary)] hover:underline shrink-0 cursor-pointer"
            >
              Stop
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 pt-2 border-t border-[var(--m3-outline-variant)]"
        >
          {voiceSupported && (
            <Tooltip
              title={
                listening
                  ? "Tap to stop listening"
                  : "Tap or hold to speak (English / Hinglish)"
              }
            >
              <IconButton
                type="button"
                onClick={() => {
                  if (holdStartedRef.current) {
                    holdStartedRef.current = false;
                    return;
                  }
                  if (listening) stopVoice();
                  else startVoice();
                }}
                onPointerDown={() => {
                  if (listening || sending) return;
                  holdStartedRef.current = false;
                  holdTimerRef.current = window.setTimeout(() => {
                    holdStartedRef.current = true;
                    startVoice();
                  }, 260);
                }}
                onPointerUp={() => {
                  if (holdTimerRef.current) {
                    window.clearTimeout(holdTimerRef.current);
                    holdTimerRef.current = null;
                  }
                  if (holdStartedRef.current && listening) {
                    window.setTimeout(() => stopVoice(), 300);
                  }
                }}
                onPointerCancel={() => {
                  if (holdTimerRef.current) {
                    window.clearTimeout(holdTimerRef.current);
                    holdTimerRef.current = null;
                  }
                }}
                disabled={sending}
                aria-label={listening ? "Stop voice input" : "Speak voice command"}
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  backgroundColor: listening
                    ? "var(--m3-error)"
                    : "var(--m3-primary-container)",
                  color: listening ? "#fff" : "var(--m3-on-primary-container)",
                  "&:hover": {
                    filter: "brightness(0.95)",
                  },
                }}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </IconButton>
            </Tooltip>
          )}
          <TextField
            fullWidth
            size="small"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or tap Mic: 'Kal subah Baga Beach daal do'..."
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
