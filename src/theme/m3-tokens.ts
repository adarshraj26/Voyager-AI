export type M3ColorMode = "light" | "dark";

export interface M3ColorRoles {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  scrim: string;
}

export const m3LightColors: M3ColorRoles = {
  primary: "#006A60", // Deep teal / emerald
  onPrimary: "#FFFFFF",
  primaryContainer: "#8BF5E4",
  onPrimaryContainer: "#00201C",
  secondary: "#3B6280", // Soft travel blue
  onSecondary: "#FFFFFF",
  secondaryContainer: "#CBE5FF",
  onSecondaryContainer: "#001E31",
  tertiary: "#7A5528", // Warm sandstone accent
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#FFDCBA",
  onTertiaryContainer: "#2B1700",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  background: "#FBF9F5", // Warm off-white
  onBackground: "#191C1B",
  surface: "#FBF9F5",
  surfaceDim: "#DBD9D4",
  surfaceBright: "#FBF9F5",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F5F3EE",
  surfaceContainer: "#EFEDE8",
  surfaceContainerHigh: "#E9E7E2",
  surfaceContainerHighest: "#E3E2DD",
  onSurface: "#191C1B", // Dark charcoal
  onSurfaceVariant: "#3F4946",
  outline: "#6F7976",
  outlineVariant: "#BEC9C5",
  inverseSurface: "#2E3130",
  inverseOnSurface: "#F0F1EE",
  inversePrimary: "#6ED8C8",
  scrim: "#000000",
};

export const m3DarkColors: M3ColorRoles = {
  primary: "#6ED8C8", // Soft emerald
  onPrimary: "#003731",
  primaryContainer: "#005048",
  onPrimaryContainer: "#8BF5E4",
  secondary: "#A4C9EB",
  onSecondary: "#04334F",
  secondaryContainer: "#234A67",
  onSecondaryContainer: "#CBE5FF",
  tertiary: "#EEBC86",
  onTertiary: "#462A02",
  tertiaryContainer: "#603E14",
  onTertiaryContainer: "#FFDCBA",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  background: "#111413", // Deep charcoal
  onBackground: "#E1E3E0",
  surface: "#111413",
  surfaceDim: "#111413",
  surfaceBright: "#373A39",
  surfaceContainerLowest: "#0C0F0E",
  surfaceContainerLow: "#191C1B", // Dark slate
  surfaceContainer: "#1D2120",
  surfaceContainerHigh: "#272B2A",
  surfaceContainerHighest: "#323635",
  onSurface: "#E1E3E0", // Off-white
  onSurfaceVariant: "#BFC9C5",
  outline: "#899390",
  outlineVariant: "#3F4946",
  inverseSurface: "#E1E3E0",
  inverseOnSurface: "#2E3130",
  inversePrimary: "#006A60",
  scrim: "#000000",
};

export const m3Shapes = {
  extraSmall: 4,
  small: 8,
  medium: 16,
  large: 24,
  extraLarge: 28,
  full: 9999,
};

export function getM3Colors(mode: M3ColorMode): M3ColorRoles {
  return mode === "dark" ? m3DarkColors : m3LightColors;
}
