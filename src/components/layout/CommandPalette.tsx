"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Bot,
  Compass,
  Copy,
  CornerDownLeft,
  Home,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Moon,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trophy,
  User as UserIcon,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import { useM3Theme } from "@/theme/ThemeProvider";
import { M3_THEME_PRESETS } from "@/theme/m3-tokens";

interface PaletteTripSummary {
  id: string;
  title: string;
  destination: string;
  totalDays: number;
  selectedBudgetTier: string;
}

interface PaletteItem {
  id: string;
  group: "Trip Actions" | "Your Trips" | "Navigate" | "Preferences";
  label: string;
  sublabel?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

function CommandPaletteInner() {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const { mode, palette, setPalette, toggleMode } = useM3Theme();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [trips, setTrips] = useState<PaletteTripSummary[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isOnTripPage = /^\/(trips\/[^/]+|share\/[^/]+)$/.test(pathname) && pathname !== "/trips/new";

  const closePalette = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIdx(0);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (!next) {
            setQuery("");
            setActiveIdx(0);
          }
          return next;
        });
      }
    };

    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("voyager:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("voyager:open-command-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    if (status !== "authenticated") {
      return () => window.clearTimeout(focusTimer);
    }

    let cancelled = false;
    fetch("/api/trips?limit=8")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.trips && Array.isArray(data.trips)) {
          setTrips(data.trips);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      window.clearTimeout(focusTimer);
    };
  }, [open, status]);

  const dispatchTripAction = useCallback(
    (action: string) => {
      window.dispatchEvent(new CustomEvent("voyager:trip-action", { detail: { action } }));
      closePalette();
    },
    [closePalette]
  );

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    if (isOnTripPage) {
      list.push(
        {
          id: "trip-assistant",
          group: "Trip Actions",
          label: "Open AI Travel Assistant",
          sublabel: "Ask AI to modify itinerary, find nearby food, or cut costs",
          keywords: "ai chat assistant modify edit itinerary",
          icon: Bot,
          onSelect: () => dispatchTripAction("assistant"),
        },
        {
          id: "trip-tab-itinerary",
          group: "Trip Actions",
          label: "Go to Day-by-Day Itinerary",
          sublabel: "Timeline, drag reorder, optimize route & delay reschedule",
          keywords: "itinerary schedule day timeline route delay",
          icon: Compass,
          onSelect: () => dispatchTripAction("tab:1"),
        },
        {
          id: "trip-tab-map",
          group: "Trip Actions",
          label: "Go to Interactive Map View",
          sublabel: "Route polylines and numbered daily pins",
          keywords: "map view pins routes google maps",
          icon: MapIcon,
          onSelect: () => dispatchTripAction("tab:2"),
        },
        {
          id: "trip-tab-budget",
          group: "Trip Actions",
          label: "Go to Budget & Group Splitwise",
          sublabel: "Scan receipts, track expenses & settle group splits",
          keywords: "budget expense splitwise scan receipt currency",
          icon: Wallet,
          onSelect: () => dispatchTripAction("tab:3"),
        },
        {
          id: "trip-flyover",
          group: "Trip Actions",
          label: "Play Animated Trip Flyover",
          sublabel: "Cinematic route replay across stops",
          keywords: "flyover replay preview animation",
          icon: Play,
          onSelect: () => dispatchTripAction("flyover"),
        },
        {
          id: "trip-wrapped",
          group: "Trip Actions",
          label: "Open Voyager Wrapped Poster",
          sublabel: "Download vertical PNG story recap card",
          keywords: "wrapped poster story card png",
          icon: Trophy,
          onSelect: () => dispatchTripAction("wrapped"),
        },
        {
          id: "trip-whatsapp",
          group: "Trip Actions",
          label: "Copy WhatsApp Itinerary Summary",
          sublabel: "Formatted emoji schedule ready for group chat",
          keywords: "whatsapp copy share summary",
          icon: Copy,
          onSelect: () => dispatchTripAction("whatsapp"),
        },
        {
          id: "trip-pocket",
          group: "Trip Actions",
          label: "Open Offline Pocket Pack",
          sublabel: "Cached timings, emergency contacts & vouchers",
          keywords: "offline pocket pack emergency",
          icon: WifiOff,
          onSelect: () => dispatchTripAction("pocket"),
        }
      );
    }

    for (const t of trips) {
      list.push({
        id: `trip-${t.id}`,
        group: "Your Trips",
        label: t.title,
        sublabel: `${t.destination} · ${t.totalDays} days · ${t.selectedBudgetTier}`,
        keywords: `${t.title} ${t.destination} trip saved`,
        icon: MapPin,
        onSelect: () => {
          router.push(`/trips/${t.id}`);
          closePalette();
        },
      });
    }

    list.push(
      {
        id: "nav-new",
        group: "Navigate",
        label: "Plan New AI Trip",
        sublabel: "Launch the 6-step smart trip creation wizard",
        keywords: "new trip create wizard plan",
        icon: Plus,
        onSelect: () => {
          router.push("/trips/new");
          closePalette();
        },
      },
      {
        id: "nav-explore",
        group: "Navigate",
        label: "Explore Indian Destinations",
        sublabel: "Browse curated hubs, budgets & ideal seasons",
        keywords: "explore destinations india goa jaipur manali",
        icon: Compass,
        onSelect: () => {
          router.push("/explore");
          closePalette();
        },
      },
      {
        id: "nav-dashboard",
        group: "Navigate",
        label: "My Saved Trips Dashboard",
        sublabel: "View, filter, duplicate or open saved trips",
        keywords: "dashboard my trips saved",
        icon: LayoutDashboard,
        onSelect: () => {
          router.push("/dashboard");
          closePalette();
        },
      },
      {
        id: "nav-profile",
        group: "Navigate",
        label: "Traveler Passport & Settings",
        sublabel: "Currency, language & default preferences",
        keywords: "profile passport settings preferences",
        icon: UserIcon,
        onSelect: () => {
          router.push("/profile");
          closePalette();
        },
      },
      {
        id: "nav-home",
        group: "Navigate",
        label: "Go to Home Page",
        keywords: "home landing top",
        icon: Home,
        onSelect: () => {
          router.push("/");
          closePalette();
        },
      },
      {
        id: "pref-theme",
        group: "Preferences",
        label: mode === "light" ? "Switch to Dark Theme" : "Switch to Light Theme",
        sublabel: `Currently using ${mode} mode`,
        keywords: "theme dark light mode appearance toggle",
        icon: mode === "light" ? Moon : Sun,
        onSelect: () => {
          toggleMode();
          closePalette();
        },
      },
      ...M3_THEME_PRESETS.map((preset) => ({
        id: `pref-palette-${preset.id}`,
        group: "Preferences" as const,
        label: `Color Theme: ${preset.name}`,
        sublabel:
          preset.id === palette ? `${preset.tagline} (Active)` : preset.tagline,
        keywords: `color theme palette ${preset.id} ${preset.name.toLowerCase()} ${preset.tagline.toLowerCase()}`,
        icon: Palette,
        onSelect: () => {
          setPalette(preset.id);
          closePalette();
        },
      }))
    );

    return list;
  }, [closePalette, dispatchTripAction, isOnTripPage, mode, palette, router, setPalette, toggleMode, trips]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel?.toLowerCase().includes(q) ?? false) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[safeActiveIdx]) {
      e.preventDefault();
      filtered[safeActiveIdx].onSelect();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePalette();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={closePalette}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          sx: {
            borderRadius: "24px",
            overflow: "hidden",
            border: "1px solid var(--m3-outline-variant)",
            backgroundColor: "var(--m3-surface-low)",
            backgroundImage: "none",
          },
        },
      }}
    >
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)]">
        <Search className="w-4.5 h-4.5 text-[var(--m3-primary)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search trips, jump to Map / Budget, or run an action..."
          aria-label="Command palette search"
          className="flex-1 bg-transparent text-sm font-medium text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)]/70 focus:outline-none"
        />
        <IconButton size="small" onClick={closePalette} aria-label="Close command palette">
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
        {filtered.length === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <Sparkles className="w-6 h-6 text-[var(--m3-primary)] mx-auto" />
            <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
              No matching command
            </p>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              Try searching a trip name, &ldquo;theme&rdquo;, &ldquo;map&rdquo;, or &ldquo;explore&rdquo;.
            </p>
          </div>
        ) : (
          filtered.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === safeActiveIdx;
            const showGroupHeader =
              idx === 0 || filtered[idx - 1]?.group !== item.group;
            return (
              <React.Fragment key={item.id}>
                {showGroupHeader && (
                  <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    {item.group}
                  </div>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={item.onSelect}
                  className={`w-full text-left px-3 py-2.5 rounded-2xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]"
                      : "hover:bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                          : "bg-[var(--m3-surface-container)] text-[var(--m3-primary)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{item.label}</p>
                      {item.sublabel && (
                        <p className="text-[11px] opacity-80 truncate">{item.sublabel}</p>
                      )}
                    </div>
                  </div>
                  {active && <CornerDownLeft className="w-3.5 h-3.5 opacity-75 shrink-0" />}
                </button>
              </React.Fragment>
            );
          })
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] flex items-center justify-between text-[11px] text-[var(--m3-on-surface-variant)]">
        <span>↑↓ Navigate · Enter Open</span>
        <span className="font-mono">Ctrl+K / Esc</span>
      </div>
    </Dialog>
  );
}

export function CommandPalette() {
  return (
    <Suspense fallback={null}>
      <CommandPaletteInner />
    </Suspense>
  );
}
