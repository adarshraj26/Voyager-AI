export type M3ColorMode = "light" | "dark";

export type M3PaletteId = "teal" | "saffron" | "royal" | "ocean" | "forest" | "rose";

export interface M3ThemePreset {
  id: M3PaletteId;
  name: string;
  tagline: string;
  previewLight: [string, string, string];
  previewDark: [string, string, string];
  light: M3ColorRoles;
  dark: M3ColorRoles;
}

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

export const M3_THEME_PRESETS: M3ThemePreset[] = [
  {
    id: "teal",
    name: "Coastal Emerald",
    tagline: "Goa lagoon & sandstone",
    previewLight: ["#006A60", "#3B6280", "#7A5528"],
    previewDark: ["#6ED8C8", "#A4C9EB", "#EEBC86"],
    light: {
      primary: "#006A60",
      onPrimary: "#FFFFFF",
      primaryContainer: "#8BF5E4",
      onPrimaryContainer: "#00201C",
      secondary: "#3B6280",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#CBE5FF",
      onSecondaryContainer: "#001E31",
      tertiary: "#7A5528",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#FFDCBA",
      onTertiaryContainer: "#2B1700",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#FBF9F5",
      onBackground: "#191C1B",
      surface: "#FBF9F5",
      surfaceDim: "#DBD9D4",
      surfaceBright: "#FBF9F5",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#F5F3EE",
      surfaceContainer: "#EFEDE8",
      surfaceContainerHigh: "#E9E7E2",
      surfaceContainerHighest: "#E3E2DD",
      onSurface: "#191C1B",
      onSurfaceVariant: "#3F4946",
      outline: "#6F7976",
      outlineVariant: "#BEC9C5",
      inverseSurface: "#2E3130",
      inverseOnSurface: "#F0F1EE",
      inversePrimary: "#6ED8C8",
      scrim: "#000000",
    },
    dark: {
      primary: "#6ED8C8",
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
      background: "#111413",
      onBackground: "#E1E3E0",
      surface: "#111413",
      surfaceDim: "#111413",
      surfaceBright: "#373A39",
      surfaceContainerLowest: "#0C0F0E",
      surfaceContainerLow: "#191C1B",
      surfaceContainer: "#1D2120",
      surfaceContainerHigh: "#272B2A",
      surfaceContainerHighest: "#323635",
      onSurface: "#E1E3E0",
      onSurfaceVariant: "#BFC9C5",
      outline: "#899390",
      outlineVariant: "#3F4946",
      inverseSurface: "#E1E3E0",
      inverseOnSurface: "#2E3130",
      inversePrimary: "#006A60",
      scrim: "#000000",
    },
  },
  {
    id: "saffron",
    name: "Jaipur Terracotta",
    tagline: "Palace sunset & warm amber",
    previewLight: ["#B33F22", "#8E5D00", "#3B5F88"],
    previewDark: ["#FFB49E", "#F5C05D", "#9EC8F8"],
    light: {
      primary: "#B33F22",
      onPrimary: "#FFFFFF",
      primaryContainer: "#FFDAD0",
      onPrimaryContainer: "#3C0800",
      secondary: "#8E5D00",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#FFDEA8",
      onSecondaryContainer: "#2D1B00",
      tertiary: "#3B5F88",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#D2E4FF",
      onTertiaryContainer: "#001D36",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#FFF8F5",
      onBackground: "#231917",
      surface: "#FFF8F5",
      surfaceDim: "#E6D6D1",
      surfaceBright: "#FFF8F5",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#FCEEE9",
      surfaceContainer: "#F6E7E2",
      surfaceContainerHigh: "#F0E0DA",
      surfaceContainerHighest: "#EADAD4",
      onSurface: "#231917",
      onSurfaceVariant: "#53433E",
      outline: "#85736D",
      outlineVariant: "#D8C2BB",
      inverseSurface: "#392E2B",
      inverseOnSurface: "#FFEDE8",
      inversePrimary: "#FFB49E",
      scrim: "#000000",
    },
    dark: {
      primary: "#FFB49E",
      onPrimary: "#601502",
      primaryContainer: "#8C2910",
      onPrimaryContainer: "#FFDAD0",
      secondary: "#F5C05D",
      onSecondary: "#4B2E00",
      secondaryContainer: "#6B4500",
      onSecondaryContainer: "#FFDEA8",
      tertiary: "#9EC8F8",
      onTertiary: "#003258",
      tertiaryContainer: "#1F4770",
      onTertiaryContainer: "#D2E4FF",
      error: "#FFB4AB",
      onError: "#690005",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      background: "#1A110F",
      onBackground: "#F1DFDA",
      surface: "#1A110F",
      surfaceDim: "#1A110F",
      surfaceBright: "#423734",
      surfaceContainerLowest: "#140C0A",
      surfaceContainerLow: "#231917",
      surfaceContainer: "#271D1B",
      surfaceContainerHigh: "#322825",
      surfaceContainerHighest: "#3D322F",
      onSurface: "#F1DFDA",
      onSurfaceVariant: "#D8C2BB",
      outline: "#A08C86",
      outlineVariant: "#53433E",
      inverseSurface: "#F1DFDA",
      inverseOnSurface: "#392E2B",
      inversePrimary: "#B33F22",
      scrim: "#000000",
    },
  },
  {
    id: "royal",
    name: "Udaipur Royal",
    tagline: "Deep indigo & heritage plum",
    previewLight: ["#4946C4", "#8A4672", "#006970"],
    previewDark: ["#C1C1FF", "#FBAEE0", "#76D6DE"],
    light: {
      primary: "#4946C4",
      onPrimary: "#FFFFFF",
      primaryContainer: "#E1E0FF",
      onPrimaryContainer: "#0A006B",
      secondary: "#8A4672",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#FFD8EE",
      onSecondaryContainer: "#39042A",
      tertiary: "#006970",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#97F0F9",
      onTertiaryContainer: "#002022",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#FBF8FF",
      onBackground: "#1B1B23",
      surface: "#FBF8FF",
      surfaceDim: "#DBD8E3",
      surfaceBright: "#FBF8FF",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#F4F1FA",
      surfaceContainer: "#EEECF5",
      surfaceContainerHigh: "#E8E6EF",
      surfaceContainerHighest: "#E2E0EA",
      onSurface: "#1B1B23",
      onSurfaceVariant: "#464653",
      outline: "#777684",
      outlineVariant: "#C7C5D4",
      inverseSurface: "#303039",
      inverseOnSurface: "#F2EFF9",
      inversePrimary: "#C1C1FF",
      scrim: "#000000",
    },
    dark: {
      primary: "#C1C1FF",
      onPrimary: "#180A94",
      primaryContainer: "#302BA8",
      onPrimaryContainer: "#E1E0FF",
      secondary: "#FBAEE0",
      onSecondary: "#541641",
      secondaryContainer: "#6F2E59",
      onSecondaryContainer: "#FFD8EE",
      tertiary: "#76D6DE",
      onTertiary: "#00363B",
      tertiaryContainer: "#004F55",
      onTertiaryContainer: "#97F0F9",
      error: "#FFB4AB",
      onError: "#690005",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      background: "#12121A",
      onBackground: "#E4E1EB",
      surface: "#12121A",
      surfaceDim: "#12121A",
      surfaceBright: "#383841",
      surfaceContainerLowest: "#0D0D14",
      surfaceContainerLow: "#1B1B23",
      surfaceContainer: "#1F1F28",
      surfaceContainerHigh: "#292933",
      surfaceContainerHighest: "#34343E",
      onSurface: "#E4E1EB",
      onSurfaceVariant: "#C7C5D4",
      outline: "#918F9E",
      outlineVariant: "#464653",
      inverseSurface: "#E4E1EB",
      inverseOnSurface: "#303039",
      inversePrimary: "#4946C4",
      scrim: "#000000",
    },
  },
  {
    id: "ocean",
    name: "Andaman Azure",
    tagline: "Crisp sky blue & coral mist",
    previewLight: ["#0061A4", "#006A6A", "#8B4E34"],
    previewDark: ["#9ECAFF", "#76D8D8", "#FFB597"],
    light: {
      primary: "#0061A4",
      onPrimary: "#FFFFFF",
      primaryContainer: "#D1E4FF",
      onPrimaryContainer: "#001D36",
      secondary: "#006A6A",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#9DF1F1",
      onSecondaryContainer: "#002020",
      tertiary: "#8B4E34",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#FFDBCD",
      onTertiaryContainer: "#351000",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#F8FAFF",
      onBackground: "#171C22",
      surface: "#F8FAFF",
      surfaceDim: "#D6DBE4",
      surfaceBright: "#F8FAFF",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#F0F4FB",
      surfaceContainer: "#EAEFF6",
      surfaceContainerHigh: "#E4E9F1",
      surfaceContainerHighest: "#DEE3EB",
      onSurface: "#171C22",
      onSurfaceVariant: "#414851",
      outline: "#717882",
      outlineVariant: "#C1C7D2",
      inverseSurface: "#2C3138",
      inverseOnSurface: "#EDF1FA",
      inversePrimary: "#9ECAFF",
      scrim: "#000000",
    },
    dark: {
      primary: "#9ECAFF",
      onPrimary: "#003258",
      primaryContainer: "#00497D",
      onPrimaryContainer: "#D1E4FF",
      secondary: "#76D8D8",
      onSecondary: "#003737",
      secondaryContainer: "#004F4F",
      onSecondaryContainer: "#9DF1F1",
      tertiary: "#FFB597",
      onTertiary: "#53220B",
      tertiaryContainer: "#6E371F",
      onTertiaryContainer: "#FFDBCD",
      error: "#FFB4AB",
      onError: "#690005",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      background: "#0F141A",
      onBackground: "#E0E3EB",
      surface: "#0F141A",
      surfaceDim: "#0F141A",
      surfaceBright: "#353A42",
      surfaceContainerLowest: "#0A0E14",
      surfaceContainerLow: "#171C22",
      surfaceContainer: "#1B2027",
      surfaceContainerHigh: "#252A32",
      surfaceContainerHighest: "#30353D",
      onSurface: "#E0E3EB",
      onSurfaceVariant: "#C1C7D2",
      outline: "#8B929C",
      outlineVariant: "#414851",
      inverseSurface: "#E0E3EB",
      inverseOnSurface: "#2C3138",
      inversePrimary: "#0061A4",
      scrim: "#000000",
    },
  },
  {
    id: "forest",
    name: "Munnar Botanical",
    tagline: "Tea hills & warm cedar",
    previewLight: ["#276B2A", "#2C6569", "#7C5626"],
    previewDark: ["#8ED989", "#8ED2D7", "#F0BD82"],
    light: {
      primary: "#276B2A",
      onPrimary: "#FFFFFF",
      primaryContainer: "#AAF4A2",
      onPrimaryContainer: "#002203",
      secondary: "#2C6569",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#B1EBEE",
      onSecondaryContainer: "#002022",
      tertiary: "#7C5626",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#FFDCBA",
      onTertiaryContainer: "#2C1600",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#F7FBF3",
      onBackground: "#181D17",
      surface: "#F7FBF3",
      surfaceDim: "#D7DCD3",
      surfaceBright: "#F7FBF3",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#F1F5EC",
      surfaceContainer: "#EBefe6",
      surfaceContainerHigh: "#E5EAE0",
      surfaceContainerHighest: "#DFE4DA",
      onSurface: "#181D17",
      onSurfaceVariant: "#41493E",
      outline: "#71796D",
      outlineVariant: "#C1C9BC",
      inverseSurface: "#2C322B",
      inverseOnSurface: "#EEF2E9",
      inversePrimary: "#8ED989",
      scrim: "#000000",
    },
    dark: {
      primary: "#8ED989",
      onPrimary: "#003908",
      primaryContainer: "#0B5313",
      onPrimaryContainer: "#AAF4A2",
      secondary: "#8ED2D7",
      onSecondary: "#00373A",
      secondaryContainer: "#0D4E52",
      onSecondaryContainer: "#B1EBEE",
      tertiary: "#F0BD82",
      onTertiary: "#472900",
      tertiaryContainer: "#623F11",
      onTertiaryContainer: "#FFDCBA",
      error: "#FFB4AB",
      onError: "#690005",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      background: "#10150F",
      onBackground: "#DFE4DA",
      surface: "#10150F",
      surfaceDim: "#10150F",
      surfaceBright: "#353B34",
      surfaceContainerLowest: "#0B100A",
      surfaceContainerLow: "#181D17",
      surfaceContainer: "#1C211B",
      surfaceContainerHigh: "#262C25",
      surfaceContainerHighest: "#313730",
      onSurface: "#DFE4DA",
      onSurfaceVariant: "#C1C9BC",
      outline: "#8B9387",
      outlineVariant: "#41493E",
      inverseSurface: "#DFE4DA",
      inverseOnSurface: "#2C322B",
      inversePrimary: "#276B2A",
      scrim: "#000000",
    },
  },
  {
    id: "rose",
    name: "Pink City Rose",
    tagline: "Jaipur dusk & orchid bloom",
    previewLight: ["#A23468", "#654B8D", "#85521F"],
    previewDark: ["#FFB0CF", "#D2BCF9", "#F7BB82"],
    light: {
      primary: "#A23468",
      onPrimary: "#FFFFFF",
      primaryContainer: "#FFD8E7",
      onPrimaryContainer: "#3D0020",
      secondary: "#654B8D",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#EBDFFF",
      onSecondaryContainer: "#220646",
      tertiary: "#85521F",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#FFDCBC",
      onTertiaryContainer: "#2E1500",
      error: "#BA1A1A",
      onError: "#FFFFFF",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      background: "#FFF8F9",
      onBackground: "#22191C",
      surface: "#FFF8F9",
      surfaceDim: "#E5D5DA",
      surfaceBright: "#FFF8F9",
      surfaceContainerLowest: "#FFFFFF",
      surfaceContainerLow: "#FCEEF3",
      surfaceContainer: "#F6E8ED",
      surfaceContainerHigh: "#F0E2E7",
      surfaceContainerHighest: "#EADCE1",
      onSurface: "#22191C",
      onSurfaceVariant: "#514348",
      outline: "#837378",
      outlineVariant: "#D5C2C7",
      inverseSurface: "#372E31",
      inverseOnSurface: "#FDECEF",
      inversePrimary: "#FFB0CF",
      scrim: "#000000",
    },
    dark: {
      primary: "#FFB0CF",
      onPrimary: "#620939",
      primaryContainer: "#831B4F",
      onPrimaryContainer: "#FFD8E7",
      secondary: "#D2BCF9",
      onSecondary: "#371D5C",
      secondaryContainer: "#4E3474",
      onSecondaryContainer: "#EBDFFF",
      tertiary: "#F7BB82",
      onTertiary: "#4B2700",
      tertiaryContainer: "#693B08",
      onTertiaryContainer: "#FFDCBC",
      error: "#FFB4AB",
      onError: "#690005",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      background: "#191114",
      onBackground: "#EFE0E5",
      surface: "#191114",
      surfaceDim: "#191114",
      surfaceBright: "#40363A",
      surfaceContainerLowest: "#130C0F",
      surfaceContainerLow: "#22191C",
      surfaceContainer: "#261D20",
      surfaceContainerHigh: "#31272B",
      surfaceContainerHighest: "#3C3236",
      onSurface: "#EFE0E5",
      onSurfaceVariant: "#D5C2C7",
      outline: "#9D8C91",
      outlineVariant: "#514348",
      inverseSurface: "#EFE0E5",
      inverseOnSurface: "#372E31",
      inversePrimary: "#A23468",
      scrim: "#000000",
    },
  },
];

