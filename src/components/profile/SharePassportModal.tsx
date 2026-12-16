"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Compass,
  Copy,
  Download,
  Plane,
  Share2,
  Sparkles,
  Stamp,
} from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { useNotification } from "@/components/ui/NotificationProvider";
import type { PassportStats } from "@/lib/utilities/passport";

type TemplateKey = "foil" | "boarding" | "story";
type CardThemeKey = "royal" | "emerald" | "sunset" | "obsidian";

const CARD_THEMES: Record<
  CardThemeKey,
  {
    label: string;
    bgTop: string;
    bgMid: string;
    bgBottom: string;
    accent: string;
    muted: string;
    foil: string;
  }
> = {
  royal: {
    label: "Royal Indigo",
    bgTop: "#2E267A",
    bgMid: "#1B1648",
    bgBottom: "#0E0C22",
    accent: "#C5C3FF",
    muted: "#DCD9F4",
    foil: "#F2D28B",
  },
  emerald: {
    label: "Coastal Emerald",
    bgTop: "#00554B",
    bgMid: "#02322D",
    bgBottom: "#071816",
    accent: "#72E6D4",
    muted: "#C4ECE6",
    foil: "#FFE0A3",
  },
  sunset: {
    label: "Jaipur Sunset",
    bgTop: "#8B244E",
    bgMid: "#4F1530",
    bgBottom: "#1E0B15",
    accent: "#FFB2CF",
    muted: "#F6D3E1",
    foil: "#FFDF9E",
  },
  obsidian: {
    label: "Midnight Gold",
    bgTop: "#1F242D",
    bgMid: "#13161C",
    bgBottom: "#090B0E",
    accent: "#F5C97B",
    muted: "#D2D7DF",
    foil: "#FFE3A8",
  },
};

const BARCODE_PATTERN = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 4, 1, 2, 1, 3];

