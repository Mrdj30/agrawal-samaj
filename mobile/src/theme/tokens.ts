/**
 * Akola Agrawal Samaj — Mobile Design Tokens
 * Exact match to website globals.css and /design/05 · Design system.png
 */
export const colors = {
  canvas: "#F9F8F4",
  surface: "#FFFFFF",
  primary: "#661D33",
  darkMaroon: "#471123",
  ink: "#261B1F",
  muted: "#62565B",
  border: "#E8DFDD",
  tint: "#F6EBEE",
  tintBorder: "#EBD5DC",
  saffron: "#D08937",
  saffronTint: "#FAF0E4",
  saffronText: "#7D4D14", // 6.34:1 WCAG AA+ on #FAF0E4 (upgraded from #9B611F 4.52:1)
  saffronBorder: "#EED7B7",
  success: "#236447",
  successTint: "#E9F3EE",
  successBorder: "#CEE4D9",
  danger: "#9B2C2C",
  dangerTint: "#FCECEB",
  dangerBorder: "#F2CECA",
  controlBorder: "#CFC1BE",
  skeleton: "#EFE8E6",
  disabled: "#EAE4E2",
  neutralTint: "#F3EFEE",
  white: "#FFFFFF",
} as const;

/** Semantic role aliases derived strictly from the Akola Agrawal Samaj palette. */
export const semanticColors = {
  background: colors.canvas,
  surface: colors.surface,
  primaryText: colors.ink,
  secondaryText: colors.muted,
  border: colors.border,
  controlBorder: colors.controlBorder,
  brand: colors.primary,
  brandDark: colors.darkMaroon,
  brandTint: colors.tint,
  focus: colors.primary,
  success: colors.success,
  successBg: colors.successTint,
  warning: colors.saffron,
  warningText: colors.saffronText,
  warningBg: colors.saffronTint,
  error: colors.danger,
  errorBg: colors.dangerTint,
  skeleton: colors.skeleton,
} as const;

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  s12: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const radius = {
  sm: 8,
  control: 10,
  card: 16,
  pill: 999,
} as const;

/** Elevation tokens: flat surface borders by default, subtle lift for overlays/sheets. */
export const elevation = {
  none: {
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  subtle: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  overlay: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;
