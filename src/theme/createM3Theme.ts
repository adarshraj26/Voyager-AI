import { createTheme, type Theme } from "@mui/material/styles";
import {
  getM3Colors,
  m3Shapes,
  type M3ColorMode,
  type M3ColorRoles,
  type M3PaletteId,
} from "./m3-tokens";

declare module "@mui/material/styles" {
  interface Palette {
    m3: M3ColorRoles;
  }
  interface PaletteOptions {
    m3?: M3ColorRoles;
  }
}

export function createM3Theme(
  mode: M3ColorMode,
  palette: M3PaletteId = "teal",
  customAccent?: string | null
): Theme {
  const c = getM3Colors(mode, palette, customAccent);

  return createTheme({
    palette: {
      mode,
      m3: c,
      primary: {
        main: c.primary,
        contrastText: c.onPrimary,
        light: c.primaryContainer,
        dark: c.onPrimaryContainer,
      },
      secondary: {
        main: c.secondary,
        contrastText: c.onSecondary,
        light: c.secondaryContainer,
        dark: c.onSecondaryContainer,
      },
      error: {
        main: c.error,
        contrastText: c.onError,
      },
      background: {
        default: c.background,
        paper: c.surfaceContainerLowest,
      },
      text: {
        primary: c.onSurface,
        secondary: c.onSurfaceVariant,
      },
      divider: c.outlineVariant,
    },
    shape: {
      borderRadius: m3Shapes.medium,
    },
    typography: {
      fontFamily: "var(--font-sans), 'Inter', system-ui, -apple-system, sans-serif",
      h1: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 700,
        letterSpacing: "-0.025em",
        lineHeight: 1.12,
      },
      h2: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 700,
        letterSpacing: "-0.02em",
        lineHeight: 1.2,
      },
      h3: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 600,
        letterSpacing: "-0.015em",
        lineHeight: 1.25,
      },
      h4: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 600,
        lineHeight: 1.3,
      },
      h5: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 600,
      },
      h6: {
        fontFamily: "var(--font-display), var(--font-sans), sans-serif",
        fontWeight: 600,
      },
      button: {
        textTransform: "none",
        fontWeight: 600,
        letterSpacing: "0.01em",
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: c.background,
            color: c.onSurface,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: m3Shapes.full,
            paddingLeft: 20,
            paddingRight: 20,
            paddingTop: 10,
            paddingBottom: 10,
            transition: "all 180ms cubic-bezier(0.2, 0, 0, 1)",
            "&.MuiButton-containedPrimary": {
              backgroundColor: c.primary,
              color: c.onPrimary,
              "&:hover": {
                backgroundColor: c.primary,
                filter: "brightness(1.06)",
                boxShadow: `0 2px 8px ${c.primary}40`,
              },
            },
          },
          outlined: {
            borderColor: c.outline,
            color: c.primary,
          },
        },
      },
      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: m3Shapes.large,
            backgroundColor: c.surfaceContainerLow,
            border: `1px solid ${c.outlineVariant}`,
            backgroundImage: "none",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
          rounded: {
            borderRadius: m3Shapes.large,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: m3Shapes.extraLarge,
            backgroundColor: c.surfaceContainerHigh,
            border: `1px solid ${c.outlineVariant}`,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: m3Shapes.medium,
            backgroundColor: c.surfaceContainerLowest,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: c.outlineVariant,
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: c.outline,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: m3Shapes.small,
            fontWeight: 500,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: "3px 3px 0 0",
            backgroundColor: c.primary,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            minHeight: 48,
          },
        },
      },
      MuiMenu: {
        defaultProps: {
          disableScrollLock: true,
        },
      },
      MuiSelect: {
        defaultProps: {
          MenuProps: {
            disableScrollLock: true,
          },
        },
      },
    },
  });
}
