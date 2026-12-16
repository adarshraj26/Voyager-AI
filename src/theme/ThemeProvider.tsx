"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { createM3Theme } from "./createM3Theme";
import {
  getDestinationMoodPalette,
  getM3Colors,
  isValidHexColor,
  isValidPaletteId,
  type M3ColorMode,
  type M3PaletteId,
} from "./m3-tokens";

interface M3ThemeContextValue {
  mode: M3ColorMode;
  palette: M3PaletteId;
  effectivePalette: M3PaletteId;
  customAccent: string | null;
  autoMatchMood: boolean;
  activeMoodDestination: string | null;
  toggleMode: () => void;
  setMode: (mode: M3ColorMode) => void;
  setPalette: (palette: M3PaletteId) => void;
  setCustomAccent: (hex: string | null) => void;
  setAutoMatchMood: (enabled: boolean) => void;
  setActiveMoodDestination: (destination: string | null) => void;
}

const M3ThemeContext = createContext<M3ThemeContextValue>({
  mode: "light",
  palette: "teal",
  effectivePalette: "teal",
  customAccent: null,
  autoMatchMood: false,
  activeMoodDestination: null,
  toggleMode: () => {},
  setMode: () => {},
  setPalette: () => {},
  setCustomAccent: () => {},
  setAutoMatchMood: () => {},
  setActiveMoodDestination: () => {},
});

export function useM3Theme(): M3ThemeContextValue {
  return useContext(M3ThemeContext);
}

const MODE_STORAGE_KEY = "voyager-ai-color-mode";
const PALETTE_STORAGE_KEY = "voyager-ai-color-palette";
const ACCENT_STORAGE_KEY = "voyager-ai-custom-accent";
const AUTO_MOOD_STORAGE_KEY = "voyager-ai-auto-mood";

function applyM3DomTokens(
  mode: M3ColorMode,
  palette: M3PaletteId,
  customAccent: string | null
) {
  const root = document.documentElement;
  const colors = getM3Colors(mode, palette, customAccent);
  root.dataset.theme = mode;
  root.dataset.palette = palette;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.style.setProperty("--m3-primary", colors.primary);
  root.style.setProperty("--m3-on-primary", colors.onPrimary);
  root.style.setProperty("--m3-primary-container", colors.primaryContainer);
  root.style.setProperty("--m3-on-primary-container", colors.onPrimaryContainer);
  root.style.setProperty("--m3-secondary", colors.secondary);
  root.style.setProperty("--m3-secondary-container", colors.secondaryContainer);
  root.style.setProperty("--m3-tertiary", colors.tertiary);
  root.style.setProperty("--m3-tertiary-container", colors.tertiaryContainer);
  root.style.setProperty("--m3-background", colors.background);
  root.style.setProperty("--m3-surface", colors.surface);
  root.style.setProperty("--m3-surface-lowest", colors.surfaceContainerLowest);
  root.style.setProperty("--m3-surface-low", colors.surfaceContainerLow);
  root.style.setProperty("--m3-surface-container", colors.surfaceContainer);
  root.style.setProperty("--m3-surface-high", colors.surfaceContainerHigh);
  root.style.setProperty("--m3-surface-highest", colors.surfaceContainerHighest);
  root.style.setProperty("--m3-on-surface", colors.onSurface);
  root.style.setProperty("--m3-on-surface-variant", colors.onSurfaceVariant);
  root.style.setProperty("--m3-outline", colors.outline);
  root.style.setProperty("--m3-outline-variant", colors.outlineVariant);
  root.style.setProperty("--m3-error", colors.error);
}

export function M3ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<M3ColorMode>("light");
  const [palette, setPaletteState] = useState<M3PaletteId>("teal");
  const [customAccent, setCustomAccentState] = useState<string | null>(null);
  const [autoMatchMood, setAutoMatchMoodState] = useState<boolean>(true);
  const [activeMoodDestination, setActiveMoodDestination] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  const effectivePalette = useMemo<M3PaletteId>(() => {
    if (autoMatchMood && activeMoodDestination) {
      return getDestinationMoodPalette(activeMoodDestination);
    }
    return palette;
  }, [activeMoodDestination, autoMatchMood, palette]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      let resolvedMode: M3ColorMode = "light";
      let resolvedPalette: M3PaletteId = "teal";
      let resolvedAccent: string | null = null;
      let resolvedAutoMood = true;
      try {
        const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY) as M3ColorMode | null;
        if (savedMode === "light" || savedMode === "dark") {
          resolvedMode = savedMode;
        } else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
          resolvedMode = "dark";
        }
        const savedPalette = window.localStorage.getItem(PALETTE_STORAGE_KEY);
        if (isValidPaletteId(savedPalette)) {
          resolvedPalette = savedPalette;
        }
        const savedAccent = window.localStorage.getItem(ACCENT_STORAGE_KEY);
        if (isValidHexColor(savedAccent)) {
          resolvedAccent = savedAccent;
        }
        const savedMood = window.localStorage.getItem(AUTO_MOOD_STORAGE_KEY);
        if (savedMood === "false") {
          resolvedAutoMood = false;
        }
      } catch {
        // Ignore storage access errors
      }
      hydratedRef.current = true;
      setModeState(resolvedMode);
      setPaletteState(resolvedPalette);
      setCustomAccentState(resolvedAccent);
      setAutoMatchMoodState(resolvedAutoMood);
      applyM3DomTokens(resolvedMode, resolvedPalette, resolvedAccent);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    applyM3DomTokens(mode, effectivePalette, customAccent);
  }, [mode, effectivePalette, customAccent]);

  const setMode = (next: M3ColorMode) => {
    hydratedRef.current = true;
    setModeState(next);
    applyM3DomTokens(next, effectivePalette, customAccent);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  };

  const setPalette = (next: M3PaletteId) => {
    hydratedRef.current = true;
    setPaletteState(next);
    applyM3DomTokens(mode, next, customAccent);
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  };

  const setCustomAccent = (hex: string | null) => {
    hydratedRef.current = true;
    const validHex = isValidHexColor(hex) ? hex.trim().toUpperCase() : null;
    setCustomAccentState(validHex);
    applyM3DomTokens(mode, effectivePalette, validHex);
    try {
      if (validHex) {
        window.localStorage.setItem(ACCENT_STORAGE_KEY, validHex);
      } else {
        window.localStorage.removeItem(ACCENT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage write errors
    }
  };

  const setAutoMatchMood = (enabled: boolean) => {
    hydratedRef.current = true;
    setAutoMatchMoodState(enabled);
    try {
      window.localStorage.setItem(AUTO_MOOD_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage write errors
    }
  };

  const toggleMode = () => {
    const next: M3ColorMode = mode === "light" ? "dark" : "light";
    setMode(next);
  };

  const theme = useMemo(
    () => createM3Theme(mode, effectivePalette, customAccent),
    [mode, effectivePalette, customAccent]
  );

  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <M3ThemeContext.Provider
        value={{
          mode,
          palette,
          effectivePalette,
          customAccent,
          autoMatchMood,
          activeMoodDestination,
          toggleMode,
          setMode,
          setPalette,
          setCustomAccent,
          setAutoMatchMood,
          setActiveMoodDestination,
        }}
      >
        <MuiThemeProvider theme={theme}>
          <CssBaseline />
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </MuiThemeProvider>
      </M3ThemeContext.Provider>
    </AppRouterCacheProvider>
  );
}
