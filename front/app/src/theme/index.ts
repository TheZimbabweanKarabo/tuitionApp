import type { TextStyle, ViewStyle } from "react-native";

export const colors = {
  ink: "#0B0B0C",
  inkSoft: "#1C1C1E",
  paper: "#FFFFFF",
  surface: "#F4F4F5",
  surfaceMuted: "#EDEDF0",
  border: "#E7E7EA",
  borderStrong: "#D6D6DB",
  text: "#0B0B0C",
  muted: "#71717A",
  mutedLight: "#A1A1AA",
  white: "#FFFFFF",
  indigo: "#4F46E5",
  indigoSoft: "#EEF0FF",
  orange: "#F97316",
  orangeSoft: "#FFF1E6",
  emerald: "#10B981",
  emeraldSoft: "#E8F8F2",
  rose: "#F43F5E",
  roseSoft: "#FFF0F3",
  success: "#157A4E",
  successSoft: "#E6F6EE",
  warning: "#9A5B08",
  warningSoft: "#FFF4DC",
  danger: "#B42318",
  dangerSoft: "#FDECEC",
  overlay: "rgba(11, 11, 12, 0.36)",
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const subjectTones = {
  indigo: { fg: colors.indigo, bg: colors.indigoSoft },
  orange: { fg: colors.orange, bg: colors.orangeSoft },
  emerald: { fg: colors.emerald, bg: colors.emeraldSoft },
  rose: { fg: colors.rose, bg: colors.roseSoft },
} as const;

export const cardShadow: ViewStyle = {
  shadowColor: "#0B0B0C",
  shadowOpacity: 0.05,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};

export const typography = {
  hero: {
    fontSize: 34,
    lineHeight: 39,
    fontWeight: "700",
    letterSpacing: -1.1,
    color: colors.text,
  } as TextStyle,
  title: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: colors.text,
  } as TextStyle,
  section: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.text,
  } as TextStyle,
  cardTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "700",
    letterSpacing: -0.15,
    color: colors.text,
  } as TextStyle,
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
    color: colors.text,
  } as TextStyle,
  muted: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: colors.muted,
  } as TextStyle,
  small: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: colors.muted,
  } as TextStyle,
  tiny: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
    color: colors.muted,
  } as TextStyle,
};
