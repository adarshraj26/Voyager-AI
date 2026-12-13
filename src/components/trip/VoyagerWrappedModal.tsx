"use client";

import React, { useMemo, useState } from "react";
import { Award, Compass, Download, MapPin, Sparkles, Trophy, Users } from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { useNotification } from "@/components/ui/NotificationProvider";
import { formatCurrency } from "@/lib/utilities/currency";
import { computeTripWrappedStats } from "@/lib/utilities/wrapped-stats";
import type { SerializedTrip } from "@/types/trip";

type PosterThemeKey = "emerald" | "sunset" | "midnight";

const POSTER_THEMES: Record<
  PosterThemeKey,
  {
    label: string;
    bgTop: string;
    bgBottom: string;
    accent: string;
    cardBg: string;
    textMuted: string;
  }
> = {
  emerald: {
    label: "Goa Emerald",
    bgTop: "#003731",
    bgBottom: "#081C1A",
    accent: "#6ED8C8",
    cardBg: "rgba(255,255,255,0.08)",
    textMuted: "#B7DCD6",
  },
  sunset: {
    label: "Jaipur Sunset",
    bgTop: "#4B2314",
    bgBottom: "#1E110E",
    accent: "#FFB876",
    cardBg: "rgba(255,255,255,0.09)",
    textMuted: "#F2CBB4",
  },
  midnight: {
    label: "Himalayan Night",
    bgTop: "#13293D",
    bgBottom: "#0A121A",
    accent: "#8ECAE6",
    cardBg: "rgba(255,255,255,0.08)",
    textMuted: "#BDD6E6",
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function VoyagerWrappedModal({
  open,
  onClose,
  trip,
}: {
  open: boolean;
  onClose: () => void;
  trip: SerializedTrip;
}) {
  const { notify } = useNotification();
  const [themeKey, setThemeKey] = useState<PosterThemeKey>("emerald");
  const stats = useMemo(() => computeTripWrappedStats(trip), [trip]);
  const theme = POSTER_THEMES[themeKey];

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 1920);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle decorative glow circle
    ctx.fillStyle = `${theme.accent}22`;
    ctx.beginPath();
    ctx.arc(880, 260, 320, 0, Math.PI * 2);
    ctx.fill();

    // Header badge
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("VOYAGER AI · TRIP WRAPPED", 84, 130);

    // Title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 66px sans-serif";
    const titleLines =
      stats.tripTitle.length > 24
        ? [stats.tripTitle.slice(0, 24), stats.tripTitle.slice(24, 48)]
        : [stats.tripTitle];
    titleLines.forEach((line, i) => {
      ctx.fillText(line.trim(), 84, 225 + i * 78);
    });

    const afterTitleY = 225 + titleLines.length * 78 + 20;
    ctx.fillStyle = theme.textMuted;
    ctx.font = "500 34px sans-serif";
    ctx.fillText(
      `${stats.destination}  ·  ${stats.totalDays} Days  ·  ${stats.travelers} Travellers`,
      84,
      afterTitleY
    );

    // Route Map Box
    const mapY = afterTitleY + 60;
    ctx.fillStyle = theme.cardBg;
    roundRect(ctx, 84, mapY, 912, 340, 36);
    ctx.fill();

    ctx.fillStyle = theme.accent;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("ROUTE TRAIL", 124, mapY + 54);

    if (stats.routePoints.length > 0) {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      stats.routePoints.forEach((pt, idx) => {
        const px = 124 + (pt.x / 100) * 830;
        const py = mapY + 75 + (pt.y / 100) * 230;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      stats.routePoints.forEach((pt, idx) => {
        const px = 124 + (pt.x / 100) * 830;
        const py = mapY + 75 + (pt.y / 100) * 230;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.bgBottom;
        ctx.font = "bold 16px sans-serif";
        ctx.fillText(String(idx + 1), px - 5, py + 6);
      });
    }

    // 2x2 KPI Bento Cards
    const kpiY = mapY + 380;
    const kpis = [
      { label: "DISTANCE COVERED", value: `${stats.totalKm} km` },
      { label: "PLACES EXPLORED", value: `${stats.totalStops} Stops` },
      {
        label: "PER PERSON EST.",
        value: formatCurrency(stats.perPersonCost, stats.currency),
      },
      { label: "BUDGET TIER", value: stats.budgetTier },
    ];
    kpis.forEach((kpi, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 84 + col * 470;
      const by = kpiY + row * 190;
      ctx.fillStyle = theme.cardBg;
      roundRect(ctx, bx, by, 442, 165, 30);
      ctx.fill();
      ctx.fillStyle = theme.textMuted;
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(kpi.label, bx + 32, by + 56);
      ctx.fillStyle = theme.accent;
      ctx.font = "bold 46px sans-serif";
      ctx.fillText(kpi.value, bx + 32, by + 124);
    });

    // Awards Section
    const awardsY = kpiY + 410;
    ctx.fillStyle = theme.cardBg;
    roundRect(ctx, 84, awardsY, 912, 230, 34);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("TRIP AWARDS & SPLIT HIGHLIGHTS", 124, awardsY + 55);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 32px sans-serif";
    const scenicText = stats.mostScenicDay
      ? `Most Scenic Day: Day ${stats.mostScenicDay.dayNumber} (${stats.mostScenicDay.stopCount} spots)`
      : `Balanced ${stats.totalDays}-Day Route`;
    ctx.fillText(scenicText.slice(0, 44), 124, awardsY + 115);

    const mvpText = stats.mvpSpender
      ? `Trip MVP Spender: ${stats.mvpSpender.name} (${formatCurrency(
          stats.mvpSpender.paid,
          stats.currency
        )} paid)`
      : `Est. Group Total: ${formatCurrency(stats.totalPlannedCost, stats.currency)}`;
    ctx.fillStyle = theme.textMuted;
    ctx.font = "500 30px sans-serif";
    ctx.fillText(mvpText.slice(0, 48), 124, awardsY + 175);

    // Top Highlights List
    const listY = awardsY + 270;
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("TOP STOPS ON THIS TRIP", 84, listY);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "500 32px sans-serif";
    stats.topHighlights.slice(0, 4).forEach((spot, i) => {
      ctx.fillText(`0${i + 1}.  ${spot.slice(0, 38)}`, 84, listY + 62 + i * 54);
    });

    // Footer watermark
    ctx.fillStyle = theme.textMuted;
    ctx.font = "500 26px sans-serif";
    ctx.fillText(`Planned with Voyager AI  ·  ${stats.dateRange}`, 84, 1840);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stats.tripTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-wrapped.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify("Downloaded 9:16 Voyager Wrapped Story PNG!", "success");
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-bold">
          <Trophy className="w-5 h-5 text-[var(--m3-primary)]" />
          Voyager Wrapped · Story Poster
        </span>
        <Chip size="small" color="primary" icon={<Sparkles className="w-3.5 h-3.5" />} label="9:16 PNG Ready" />
      </DialogTitle>

      <DialogContent className="space-y-4">
        {/* Theme Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Story Card Theme:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(POSTER_THEMES) as PosterThemeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-all ${
                  themeKey === key
                    ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]"
                    : "bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]"
                }`}
              >
                {POSTER_THEMES[key].label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Interactive 9:16 Preview Poster */}
        <div
          className="mx-auto max-w-[360px] rounded-[28px] p-5 text-white shadow-2xl space-y-4 border border-white/15"
          style={{
            background: `linear-gradient(165deg, ${theme.bgTop}, ${theme.bgBottom})`,
          }}
        >
          <div className="space-y-1">
            <p
              className="text-[10px] font-bold tracking-[0.2em] uppercase"
              style={{ color: theme.accent }}
            >
              VOYAGER AI · TRIP WRAPPED
            </p>
            <h3 className="text-xl font-extrabold leading-tight">{stats.tripTitle}</h3>
            <p className="text-xs flex items-center gap-1" style={{ color: theme.textMuted }}>
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {stats.destination} · {stats.totalDays}D · {stats.travelers} Travellers
            </p>
          </div>

          {/* Mini SVG Route Graph */}
          <div
            className="rounded-2xl p-3 space-y-1.5"
            style={{ backgroundColor: theme.cardBg }}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: theme.accent }}
            >
              Route Path · {stats.totalStops} Places
            </p>
            <svg viewBox="0 0 100 100" className="w-full h-24">
              {stats.routePoints.length > 1 && (
                <polyline
                  points={stats.routePoints.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth="2.2"
                  strokeDasharray="3 2.5"
                />
              )}
              {stats.routePoints.map((p, idx) => (
                <g key={`${p.label}-${idx}`}>
                  <circle cx={p.x} cy={p.y} r="3.6" fill="#FFFFFF" />
                </g>
              ))}
            </svg>
          </div>

          {/* 2x2 Stats Grid */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-2xl p-3" style={{ backgroundColor: theme.cardBg }}>
              <p className="text-[10px] uppercase opacity-75">Distance</p>
              <p className="text-base font-extrabold" style={{ color: theme.accent }}>
                {stats.totalKm} km
              </p>
            </div>
            <div className="rounded-2xl p-3" style={{ backgroundColor: theme.cardBg }}>
              <p className="text-[10px] uppercase opacity-75">Per Person</p>
              <p className="text-base font-extrabold" style={{ color: theme.accent }}>
                {formatCurrency(stats.perPersonCost, stats.currency)}
              </p>
            </div>
          </div>

          {/* Group Split & Scenic Awards */}
          <div
            className="rounded-2xl p-3 space-y-1.5 text-xs"
            style={{ backgroundColor: theme.cardBg }}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
              style={{ color: theme.accent }}
            >
              <Award className="w-3.5 h-3.5" /> Trip Awards
            </p>
            {stats.mostScenicDay && (
              <p className="flex items-center gap-1.5 font-medium">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                Most Scenic: Day {stats.mostScenicDay.dayNumber} ({stats.mostScenicDay.stopCount}{" "}
                stops)
              </p>
            )}
            <p className="flex items-center gap-1.5 font-medium">
              <Users className="w-3.5 h-3.5 shrink-0" />
              {stats.mvpSpender
                ? `Trip MVP Spender: ${stats.mvpSpender.name} (${formatCurrency(
                    stats.mvpSpender.paid,
                    stats.currency
                  )})`
                : `Est. Trip Total: ${formatCurrency(stats.totalPlannedCost, stats.currency)}`}
            </p>
          </div>

          {stats.topHighlights.length > 0 && (
            <div className="space-y-1">
              <p
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: theme.accent }}
              >
                Top Highlights
              </p>
              <div className="flex flex-wrap gap-1">
                {stats.topHighlights.slice(0, 4).map((h) => (
                  <span
                    key={h}
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{ backgroundColor: theme.cardBg }}
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>

      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="contained"
          onClick={handleDownloadPng}
          startIcon={<Download className="w-4 h-4" />}
        >
          Download Story PNG
        </Button>
      </DialogActions>
    </Dialog>
  );
}
