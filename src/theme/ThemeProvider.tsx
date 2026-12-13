"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { createM3Theme } from "./createM3Theme";
import { getM3Colors, type M3ColorMode } from "./m3-tokens";

interface M3ThemeContextValue {
  mode: M3ColorMode;
  toggleMode: () => void;
  setMode: (mode: M3ColorMode) => void;
}

const M3ThemeContext = createContext<M3ThemeContextValue>({
  mode: "light",
  toggleMode: () => {},
  setMode: () => {},
});

export function useM3Theme(): M3ThemeContextValue {
  return useContext(M3ThemeContext);
}

const STORAGE_KEY = "voyager-ai-color-mode";

function applyM3DomTokens(mode: M3ColorMode) {
  const root = document.documentElement;
  const colors = getM3Colors(mode);
  root.dataset.theme = mode;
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
  const hydratedRef = useRef(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      let resolved: M3ColorMode = "light";
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY) as M3ColorMode | null;
        if (saved === "light" || saved === "dark") {
          resolved = saved;
        } else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
          resolved = "dark";
        }
      } catch {
        // Ignore storage access errors
      }
      hydratedRef.current = true;
      setModeState(resolved);
      applyM3DomTokens(resolved);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    applyM3DomTokens(mode);
  }, [mode]);

  const setMode = (next: M3ColorMode) => {
    hydratedRef.current = true;
    setModeState(next);
    applyM3DomTokens(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  };

  const toggleMode = () => {
    const next: M3ColorMode = mode === "light" ? "dark" : "light";
    setMode(next);
  };

  const theme = useMemo(() => createM3Theme(mode), [mode]);

  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <M3ThemeContext.Provider value={{ mode, toggleMode, setMode }}>
        <MuiThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </MuiThemeProvider>
      </M3ThemeContext.Provider>
    </AppRouterCacheProvider>
  );
}