function drawRoundRect(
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

export function SharePassportModal({
  open,
  onClose,
  travelerName,
  stats,
}: {
  open: boolean;
  onClose: () => void;
  travelerName: string;
  stats: PassportStats;
}) {
  const { notify } = useNotification();
  const [template, setTemplate] = useState<TemplateKey>("foil");
  const [themeKey, setThemeKey] = useState<CardThemeKey>("royal");
  const theme = CARD_THEMES[themeKey];
  const initial = (travelerName || "V").trim()[0]?.toUpperCase() || "V";

  const renderCanvasBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }

      const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(0.55, theme.bgMid);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1350);

      // Decorative compass rings
      ctx.strokeStyle = `${theme.foil}22`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(880, 230, 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      ctx.arc(880, 230, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (template === "boarding") {
        // First-Class Boarding Pass PNG
        drawRoundRect(ctx, 74, 90, 932, 1170, 44);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = `${theme.foil}70`;
        ctx.stroke();

        // Ticket punch notches
        ctx.fillStyle = theme.bgBottom;
        ctx.beginPath();
        ctx.arc(74, 920, 32, 0, Math.PI * 2);
        ctx.arc(1006, 920, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.setLineDash([14, 12]);
        ctx.strokeStyle = `${theme.foil}88`;
        ctx.beginPath();
        ctx.moveTo(118, 920);
        ctx.lineTo(962, 920);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = theme.foil;
        ctx.font = "bold 26px sans-serif";
        ctx.fillText("VOYAGER AIRWAYS · FIRST CLASS PASS", 122, 178);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 62px sans-serif";
        ctx.fillText(travelerName.slice(0, 21), 122, 268);

        ctx.fillStyle = theme.muted;
        ctx.font = "bold 26px monospace";
        ctx.fillText(`${stats.passportNumber} · SEAT 01A · ${stats.rankTitle.toUpperCase()}`, 122, 322);

        // Route Banner
        ctx.fillStyle = theme.accent;
        ctx.font = "bold 92px sans-serif";
        ctx.fillText("IND", 122, 476);
        ctx.fillStyle = theme.foil;
        ctx.font = "bold 46px sans-serif";
        ctx.fillText("✈ ━━━━━━", 345, 460);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 76px sans-serif";
        ctx.fillText(`${stats.hubsVisitedCount}/12 HUBS`, 615, 476);

        const cells = [
          { k: "TRIPS COMPLETED", v: `${stats.tripsCompleted}` },
          { k: "DAYS EXPLORED", v: `${stats.totalDaysExplored} Days` },
          { k: "ROUTE MAPPED", v: `${stats.totalDistanceKm} km` },
          { k: "STAMPS MINTED", v: `${stats.stamps.length} Seals` },
        ];
        cells.forEach((cell, i) => {
          const x = 122 + (i % 2) * 432;
          const y = 556 + Math.floor(i / 2) * 158;
          drawRoundRect(ctx, x, y, 400, 130, 24);
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.fill();
          ctx.fillStyle = theme.muted;
          ctx.font = "bold 22px sans-serif";
          ctx.fillText(cell.k, x + 28, y + 48);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 46px sans-serif";
          ctx.fillText(cell.v, x + 28, y + 102);
        });

        for (let i = 0; i < 42; i++) {
          const bw = BARCODE_PATTERN[i % BARCODE_PATTERN.length] * 3.5;
          ctx.fillStyle = i % 3 === 0 ? theme.foil : "#FFFFFF";
          ctx.fillRect(140 + i * 19, 985, bw, 135);
        }
        ctx.fillStyle = theme.muted;
        ctx.font = "22px monospace";
        ctx.fillText(stats.mrzLine, 140, 1180);
      } else if (template === "story") {
        // Editorial Poster Story Wrap PNG
        ctx.fillStyle = `${theme.foil}18`;
        ctx.save();
        ctx.translate(640, -100);
        ctx.rotate((18 * Math.PI) / 180);
        ctx.fillRect(0, 0, 520, 1600);
        ctx.restore();

        ctx.fillStyle = theme.foil;
        ctx.font = "bold 30px sans-serif";
        ctx.fillText("VOYAGER AI · 2026 RECAP", 86, 128);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 74px sans-serif";
        ctx.fillText(travelerName.slice(0, 20), 86, 224);

        ctx.fillStyle = theme.accent;
        ctx.font = "italic bold 38px serif";
        ctx.fillText(`"${stats.personaTitle}"`, 86, 286);

        drawRoundRect(ctx, 86, 355, 908, 340, 44);
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        ctx.fill();
        ctx.strokeStyle = `${theme.foil}65`;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = theme.foil;
        ctx.font = "bold 190px sans-serif";
        ctx.fillText(String(stats.tripsCompleted), 134, 580);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 46px sans-serif";
        ctx.fillText("TRIPS COMPLETED", 385, 495);
        ctx.fillStyle = theme.muted;
        ctx.font = "30px sans-serif";
        ctx.fillText(`${stats.totalTripsPlanned} Planned · ${stats.citiesCount} Cities`, 385, 560);

        const bars = [
          { k: "DAYS ON THE ROAD", v: `${stats.totalDaysExplored} Days` },
          { k: "ROUTE DISTANCE", v: `${stats.totalDistanceKm} km` },
          { k: "INDIA HUBS CONQUERED", v: `${stats.hubsVisitedCount} / 12` },
        ];
        bars.forEach((b, idx) => {
          const y = 740 + idx * 142;
          drawRoundRect(ctx, 86, y, 908, 114, 28);
          ctx.fillStyle = "rgba(0,0,0,0.34)";
          ctx.fill();
          ctx.fillStyle = theme.muted;
          ctx.font = "bold 24px sans-serif";
          ctx.fillText(b.k, 130, y + 66);
          ctx.fillStyle = theme.foil;
          ctx.font = "bold 44px sans-serif";
          ctx.fillText(b.v, 645, y + 70);
        });

        ctx.fillStyle = theme.accent;
        ctx.font = "bold 26px monospace";
        ctx.fillText(`${stats.rankTitle.toUpperCase()} · VOYAGER-AI`, 86, 1255);
      } else {
        // Collector's Embossed Foil Passport Page
        drawRoundRect(ctx, 48, 48, 984, 1254, 46);
        ctx.strokeStyle = theme.foil;
        ctx.lineWidth = 4;
        ctx.stroke();
        drawRoundRect(ctx, 68, 68, 944, 1214, 34);
        ctx.strokeStyle = `${theme.foil}44`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = theme.foil;
        ctx.font = "bold 24px sans-serif";
        ctx.fillText("REPUBLIC OF EXPLORATION · INDIA PASSPORT", 110, 140);

        // Avatar circle
        ctx.fillStyle = theme.foil;
        ctx.beginPath();
        ctx.arc(165, 255, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.bgBottom;
        ctx.font = "bold 50px sans-serif";
        ctx.fillText(initial, 146, 273);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 60px serif";
        ctx.fillText(travelerName.slice(0, 19), 245, 250);
        ctx.fillStyle = theme.accent;
        ctx.font = "bold 27px monospace";
        ctx.fillText(`${stats.passportNumber} · ${stats.rankTitle.toUpperCase()}`, 245, 300);

        const metrics = [
          { k: "COMPLETED", v: `${stats.tripsCompleted}` },
          { k: "EXPLORED", v: `${stats.totalDaysExplored}d` },
          { k: "ROUTE", v: `${stats.totalDistanceKm} km` },
        ];
        metrics.forEach((m, i) => {
          const x = 110 + i * 296;
          drawRoundRect(ctx, x, 360, 272, 118, 24);
          ctx.fillStyle = "rgba(255,255,255,0.09)";
          ctx.fill();
          ctx.fillStyle = theme.muted;
          ctx.font = "bold 20px sans-serif";
          ctx.fillText(m.k, x + 24, 405);
          ctx.fillStyle = theme.foil;
          ctx.font = "bold 40px sans-serif";
          ctx.fillText(m.v, x + 24, 456);
        });

        ctx.fillStyle = theme.foil;
        ctx.font = "bold 24px sans-serif";
        ctx.fillText("OFFICIAL VISA & ROUTE INK STAMPS", 110, 545);

        stats.stamps.slice(0, 6).forEach((st, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = 110 + col * 444;
          const sy = 578 + row * 170;
          ctx.save();
          ctx.translate(sx + 206, sy + 70);
          ctx.rotate((st.rotationDeg * Math.PI) / 180);
          drawRoundRect(ctx, -206, -70, 412, 140, 24);
          ctx.fillStyle = "rgba(0,0,0,0.34)";
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.strokeStyle = theme.foil;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = theme.foil;
          ctx.font = "bold 24px monospace";
          ctx.fillText(st.code, -176, -24);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 32px sans-serif";
          ctx.fillText(st.label.slice(0, 15), -176, 18);
          ctx.fillStyle = theme.accent;
          ctx.font = "bold 18px sans-serif";
          ctx.fillText(`${st.subtitle} · ${st.dateLabel}`, -176, 50);
          ctx.restore();
        });

        drawRoundRect(ctx, 110, 1126, 860, 108, 22);
        ctx.fillStyle = "rgba(0,0,0,0.38)";
        ctx.fill();
        ctx.fillStyle = theme.foil;
        ctx.font = "bold 25px monospace";
        ctx.fillText(stats.mrzLine, 138, 1175);
        ctx.fillStyle = theme.muted;
        ctx.font = "21px sans-serif";
        ctx.fillText("Verified by Voyager AI · India Travel Studio", 138, 1212);
      }

      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  };

  const handleDownloadPng = async () => {
    const blob = await renderCanvasBlob();
    if (!blob) {
      notify("Could not generate passport image.", "error");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${travelerName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${template}-passport.png`;
    link.click();
    URL.revokeObjectURL(url);
    notify("Traveler Passport PNG downloaded!", "success");
  };

  const handleNativeShare = async () => {
    const shareText = `✈️ My Voyager AI Traveler Passport (${stats.rankTitle})\n✅ ${stats.tripsCompleted} Trips Completed · ${stats.hubsVisitedCount}/12 India Hubs Stamped · ${stats.totalDaysExplored} Days Explored (${stats.totalDistanceKm} km)`;
    const blob = await renderCanvasBlob();
    if (blob && navigator.share) {
      const file = new File([blob], "voyager-passport.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: `${travelerName}'s Voyager Passport`,
            text: shareText,
            files: [file],
          });
          notify("Shared Traveler Passport!", "success");
          return;
        } catch {
          // User cancelled native share
        }
      }
    }
    await handleDownloadPng();
  };

  const handleCopyCaption = async () => {
    const caption = `🌍 *${travelerName}'s Voyager AI Passport*\n🏅 Rank: ${stats.rankTitle}\n✅ Trips Completed: ${stats.tripsCompleted}\n📍 India Hubs Stamped: ${stats.hubsVisitedCount}/12\n🗓️ Days Explored: ${stats.totalDaysExplored} · 🛣️ ${stats.totalDistanceKm} km\n#VoyagerAI #IndiaTravel`;
    await navigator.clipboard.writeText(caption);
    notify("Social media passport caption copied!", "success");
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-bold">
          <Sparkles className="w-5 h-5 text-[var(--m3-primary)]" />
          Share Traveler Passport
        </span>
        <Chip size="small" label={`${stats.tripsCompleted} Completed`} color="primary" />
      </DialogTitle>

      <DialogContent className="space-y-4">
        {/* Template + Foil Color Selectors */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "foil", label: "Luxury Foil", icon: Stamp },
                { key: "boarding", label: "Boarding Pass", icon: Plane },
                { key: "story", label: "IG Stat Card", icon: Award },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <Chip
                  key={item.key}
                  icon={<Icon className="w-3.5 h-3.5" />}
                  label={item.label}
                  size="small"
                  clickable
                  color={template === item.key ? "primary" : "default"}
                  variant={template === item.key ? "filled" : "outlined"}
                  onClick={() => setTemplate(item.key)}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {(Object.keys(CARD_THEMES) as CardThemeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setThemeKey(key)}
                title={CARD_THEMES[key].label}
                aria-label={`Use ${CARD_THEMES[key].label} card style`}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                  themeKey === key
                    ? "border-[var(--m3-primary)] scale-115"
                    : "border-white/50 opacity-80 hover:opacity-100"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${CARD_THEMES[key].bgTop}, ${CARD_THEMES[key].foil})`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Distinct Animated Template Previews */}
        <AnimatePresence mode="wait">
          {template === "foil" && (
            <motion.div
              key="foil"
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-[28px] p-1.5 shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${theme.foil}, ${theme.bgMid}, ${theme.foil})`,
              }}
            >
              <div
                className="relative rounded-[23px] p-5 text-white overflow-hidden space-y-4 border border-white/15"
                style={{
                  background: `linear-gradient(155deg, ${theme.bgTop}, ${theme.bgMid}, ${theme.bgBottom})`,
                }}
              >
                {/* Watermark Compass SVG */}
                <Compass
                  className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 opacity-[0.08]"
                  style={{ color: theme.foil }}
                />

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-extrabold shadow-md shrink-0"
                      style={{ backgroundColor: theme.foil, color: theme.bgBottom }}
                    >
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="text-[9px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: theme.foil }}
                      >
                        Republic of Exploration · India
                      </p>
                      <h3 className="text-xl font-editorial-serif italic font-bold truncate">
                        {travelerName}
                      </h3>
                      <p className="text-[11px] font-mono opacity-85 truncate" style={{ color: theme.accent }}>
                        {stats.passportNumber} · {stats.rankTitle}
                      </p>
                    </div>
                  </div>
                  <div
                    className="w-14 h-14 rounded-full border-2 border-dashed flex flex-col items-center justify-center shrink-0 rotate-6"
                    style={{ borderColor: theme.foil, color: theme.foil }}
                  >
                    <span className="text-base font-extrabold leading-none">{stats.tripsCompleted}</span>
                    <span className="text-[8px] font-bold uppercase tracking-wider">DONE</span>
                  </div>
                </div>

                {/* Tilted Collectible Ink Stamps */}
                <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {stats.stamps.slice(0, 3).map((st) => (
                    <div
                      key={st.id}
                      className="p-2.5 rounded-xl border-2 border-dashed bg-black/25 space-y-0.5"
                      style={{
                        borderColor: `${theme.foil}95`,
                        transform: `rotate(${st.rotationDeg * 0.45}deg)`,
                      }}
                    >
                      <p className="text-[10px] font-mono font-extrabold" style={{ color: theme.foil }}>
                        {st.code}
                      </p>
                      <p className="text-xs font-extrabold truncate">{st.label}</p>
                      <p className="text-[9px] opacity-75 truncate">{st.dateLabel}</p>
                    </div>
                  ))}
                </div>

                <div className="relative z-10 p-2.5 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between text-[10px] font-mono">
                  <span className="truncate opacity-80" style={{ color: theme.foil }}>
                    {stats.mrzLine}
                  </span>
                  <span className="font-bold shrink-0 ml-2">{stats.totalDistanceKm} km</span>
                </div>
              </div>
            </motion.div>
          )}

          {template === "boarding" && (
            <motion.div
              key="boarding"
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-[26px] text-white shadow-2xl overflow-hidden border"
              style={{
                background: `linear-gradient(145deg, ${theme.bgTop}, ${theme.bgBottom})`,
                borderColor: `${theme.foil}65`,
              }}
            >
              {/* Top Airline Strip */}
              <div
                className="px-5 py-3 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: theme.foil, color: theme.bgBottom }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5" /> Voyager Airways · Boarding Pass
                </span>
                <span>Seat 01A · First Class</span>
              </div>

              {/* Main Ticket Body */}
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider opacity-70">Passenger</p>
                    <p className="text-lg font-extrabold">{travelerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider opacity-70">Rank</p>
                    <p className="text-xs font-bold" style={{ color: theme.foil }}>
                      {stats.rankTitle}
                    </p>
                  </div>
                </div>

                {/* Big IND -> HUBS Flight Vector */}
                <div className="py-3 px-4 rounded-2xl bg-black/25 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-black tracking-tight" style={{ color: theme.accent }}>
                      IND
                    </p>
                    <p className="text-[10px] opacity-70">Origin</p>
                  </div>
                  <div className="flex-1 flex items-center gap-1.5 px-2">
                    <span className="h-px flex-1 border-b border-dashed border-white/40" />
                    <Plane className="w-4 h-4 shrink-0" style={{ color: theme.foil }} />
                    <span className="h-px flex-1 border-b border-dashed border-white/40" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black tracking-tight text-white">
                      {stats.hubsVisitedCount}/12
                    </p>
                    <p className="text-[10px] opacity-70">India Hubs</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white/8">
                    <p className="text-[9px] opacity-70">COMPLETED</p>
                    <p className="text-base font-extrabold" style={{ color: theme.foil }}>
                      {stats.tripsCompleted}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/8">
                    <p className="text-[9px] opacity-70">DAYS</p>
                    <p className="text-base font-extrabold">{stats.totalDaysExplored}d</p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/8">
                    <p className="text-[9px] opacity-70">DISTANCE</p>
                    <p className="text-base font-extrabold">{stats.totalDistanceKm} km</p>
                  </div>
                </div>
              </div>

              {/* Perforated Cutout Divider */}
              <div className="relative flex items-center">
                <span className="w-4 h-8 rounded-r-full bg-[var(--m3-surface-high)] -ml-px" />
                <div className="flex-1 border-t-2 border-dashed border-white/30 mx-2" />
                <span className="w-4 h-8 rounded-l-full bg-[var(--m3-surface-high)] -mr-px" />
              </div>

              {/* Tear-Off Barcode Stub */}
              <div className="px-5 py-3.5 flex items-center justify-between gap-4 bg-black/25">
                <div className="flex items-stretch gap-1 h-9">
                  {BARCODE_PATTERN.map((w, idx) => (
                    <span
                      key={idx}
                      className="rounded-xs"
                      style={{
                        width: `${w * 2}px`,
                        backgroundColor: idx % 4 === 0 ? theme.foil : "#FFFFFF",
                        opacity: 0.9,
                      }}
                    />
                  ))}
                </div>
                <div className="text-right font-mono text-[10px] opacity-80">
                  <p>{stats.passportNumber}</p>
                  <p style={{ color: theme.accent }}>{stats.stamps.length} VISA SEALS</p>
                </div>
              </div>
            </motion.div>
          )}

          {template === "story" && (
            <motion.div
              key="story"
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-[30px] p-5 sm:p-6 text-white shadow-2xl overflow-hidden border border-white/15 space-y-4"
              style={{
                background: `linear-gradient(160deg, ${theme.bgTop}, ${theme.bgBottom})`,
              }}
            >
              {/* Diagonal Poster Accent Stripe */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-56 h-72 rotate-12 opacity-15 rounded-3xl"
                style={{ backgroundColor: theme.foil }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <span
                  className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
                  style={{ backgroundColor: `${theme.foil}26`, color: theme.foil }}
                >
                  Voyager Wrapped 2026
                </span>
                <span className="font-cursive text-xl -rotate-3" style={{ color: theme.accent }}>
                  ✦ keep roaming!
                </span>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-4 py-2">
                <div>
                  <p className="text-6xl font-black leading-none" style={{ color: theme.foil }}>
                    {stats.tripsCompleted}
                  </p>
                  <p className="text-sm font-extrabold uppercase tracking-wider mt-1">
                    Trips Completed
                  </p>
                  <p className="text-xs opacity-75">
                    {stats.totalTripsPlanned} saved routes · {stats.citiesCount} cities
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <h3 className="text-xl font-bold leading-tight">{travelerName}</h3>
                  <p className="text-xs font-editorial-serif italic" style={{ color: theme.accent }}>
                    {stats.personaTitle}
                  </p>
                </div>
              </div>

              <div className="relative z-10 space-y-2">
                {[
                  { label: "Days on the Road", val: `${stats.totalDaysExplored} Days` },
                  { label: "Total Route Covered", val: `${stats.totalDistanceKm} km` },
                  { label: "India Hubs Stamped", val: `${stats.hubsVisitedCount} of 12` },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="px-4 py-2.5 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between text-xs"
                  >
                    <span className="opacity-80 font-semibold">{row.label}</span>
                    <span className="font-extrabold text-sm" style={{ color: theme.foil }}>
                      {row.val}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>

      <DialogActions className="px-6 pb-5 flex-wrap gap-2 justify-between">
        <Button onClick={onClose}>Close</Button>
        <div className="flex flex-wrap gap-2">
          <Button
            size="small"
            variant="outlined"
            startIcon={<Copy className="w-3.5 h-3.5" />}
            onClick={handleCopyCaption}
          >
            Copy Caption
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Share2 className="w-3.5 h-3.5" />}
            onClick={handleNativeShare}
          >
            Share
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<Download className="w-3.5 h-3.5" />}
            onClick={handleDownloadPng}
          >
            Download PNG
          </Button>
        </div>
      </DialogActions>
    </Dialog>
  );
}