export const m3LightColors: M3ColorRoles = M3_THEME_PRESETS[0].light;
export const m3DarkColors: M3ColorRoles = M3_THEME_PRESETS[0].dark;

export const m3Shapes = {
  extraSmall: 4,
  small: 8,
  medium: 16,
  large: 24,
  extraLarge: 28,
  full: 9999,
};

export function isValidPaletteId(value: string | null | undefined): value is M3PaletteId {
  return M3_THEME_PRESETS.some((p) => p.id === value);
}

export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export function getDestinationMoodPalette(destination: string): M3PaletteId {
  const lower = destination.toLowerCase();
  if (/jaipur|pushkar|pink city|bikaner/.test(lower)) return "rose";
  if (/jodhpur|jaisalmer|agra|varanasi|banaras|khajuraho|hampi/.test(lower)) return "saffron";
  if (/udaipur|mysuru|mysore|amritsar|sikkim|gangtok|shillong/.test(lower)) return "royal";
  if (/andaman|lakshadweep|pondicherry|puducherry|kochi|kovalam|leh|ladakh|manali|spiti|shimla/.test(lower)) {
    return "ocean";
  }
  if (/munnar|alleppey|kerala|coorg|wayanad|ooty|darjeeling|rishikesh|meghalaya|thekkady/.test(lower)) {
    return "forest";
  }
  return "teal";
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

function mixHex(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    ar * (1 - weightB) + br * weightB,
    ag * (1 - weightB) + bg * weightB,
    ab * (1 - weightB) + bb * weightB
  );
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getThemePreset(paletteId: M3PaletteId = "teal"): M3ThemePreset {
  return M3_THEME_PRESETS.find((p) => p.id === paletteId) ?? M3_THEME_PRESETS[0];
}

export function getM3Colors(
  mode: M3ColorMode,
  paletteId: M3PaletteId = "teal",
  customAccent?: string | null
): M3ColorRoles {
  const preset = getThemePreset(paletteId);
  const base = mode === "dark" ? preset.dark : preset.light;
  if (!isValidHexColor(customAccent)) {
    return base;
  }

  const hex = customAccent.trim().toUpperCase();
  const lum = getRelativeLuminance(hex);

  if (mode === "dark") {
    // In dark mode, keep primary bright enough on dark surfaces while honoring user hue
    const primary = lum < 0.24 ? mixHex(hex, "#FFFFFF", 0.38) : hex;
    const onPrimary = getRelativeLuminance(primary) > 0.36 ? "#0D1114" : "#FFFFFF";
    const primaryContainer = mixHex(hex, "#0E1216", 0.62);
    const onPrimaryContainer = mixHex(hex, "#FFFFFF", 0.78);
    return {
      ...base,
      primary,
      onPrimary,
      primaryContainer,
      onPrimaryContainer,
      inversePrimary: hex,
    };
  }

  // Light mode
  const primary = lum > 0.68 ? mixHex(hex, "#111417", 0.35) : hex;
  const onPrimary = getRelativeLuminance(primary) > 0.36 ? "#111417" : "#FFFFFF";
  const primaryContainer = mixHex(hex, "#FFFFFF", 0.8);
  const onPrimaryContainer = mixHex(hex, "#0A0C0E", 0.72);
  return {
    ...base,
    primary,
    onPrimary,
    primaryContainer,
    onPrimaryContainer,
    inversePrimary: mixHex(hex, "#FFFFFF", 0.55),
  };
}
