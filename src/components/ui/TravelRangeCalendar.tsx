"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  PlaneLanding,
  PlaneTakeoff,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import { calculateTripDays } from "@/lib/validation/trip.schema";

interface TravelRangeCalendarProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onChange: (startDate: string, endDate: string) => void;
  minDate?: string;
  maxDays?: number;
  compact?: boolean;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addMonths(year: number, monthIndex: number, delta: number): { year: number; month: number } {
  const d = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

function formatPrettyDate(iso: string): string {
  if (!iso) return "Select date";
  const d = parseIsoDate(iso);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function buildMonthGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toIsoDate(new Date(Date.UTC(year, monthIndex, day))));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function TravelRangeCalendar({
  startDate,
  endDate,
  onChange,
  minDate,
  maxDays = 30,
  compact = false,
}: TravelRangeCalendarProps) {
  const todayIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
  }, []);

  const effectiveMin = minDate || todayIso;

  const initialAnchor = useMemo(() => {
    const d = startDate ? parseIsoDate(startDate) : parseIsoDate(todayIso);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  }, [startDate, todayIso]);

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);
  const [selectingPhase, setSelectingPhase] = useState<"start" | "end">("start");
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const nextMonth = useMemo(() => addMonths(viewYear, viewMonth, 1), [viewYear, viewMonth]);

  const previewEnd =
    selectingPhase === "end" && hoverDate && hoverDate >= startDate ? hoverDate : endDate;

  const totalDays = useMemo(() => {
    if (!startDate || !previewEnd) return 0;
    return calculateTripDays(startDate, previewEnd);
  }, [startDate, previewEnd]);

  const handleDayClick = (iso: string) => {
    if (iso < effectiveMin) return;

    if (selectingPhase === "start") {
      onChange(iso, iso);
      setSelectingPhase("end");
      return;
    }

    if (iso < startDate) {
      onChange(iso, iso);
      setSelectingPhase("end");
      return;
    }

    const span = calculateTripDays(startDate, iso);
    if (span > maxDays) {
      // Clamp gracefully to maxDays from startDate
      const startObj = parseIsoDate(startDate);
      const clamped = new Date(startObj.getTime() + (maxDays - 1) * 86400000);
      onChange(startDate, toIsoDate(clamped));
    } else {
      onChange(startDate, iso);
    }
    setSelectingPhase("start");
    setHoverDate(null);
  };

  const applyDurationPreset = (daysCount: number) => {
    const baseIso = startDate && startDate >= effectiveMin ? startDate : effectiveMin;
    const base = parseIsoDate(baseIso);
    const end = new Date(base.getTime() + (daysCount - 1) * 86400000);
    onChange(baseIso, toIsoDate(end));
    setViewYear(base.getUTCFullYear());
    setViewMonth(base.getUTCMonth());
    setSelectingPhase("start");
  };

  const applyNextWeekend = () => {
    const base = parseIsoDate(effectiveMin);
    const day = base.getUTCDay(); // 0=Sun..5=Fri
    const daysUntilFriday = (5 - day + 7) % 7 || 7;
    const fri = new Date(base.getTime() + daysUntilFriday * 86400000);
    const sun = new Date(fri.getTime() + 2 * 86400000);
    onChange(toIsoDate(fri), toIsoDate(sun));
    setViewYear(fri.getUTCFullYear());
    setViewMonth(fri.getUTCMonth());
    setSelectingPhase("start");
  };

  const shiftMonth = (delta: number) => {
    const shifted = addMonths(viewYear, viewMonth, delta);
    setViewYear(shifted.year);
    setViewMonth(shifted.month);
  };

  const renderMonth = (year: number, monthIndex: number) => {
    const cells = buildMonthGrid(year, monthIndex);
    return (
      <div className="space-y-3 flex-1 min-w-0">
        <div className="text-center font-bold text-sm tracking-wide text-[var(--m3-on-surface)]">
          {MONTHS[monthIndex]} {year}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)] pb-1"
            >
              {w}
            </div>
          ))}

          {cells.map((iso, idx) => {
            if (!iso) {
              return <div key={`empty-${idx}`} className="h-10" />;
            }

            const isDisabled = iso < effectiveMin;
            const isStart = iso === startDate;
            const isEnd = iso === previewEnd && previewEnd >= startDate;
            const inRange =
              Boolean(startDate && previewEnd) && iso > startDate && iso < previewEnd;
            const isToday = iso === todayIso;
            const dayNum = Number(iso.slice(8, 10));

            let wrapperBg = "";
            if (inRange) {
              wrapperBg = "bg-[var(--m3-primary-container)]/65";
            } else if (isStart && previewEnd > startDate) {
              wrapperBg =
                "bg-gradient-to-r from-transparent via-[var(--m3-primary-container)]/65 to-[var(--m3-primary-container)]/65";
            } else if (isEnd && previewEnd > startDate) {
              wrapperBg =
                "bg-gradient-to-l from-transparent via-[var(--m3-primary-container)]/65 to-[var(--m3-primary-container)]/65";
            }

            return (
              <div
                key={iso}
                className={`h-10 flex items-center justify-center ${wrapperBg}`}
                onMouseEnter={() => {
                  if (selectingPhase === "end" && !isDisabled) setHoverDate(iso);
                }}
              >
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleDayClick(iso)}
                  aria-label={`Select ${formatPrettyDate(iso)}`}
                  className={`w-9 h-9 rounded-full text-xs font-semibold transition-all relative flex items-center justify-center ${
                    isDisabled
                      ? "opacity-30 cursor-not-allowed text-[var(--m3-on-surface-variant)]"
                      : isStart || isEnd
                        ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-sm scale-105"
                        : inRange
                          ? "text-[var(--m3-on-primary-container)] hover:bg-[var(--m3-primary)]/15"
                          : "text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]"
                  } ${
                    isToday && !isStart && !isEnd
                      ? "ring-1 ring-[var(--m3-primary)]"
                      : ""
                  }`}
                >
                  {dayNum}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-[26px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] p-4 sm:p-5 space-y-5 shadow-sm">
      {/* Top Selected Range Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setSelectingPhase("start")}
          className={`text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
            selectingPhase === "start"
              ? "border-2 border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/35"
              : "border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]"
          }`}
        >
          <span className="w-9 h-9 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shrink-0">
            <PlaneTakeoff className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
              Departure {selectingPhase === "start" ? "· Pick date" : ""}
            </p>
            <p className="text-sm font-bold truncate">{formatPrettyDate(startDate)}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectingPhase("end")}
          className={`text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
            selectingPhase === "end"
              ? "border-2 border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/35"
              : "border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]"
          }`}
        >
          <span className="w-9 h-9 rounded-xl bg-[var(--m3-secondary)] text-[var(--m3-on-secondary)] flex items-center justify-center shrink-0">
            <PlaneLanding className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-secondary)]">
              Return {selectingPhase === "end" ? "· Pick end date" : ""}
            </p>
            <p className="text-sm font-bold truncate">{formatPrettyDate(previewEnd)}</p>
          </div>
        </button>
      </div>

      {/* Quick Presets & Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--m3-outline-variant)] py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)] mr-1 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> Quick:
          </span>
          <Chip size="small" label="Next Weekend" clickable onClick={applyNextWeekend} variant="outlined" />
          <Chip size="small" label="3 Days" clickable onClick={() => applyDurationPreset(3)} variant="outlined" />
          <Chip size="small" label="5 Days" clickable onClick={() => applyDurationPreset(5)} variant="outlined" />
          <Chip size="small" label="7 Days" clickable onClick={() => applyDurationPreset(7)} variant="outlined" />
          <Chip size="small" label="10 Days" clickable onClick={() => applyDurationPreset(10)} variant="outlined" />
        </div>

        <div className="flex items-center gap-1">
          <IconButton
            size="small"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            sx={{ backgroundColor: "var(--m3-surface-container)" }}
          >
            <ChevronLeft className="w-4 h-4" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            sx={{ backgroundColor: "var(--m3-surface-container)" }}
          >
            <ChevronRight className="w-4 h-4" />
          </IconButton>
        </div>
      </div>

      {/* Dual Month Calendar Grid */}
      <motion.div
        key={`${viewYear}-${viewMonth}`}
        initial={{ opacity: 0.7, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
        className={`flex flex-col ${compact ? "" : "md:flex-row"} gap-6`}
        onMouseLeave={() => setHoverDate(null)}
      >
        {renderMonth(viewYear, viewMonth)}
        {!compact && (
          <div className="hidden md:block w-px bg-[var(--m3-outline-variant)]" />
        )}
        {!compact && (
          <div className="hidden md:flex flex-1 min-w-0">
            {renderMonth(nextMonth.year, nextMonth.month)}
          </div>
        )}
      </motion.div>

      {/* Footer Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--m3-outline-variant)] text-xs">
        <div className="flex items-center gap-2 text-[var(--m3-on-surface-variant)]">
          <CalendarIcon className="w-4 h-4 text-[var(--m3-primary)]" />
          {totalDays > 0 ? (
            <span>
              <strong className="text-[var(--m3-on-surface)]">
                {totalDays} {totalDays === 1 ? "Day" : "Days"}
              </strong>{" "}
              ({Math.max(0, totalDays - 1)}{" "}
              {totalDays - 1 === 1 ? "Night" : "Nights"}) · Max {maxDays} days
            </span>
          ) : (
            <span>Click a departure and return date</span>
          )}
        </div>

        <Button
          size="small"
          variant="text"
          startIcon={<RotateCcw className="w-3.5 h-3.5" />}
          onClick={() => {
            const base = parseIsoDate(effectiveMin);
            const end = new Date(base.getTime() + 4 * 86400000);
            onChange(effectiveMin, toIsoDate(end));
            setViewYear(base.getUTCFullYear());
            setViewMonth(base.getUTCMonth());
            setSelectingPhase("start");
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
