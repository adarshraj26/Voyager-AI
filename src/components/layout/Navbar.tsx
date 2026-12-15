"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CloudRain,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  User as UserIcon,
  Vote,
  Wand2,
  X,
} from "lucide-react";
import Toolbar from "@mui/material/Toolbar";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Avatar from "@mui/material/Avatar";
import MenuMui from "@mui/material/Menu";
import Drawer from "@mui/material/Drawer";
import Tooltip from "@mui/material/Tooltip";
import { useM3Theme } from "@/theme/ThemeProvider";
import { getThemePreset, M3_THEME_PRESETS } from "@/theme/m3-tokens";
import type { NavbarNextTrip, NavbarRadarAlert } from "@/app/api/navbar-radar/route";

const QUICK_CUSTOM_HEX = ["#E11D48", "#D97706", "#2563EB", "#7C3AED", "#059669", "#0D9488"];

function NavbarInner() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const {
    mode,
    effectivePalette,
    customAccent,
    autoMatchMood,
    activeMoodDestination,
    setMode,
    setPalette,
    setCustomAccent,
    setAutoMatchMood,
    toggleMode,
  } = useM3Theme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [themeMenuEl, setThemeMenuEl] = useState<null | HTMLElement>(null);
  const [countdownEl, setCountdownEl] = useState<null | HTMLElement>(null);
  const [radarEl, setRadarEl] = useState<null | HTMLElement>(null);
  const [nextTrip, setNextTrip] = useState<NavbarNextTrip | null>(null);
  const [alerts, setAlerts] = useState<NavbarRadarAlert[]>([]);

  const activePreset = getThemePreset(effectivePalette);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/navbar-radar")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setNextTrip(data.nextTrip ?? null);
        setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      })
      .catch(() => {
        // Non-blocking radar fetch
      });
    return () => {
      cancelled = true;
    };
  }, [status, pathname]);

  const navItems = [
    { label: "Explore", href: "/explore" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "My Trips", href: "/dashboard" },
  ];

  const isActive = (href: string) => {
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Reserve vertical space so fixed floating pill never overlaps initial top content */}
      <div className="no-print h-[76px] sm:h-[86px]" aria-hidden="true" />

      <header className="no-print fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div
          className="pointer-events-auto max-w-6xl mx-auto rounded-full border border-[var(--m3-outline-variant)]/75 backdrop-blur-md shadow-lg transition-colors"
          style={{
            backgroundColor: "color-mix(in srgb, var(--m3-surface-low) 90%, transparent)",
          }}
        >
          <Toolbar
            disableGutters
            className="w-full px-3 sm:px-5 min-h-[56px] sm:min-h-[60px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-4 lg:gap-6">
              <Link href="/" className="flex items-center gap-2.5 group pl-1">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:rotate-12">
                  <Compass className="w-4.5 h-4.5" />
                </span>
                <span className="font-bold text-base sm:text-lg tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap">
                  Voyager <span className="text-[var(--m3-primary)]">AI</span>
                </span>
              </Link>

              <nav
                className="hidden md:flex items-center gap-1 p-1 rounded-full border border-[var(--m3-outline-variant)]/55"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--m3-surface-container) 62%, transparent)",
                }}
                aria-label="Main navigation"
              >
                {navItems.map((item) => (
                  <Button
                    key={item.href}
                    component={Link}
                    href={item.href}
                    size="small"
                    sx={{
                      borderRadius: 9999,
                      px: 2,
                      py: 0.6,
                      fontWeight: 600,
                      color: isActive(item.href)
                        ? "var(--m3-on-primary-container)"
                        : "var(--m3-on-surface-variant)",
                      backgroundColor: isActive(item.href)
                        ? "var(--m3-primary-container)"
                        : "transparent",
                      "&:hover": {
                        backgroundColor: "var(--m3-surface-high)",
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("voyager:open-command-palette"))}
                aria-label="Quick search and commands"
                className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                <span>Quick Jump</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[10px] font-mono">
                  Ctrl+K
                </kbd>
              </button>

              <Tooltip title="Quick Jump (Ctrl+K)">
                <IconButton
                  onClick={() => window.dispatchEvent(new CustomEvent("voyager:open-command-palette"))}
                  aria-label="Open command palette"
                  size="small"
                  sx={{
                    display: { xs: "inline-flex", lg: "none" },
                    width: 36,
                    height: 36,
                    color: "var(--m3-on-surface-variant)",
                    backgroundColor: "var(--m3-surface-container)",
                    border: "1px solid var(--m3-outline-variant)",
                    "&:hover": { backgroundColor: "var(--m3-surface-high)" },
                  }}
                >
                  <Search className="w-4 h-4" />
                </IconButton>
              </Tooltip>

              {/* Next Trip Live Countdown Pill */}
              {status === "authenticated" && nextTrip && (
                <>
                  <Tooltip title={`${nextTrip.destination} · Click for live preview`}>
                    <button
                      type="button"
                      onClick={(e) => setCountdownEl(e.currentTarget)}
                      className="hidden xl:inline-flex items-center gap-2 h-9 px-3 rounded-full bg-[var(--m3-primary-container)]/55 hover:bg-[var(--m3-primary-container)] border border-[var(--m3-primary)]/40 text-xs font-bold text-[var(--m3-on-primary-container)] transition-colors cursor-pointer"
                    >
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--m3-primary)] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--m3-primary)]" />
                      </span>
                      <span className="max-w-[96px] truncate">
                        {nextTrip.destination.split(",")[0]}
                      </span>
                      <span className="text-[10px] font-extrabold opacity-80 shrink-0">
                        · {nextTrip.statusLabel}
                      </span>
                    </button>
                  </Tooltip>

                  <MenuMui
                    anchorEl={countdownEl}
                    open={Boolean(countdownEl)}
                    onClose={() => setCountdownEl(null)}
                    disableScrollLock
                    transformOrigin={{ horizontal: "right", vertical: "top" }}
                    anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                    slotProps={{
                      paper: {
                        sx: {
                          mt: 1.5,
                          p: 1.75,
                          borderRadius: "24px",
                          width: 300,
                          maxWidth: "calc(100vw - 24px)",
                          backgroundColor:
                            "color-mix(in srgb, var(--m3-surface-low) 92%, transparent)",
                          backdropFilter: "blur(20px) saturate(150%)",
                          border: "1px solid var(--m3-outline-variant)",
                          boxShadow: "0 22px 50px -12px rgba(0, 0, 0, 0.35)",
                          backgroundImage: "none",
                        },
                      },
                      list: { sx: { p: 0 } },
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                            <CalendarClock className="w-3 h-3" /> {nextTrip.statusLabel}
                          </span>
                          <p className="text-sm font-bold truncate text-[var(--m3-on-surface)]">
                            {nextTrip.title}
                          </p>
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                            {new Date(nextTrip.startDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}{" "}
                            –{" "}
                            {new Date(nextTrip.endDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}{" "}
                            · {nextTrip.totalDays} Days
                          </p>
                        </div>
                        {nextTrip.todayTempC !== null && (
                          <span className="px-2.5 py-1 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs font-bold shrink-0">
                            {nextTrip.todayTempC}°C
                          </span>
                        )}
                      </div>

                      {nextTrip.nextStop && (
                        <div className="p-2.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                            {nextTrip.isLive ? "Up Next" : "First Highlight"} ·{" "}
                            {nextTrip.nextStop.startTime}
                          </p>
                          <p className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                            {nextTrip.nextStop.placeName}
                          </p>
                        </div>
                      )}

                      <Button
                        component={Link}
                        href={`/trips/${nextTrip.id}`}
                        onClick={() => setCountdownEl(null)}
                        fullWidth
                        size="small"
                        variant="contained"
                        endIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        sx={{ borderRadius: 9999 }}
                      >
                        Jump to Trip Studio
                      </Button>
                    </div>
                  </MenuMui>
                </>
              )}

              {/* Trip Radar Bell */}
              {status === "authenticated" && (
                <>
                  <Tooltip
                    title={
                      alerts.length > 0
                        ? `Trip Radar: ${alerts.length} active notice${alerts.length === 1 ? "" : "s"}`
                        : "Trip Radar: All clear"
                    }
                  >
                    <button
                      type="button"
                      onClick={(e) => setRadarEl(e.currentTarget)}
                      aria-label="Open Trip Radar alerts"
                      className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-high)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface-variant)] transition-colors cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      {alerts.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                          {alerts.length}
                        </span>
                      )}
                    </button>
                  </Tooltip>

                  <MenuMui
                    anchorEl={radarEl}
                    open={Boolean(radarEl)}
                    onClose={() => setRadarEl(null)}
                    disableScrollLock
                    transformOrigin={{ horizontal: "right", vertical: "top" }}
                    anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                    slotProps={{
                      paper: {
                        sx: {
                          mt: 1.5,
                          p: 1.5,
                          borderRadius: "24px",
                          width: 320,
                          maxWidth: "calc(100vw - 24px)",
                          backgroundColor:
                            "color-mix(in srgb, var(--m3-surface-low) 92%, transparent)",
                          backdropFilter: "blur(20px) saturate(150%)",
                          border: "1px solid var(--m3-outline-variant)",
                          boxShadow: "0 22px 50px -12px rgba(0, 0, 0, 0.35)",
                          backgroundImage: "none",
                        },
                      },
                      list: { sx: { p: 0 } },
                    }}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                          Trip Radar Alerts
                        </span>
                        <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          {alerts.length} active
                        </span>
                      </div>

                      {alerts.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-[var(--m3-surface-container)] text-center space-y-1">
                          <p className="text-xs font-semibold text-[var(--m3-on-surface)]">
                            All upcoming trips look smooth!
                          </p>
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                            Rain advisories, permit alerts, and friend votes appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-0.5">
                          {alerts.map((alert) => {
                            const Icon =
                              alert.kind === "RAIN"
                                ? CloudRain
                                : alert.kind === "VOTES"
                                  ? Vote
                                  : AlertTriangle;
                            return (
                              <Link
                                key={alert.id}
                                href={alert.href}
                                onClick={() => setRadarEl(null)}
                                className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[var(--m3-surface-lowest)] hover:bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] transition-colors"
                              >
                                <span
                                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                    alert.severity === "warning"
                                      ? "bg-[var(--m3-tertiary-container)] text-[var(--m3-on-tertiary-container)]"
                                      : "bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]"
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-[var(--m3-on-surface)] leading-snug">
                                    {alert.title}
                                  </p>
                                  <p className="text-[11px] text-[var(--m3-on-surface-variant)] line-clamp-2 mt-0.5">
                                    {alert.detail}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </MenuMui>
                </>
              )}

              {/* Unified Appearance Capsule ([Swatch | Sun/Moon]) */}
              <div className="inline-flex items-center h-9 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-0.5">
                <Tooltip title={`Theme Studio: ${activePreset.name}`}>
                  <button
                    type="button"
                    onClick={(e) => setThemeMenuEl(e.currentTarget)}
                    aria-label="Open Theme Studio"
                    className="inline-flex items-center gap-1.5 h-7.5 pl-2 pr-2 rounded-full hover:bg-[var(--m3-surface-high)] text-xs font-semibold text-[var(--m3-on-surface)] transition-colors cursor-pointer"
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/60 shadow-xs shrink-0"
                      style={{
                        background: customAccent
                          ? customAccent
                          : `linear-gradient(135deg, ${
                              (mode === "dark"
                                ? activePreset.previewDark
                                : activePreset.previewLight)[0]
                            } 50%, ${
                              (mode === "dark"
                                ? activePreset.previewDark
                                : activePreset.previewLight)[1]
                            } 50%)`,
                      }}
                    />
                    <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)] hidden sm:block" />
                  </button>
                </Tooltip>

                <span className="h-4 w-px bg-[var(--m3-outline-variant)]" aria-hidden="true" />

                <Tooltip title={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
                  <button
                    type="button"
                    onClick={toggleMode}
                    aria-label="Toggle light or dark mode"
                    className="inline-flex items-center justify-center w-7.5 h-7.5 rounded-full hover:bg-[var(--m3-surface-high)] text-[var(--m3-on-surface-variant)] transition-colors cursor-pointer"
                  >
                    {mode === "light" ? (
                      <Moon className="w-3.5 h-3.5" />
                    ) : (
                      <Sun className="w-3.5 h-3.5" />
                    )}
                  </button>
                </Tooltip>
              </div>

              <MenuMui
                anchorEl={themeMenuEl}
                open={Boolean(themeMenuEl)}
                onClose={() => setThemeMenuEl(null)}
                disableScrollLock
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                slotProps={{
                  paper: {
                    sx: {
                      mt: 1.5,
                      p: 1.75,
                      borderRadius: "24px",
                      width: 332,
                      maxWidth: "calc(100vw - 24px)",
                      backgroundColor:
                        "color-mix(in srgb, var(--m3-surface-low) 94%, transparent)",
                      backdropFilter: "blur(20px) saturate(150%)",
                      border: "1px solid var(--m3-outline-variant)",
                      boxShadow: "0 22px 50px -12px rgba(0, 0, 0, 0.35)",
                      backgroundImage: "none",
                    },
                  },
                  list: { sx: { p: 0 } },
                }}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                        Theme Studio
                      </p>
                      <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                        {activePreset.name} · {mode === "dark" ? "Dark" : "Light"}
                      </p>
                    </div>
                    <div className="inline-flex p-0.5 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                      <button
                        type="button"
                        onClick={() => setMode("light")}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          mode === "light"
                            ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                            : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                        }`}
                      >
                        <Sun className="w-3 h-3" /> Light
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode("dark")}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          mode === "dark"
                            ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                            : "text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                        }`}
                      >
                        <Moon className="w-3 h-3" /> Dark
                      </button>
                    </div>
                  </div>

                  {/* Auto-Match Destination Mood Toggle */}
                  <button
                    type="button"
                    onClick={() => setAutoMatchMood(!autoMatchMood)}
                    className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      autoMatchMood
                        ? "bg-[var(--m3-primary-container)]/40 border-[var(--m3-primary)]"
                        : "bg-[var(--m3-surface-container)] border-[var(--m3-outline-variant)]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Wand2 className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--m3-on-surface)] leading-tight">
                          Auto-Match Destination Mood
                        </p>
                        <p className="text-[10px] text-[var(--m3-on-surface-variant)] truncate">
                          {activeMoodDestination
                            ? `Matched to ${activeMoodDestination.split(",")[0]}`
                            : "Shifts palette per trip destination"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        autoMatchMood
                          ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                          : "bg-[var(--m3-surface-high)] text-[var(--m3-on-surface-variant)]"
                      }`}
                    >
                      {autoMatchMood ? "ON" : "OFF"}
                    </span>
                  </button>

                  {/* 6 Color Themes Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {M3_THEME_PRESETS.map((preset) => {
                      const active = preset.id === effectivePalette && !customAccent;
                      const dots = mode === "dark" ? preset.previewDark : preset.previewLight;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (customAccent) setCustomAccent(null);
                            setPalette(preset.id);
                          }}
                          className={`text-left p-2.5 rounded-2xl border transition-all cursor-pointer relative ${
                            active
                              ? "bg-[var(--m3-primary-container)]/45 border-[var(--m3-primary)] ring-1 ring-[var(--m3-primary)]"
                              : "bg-[var(--m3-surface-lowest)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <div className="flex items-center -space-x-1">
                              {dots.map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3.5 h-3.5 rounded-full border border-white/75 shadow-xs"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            {active && (
                              <span className="w-4 h-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold leading-tight text-[var(--m3-on-surface)] truncate">
                            {preset.name}
                          </p>
                          <p className="text-[10px] text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                            {preset.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Hex Accent Picker */}
                  <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[var(--m3-on-surface)]">
                        Custom Accent Color
                      </span>
                      {customAccent && (
                        <button
                          type="button"
                          onClick={() => setCustomAccent(null)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--m3-primary)] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-2.5 h-2.5" /> Reset ({customAccent})
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[11px] font-semibold cursor-pointer hover:border-[var(--m3-primary)]">
                        <input
                          type="color"
                          value={
                            customAccent ??
                            (mode === "dark"
                              ? activePreset.previewDark[0]
                              : activePreset.previewLight[0])
                          }
                          onChange={(e) => setCustomAccent(e.target.value)}
                          aria-label="Pick custom accent color"
                          className="w-4 h-4 rounded-full border-0 bg-transparent p-0 cursor-pointer"
                        />
                        <span>Pick</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        {QUICK_CUSTOM_HEX.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setCustomAccent(hex)}
                            aria-label={`Use accent ${hex}`}
                            className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                              customAccent === hex
                                ? "scale-115 ring-2 ring-[var(--m3-on-surface)]"
                                : "border-white/70 hover:scale-110"
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </MenuMui>

              <div className="hidden md:flex items-center gap-2">
                {status === "authenticated" && session?.user ? (
                  <>
                    <Button
                      component={Link}
                      href="/trips/new"
                      variant="contained"
                      color="primary"
                      size="small"
                      startIcon={<Plus className="w-4 h-4" />}
                      sx={{
                        borderRadius: 9999,
                        px: 2.2,
                        py: 0.75,
                        fontWeight: 700,
                        boxShadow:
                          "0 6px 18px -6px color-mix(in srgb, var(--m3-primary) 45%, transparent)",
                      }}
                    >
                      New Trip
                    </Button>
                    <IconButton
                      onClick={(e) => setAnchorEl(e.currentTarget)}
                      aria-label="Open account menu"
                      size="small"
                      sx={{ p: 0.3 }}
                    >
                      <Avatar
                        src={session.user.image ?? undefined}
                        alt={session.user.name ?? "User"}
                        sx={{
                          width: 34,
                          height: 34,
                          bgcolor: "var(--m3-primary-container)",
                          color: "var(--m3-on-primary-container)",
                          fontSize: "0.875rem",
                          fontWeight: 700,
                          border: "2px solid var(--m3-primary)",
                        }}
                      >
                        {(session.user.name ?? session.user.email ?? "V")[0]?.toUpperCase()}
                      </Avatar>
                    </IconButton>
                <MenuMui
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={() => setAnchorEl(null)}
                  disableScrollLock
                  transformOrigin={{ horizontal: "right", vertical: "top" }}
                  anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1.5,
                        p: 1.25,
                        borderRadius: "24px",
                        width: 288,
                        backgroundColor:
                          "color-mix(in srgb, var(--m3-surface-low) 90%, transparent)",
                        backdropFilter: "blur(24px) saturate(160%)",
                        border: "1px solid var(--m3-outline-variant)",
                        boxShadow: "0 22px 50px -12px rgba(0, 0, 0, 0.45)",
                        backgroundImage: "none",
                      },
                    },
                    list: {
                      sx: { p: 0 },
                    },
                  }}
                >
                  {/* Mini Frosted Passport Header Card */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center gap-3 mb-2 shadow-sm">
                    <Avatar
                      src={session.user.image ?? undefined}
                      alt={session.user.name ?? "User"}
                      sx={{
                        width: 42,
                        height: 42,
                        bgcolor: "var(--m3-primary-container)",
                        color: "var(--m3-on-primary-container)",
                        fontWeight: 800,
                        border: "2px solid color-mix(in srgb, var(--m3-on-primary) 70%, transparent)",
                      }}
                    >
                      {(session.user.name ?? session.user.email ?? "V")[0]?.toUpperCase()}
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-sm font-bold truncate">
                          {session.user.name ?? "Traveler"}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/20 text-white shrink-0">
                          Pass
                        </span>
                      </div>
                      <p className="text-[11px] opacity-85 truncate">
                        {session.user.email}
                      </p>
                    </div>
                  </div>

                  {/* Quick Navigation Links */}
                  <div className="space-y-1">
                    <Link
                      href="/dashboard"
                      onClick={() => setAnchorEl(null)}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                          <LayoutDashboard className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--m3-on-surface)]">
                            My Trips
                          </p>
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                            Saved itineraries &amp; splits
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <Link
                      href="/profile"
                      onClick={() => setAnchorEl(null)}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-secondary)] flex items-center justify-center shrink-0">
                          <UserIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--m3-on-surface)]">
                            Profile &amp; Preferences
                          </p>
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                            Passport, currency &amp; food
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setAnchorEl(null);
                        window.dispatchEvent(new CustomEvent("voyager:open-command-palette"));
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[var(--m3-tertiary-container)] text-[var(--m3-tertiary)] flex items-center justify-center shrink-0">
                          <Search className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--m3-on-surface)]">
                            Quick Jump
                          </p>
                          <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                            Search trips &amp; actions
                          </p>
                        </div>
                      </div>
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[10px] font-mono text-[var(--m3-on-surface-variant)]">
                        Ctrl+K
                      </kbd>
                    </button>
                  </div>

                  <div className="pt-2 mt-2 border-t border-[var(--m3-outline-variant)]">
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorEl(null);
                        signOut({ callbackUrl: "/" });
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[var(--m3-error)] hover:bg-[var(--m3-error)]/10 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                </MenuMui>
              </>
            ) : (
              <>
                <Button component={Link} href="/login" variant="text" size="small">
                  Sign In
                </Button>
                <Button component={Link} href="/trips/new" variant="contained" size="small">
                  Get Started
                </Button>
              </>
            )}
          </div>

          <IconButton
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open mobile menu"
            sx={{ display: { md: "none" } }}
          >
            <Menu className="w-5 h-5" />
          </IconButton>
        </div>
      </Toolbar>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: "calc(100vw - 36px)",
              maxWidth: 320,
              m: "10px",
              height: "calc(100% - 20px)",
              borderRadius: "28px",
              backgroundColor: "color-mix(in srgb, var(--m3-surface-low) 86%, transparent)",
              backdropFilter: "blur(24px) saturate(160%)",
              border: "1px solid var(--m3-outline-variant)",
              color: "var(--m3-on-surface)",
              backgroundImage: "none",
              boxShadow: "0 24px 60px -12px rgba(0, 0, 0, 0.45)",
              overflow: "hidden",
            },
          },
        }}
      >
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 overflow-y-auto">
          <div className="space-y-4">
            {/* Drawer Header */}
            <div className="flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--m3-primary)] to-[var(--m3-secondary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-sm">
                  <Compass className="w-4.5 h-4.5" />
                </span>
                <span className="font-bold text-base tracking-tight">
                  Voyager <span className="text-[var(--m3-primary)]">AI</span>
                </span>
              </Link>
              <IconButton
                size="small"
                onClick={() => setMobileOpen(false)}
                aria-label="Close mobile menu"
                sx={{
                  backgroundColor: "var(--m3-surface-container)",
                  border: "1px solid var(--m3-outline-variant)",
                }}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            {/* User Profile / Welcome Card */}
            {status === "authenticated" && session?.user ? (
              <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center gap-3">
                <Avatar
                  src={session.user.image ?? undefined}
                  alt={session.user.name ?? "User"}
                  sx={{
                    width: 42,
                    height: 42,
                    bgcolor: "var(--m3-primary-container)",
                    color: "var(--m3-on-primary-container)",
                    fontWeight: 700,
                    border: "2px solid var(--m3-primary)",
                  }}
                >
                  {(session.user.name ?? session.user.email ?? "V")[0]?.toUpperCase()}
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">
                    {session.user.name || "Voyager Explorer"}
                  </p>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {session.user.email}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] space-y-2">
                <p className="text-xs font-bold text-[var(--m3-primary)] uppercase tracking-wider">
                  India AI Travel Companion
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Sign in to sync itineraries, split group expenses & save offline passes.
                </p>
              </div>
            )}

            {/* Primary CTA */}
            <Button
              component={Link}
              href="/trips/new"
              onClick={() => setMobileOpen(false)}
              fullWidth
              variant="contained"
              startIcon={<Plus className="w-4 h-4" />}
              endIcon={<ArrowRight className="w-4 h-4" />}
              sx={{
                borderRadius: 9999,
                py: 1.15,
                fontWeight: 700,
                boxShadow:
                  "0 10px 24px -8px color-mix(in srgb, var(--m3-primary) 50%, transparent)",
              }}
            >
              Plan New Trip
            </Button>

            {/* Navigation Cards */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
                Navigation
              </p>
              {[
                {
                  label: "Explore India",
                  sub: "Curated cities & story blueprints",
                  href: "/explore",
                  icon: MapPin,
                },
                {
                  label: "How It Works",
                  sub: "Verified places, routes & weather",
                  href: "/#how-it-works",
                  icon: Sparkles,
                },
                {
                  label: "My Trips",
                  sub: "Saved itineraries & expenses",
                  href: "/dashboard",
                  icon: LayoutDashboard,
                },
                ...(status === "authenticated"
                  ? [
                      {
                        label: "Profile & Preferences",
                        sub: "Default currency, pace & diet",
                        href: "/profile",
                        icon: UserIcon,
                      },
                    ]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      active
                        ? "bg-[var(--m3-primary-container)]/40 border-[var(--m3-primary)]"
                        : "bg-[var(--m3-surface-container)]/75 border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                            : "bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] text-[var(--m3-primary)]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight truncate">{item.label}</p>
                        <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Bottom Dock: Color Themes + Mode + Auth */}
          <div className="pt-4 mt-4 border-t border-[var(--m3-outline-variant)] space-y-2.5">
            <div className="p-3 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[var(--m3-on-surface)]">
                  <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                  Color Theme
                </span>
                <span className="text-[var(--m3-primary)] font-bold">{activePreset.name}</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {M3_THEME_PRESETS.map((preset) => {
                  const active = preset.id === effectivePalette && !customAccent;
                  const dots = mode === "dark" ? preset.previewDark : preset.previewLight;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (customAccent) setCustomAccent(null);
                        setPalette(preset.id);
                      }}
                      title={preset.name}
                      aria-label={`Select ${preset.name} color theme`}
                      className={`h-8 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                        active
                          ? "border-[var(--m3-primary)] ring-2 ring-[var(--m3-primary)]/40 scale-105"
                          : "border-[var(--m3-outline-variant)] opacity-85 hover:opacity-100"
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${dots[0]} 55%, ${dots[1]} 55%)`,
                      }}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMode}
              className="w-full p-3 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center justify-between text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {mode === "light" ? (
                  <Moon className="w-4 h-4 text-[var(--m3-primary)]" />
                ) : (
                  <Sun className="w-4 h-4 text-[var(--m3-primary)]" />
                )}
                <span>{mode === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-[10px] font-bold uppercase">
                {mode}
              </span>
            </button>

            {status === "authenticated" ? (
              <Button
                fullWidth
                variant="outlined"
                color="error"
                startIcon={<LogOut className="w-4 h-4" />}
                onClick={() => {
                  setMobileOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                sx={{ borderRadius: 9999 }}
              >
                Sign Out
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  component={Link}
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  variant="outlined"
                  sx={{ borderRadius: 9999 }}
                >
                  Sign In
                </Button>
                <Button
                  component={Link}
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  variant="contained"
                  sx={{ borderRadius: 9999 }}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        </div>
      </Drawer>
        </div>
      </header>
    </>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={<div className="no-print h-[76px] sm:h-[86px]" aria-hidden="true" />}>
      <NavbarInner />
    </Suspense>
  );
}
