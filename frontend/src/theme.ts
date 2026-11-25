// Design tokens for Only Three Goals for 2027. Light theme only (premium minimal light).
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

const light = {
  surface: "#F7F5FC", // lavender-tinted off-white canvas
  onSurface: "#17171D",
  surfaceSecondary: "#FFFFFF", // cards
  onSurfaceSecondary: "#17171D",
  surfaceTertiary: "#EFECF7", // inputs, chips
  onSurfaceTertiary: "#73737E",
  surfaceInverse: "#17171D",
  onSurfaceInverse: "#FFFFFF",
  muted: "#73737E",

  brand: "#7625A4",
  onBrand: "#FFFFFF",
  brandPrimary: "#17171D",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#ECE6F6",
  onBrandSecondary: "#17171D",
  brandTertiary: "#F3EFFA",
  onBrandTertiary: "#7625A4",

  success: "#17633D",
  onSuccess: "#FFFFFF",
  check: "#2E9E5B",
  highlight: "#E5F4E9",
  onHighlight: "#17633D",
  warning: "#A65315",
  onWarning: "#FFFFFF",
  error: "#C0392B",
  onError: "#FFFFFF",
  info: "#1F4E9C",
  onInfo: "#FFFFFF",

  border: "#E7E3F0",
  borderStrong: "#CFC8DD",
  divider: "#EEEAF5",
  scrim: "rgba(23,23,29,0.35)",
  shadow: "#3B2A5C",
};

export type ThemeColors = typeof light;

// Goal colours are user data: identical in any theme.
export const DEFAULT_GOAL_COLORS = ["#7625A4", "#17633D", "#A65315"];
export const GOAL_PALETTE = [
  "#7625A4",
  "#17633D",
  "#A65315",
  "#1F4E9C",
  "#B0264F",
  "#0F6E78",
  "#5B4B8A",
  "#17171D",
];

export const fonts = {
  regular: "Poppins-Regular",
  medium: "Poppins-Medium",
  semibold: "Poppins-SemiBold",
  bold: "Poppins-Bold",
};

export const defaultScheme = "light" satisfies ColorScheme;

export const themes: { light: ThemeColors; dark?: ThemeColors } = { light };

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

setColorScheme?.(themes.dark ? null : defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const system = useColorScheme();
  const scheme: ColorScheme = (system === "light" || system === "dark") && themes[system] ? system : defaultScheme;
  return { scheme, colors: themes[scheme] ?? themes.light };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}
