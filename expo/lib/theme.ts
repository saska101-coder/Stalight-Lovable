import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#0d1114",
    foreground: "#e6eaed",
    card: "#161c21",
    cardForeground: "#e6eaed",
    primary: "#26788e",
    primaryForeground: "#ffffff",
    secondary: "#1e262c",
    secondaryForeground: "#e6eaed",
    muted: "#1a2127",
    mutedForeground: "#93a0aa",
    destructive: "#d66a54",
    destructiveForeground: "#140a08",
    border: "#2a343b",
    input: "#1a2127",
    // Beyond the semantic set: petrol for accent text on the ground, silver for insignia and rules,
    // amber for the temple module's stress signal only, and the deep ground behind scenes.
    accent: "#6fb9cd",
    silver: "#c3cbd2",
    signal: "#d2a55c",
    deep: "#070a0c",
    petrol: "#12303a",
    // The title screen and its menu buttons: the lit cyan edge, the panel behind it, the plate metal and the night sky.
    glow: "#62dcf2",
    glowSoft: "#a9e6f3",
    glowPanel: "#0c3f50",
    glowPanelDeep: "#08242f",
    steel: "#26323b",
    steelDeep: "#151d23",
    steelLine: "#4b5b67",
    sky: "#0d1822",
    skyHaze: "#243746",
  },
  dark: {
    background: "#0d1114",
    foreground: "#e6eaed",
    card: "#161c21",
    cardForeground: "#e6eaed",
    primary: "#26788e",
    primaryForeground: "#ffffff",
    secondary: "#1e262c",
    secondaryForeground: "#e6eaed",
    muted: "#1a2127",
    mutedForeground: "#93a0aa",
    destructive: "#d66a54",
    destructiveForeground: "#140a08",
    border: "#2a343b",
    input: "#1a2127",
    // Beyond the semantic set: petrol for accent text on the ground, silver for insignia and rules,
    // amber for the temple module's stress signal only, and the deep ground behind scenes.
    accent: "#6fb9cd",
    silver: "#c3cbd2",
    signal: "#d2a55c",
    deep: "#070a0c",
    petrol: "#12303a",
    // The title screen and its menu buttons: the lit cyan edge, the panel behind it, the plate metal and the night sky.
    glow: "#62dcf2",
    glowSoft: "#a9e6f3",
    glowPanel: "#0c3f50",
    glowPanelDeep: "#08242f",
    steel: "#26323b",
    steelDeep: "#151d23",
    steelLine: "#4b5b67",
    sky: "#0d1822",
    skyHaze: "#243746",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
