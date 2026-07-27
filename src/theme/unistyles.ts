import { StyleSheet, UnistylesRuntime } from "react-native-unistyles";
import { breakpoints, darkTheme, lightTheme } from "./tokens";

type AppBreakpoints = typeof breakpoints;
type AppThemes = {
  light: typeof lightTheme;
  dark: typeof darkTheme;
};

// Global TypeScript Augmentation ensuring flawless type parsing in NextSub components
declare module "react-native-unistyles" {
  export interface UnistylesBreakpoints extends AppBreakpoints {}
  export interface UnistylesThemes extends AppThemes {}
}

// Production-ready Unistyles v3 Initialization Matrix
StyleSheet.configure({
  themes: {
    light: lightTheme,
    dark: darkTheme,
  },
  breakpoints: breakpoints,
  settings: {
    // Disabled to stop system overrides from forcing light mode on the pitch
    adaptiveThemes: false,
    initialTheme: "dark", // Explicitly typed, safe fallback
  },
});

// Enforce native runtime dark canvas state immediately
UnistylesRuntime.setTheme("dark");
