export const sharedColors = {
  primaryActionBlue: "#d7ff00", // Volt Highlight
  accentLightBlue: "#39FF14", // Bright Neon Green Action Trigger
  alertYellow: "#EAB308",
  featureOrange: "#F97316",
  danger: "#FF2A54", // 🎯 STEP 1: Set your new Neon Infra-Red here globally
};

export const darkTheme = {
  colors: {
    ...sharedColors,
    background: "#0b1326", // Brand Navy Canvas
    surface: "#131b2e", // Brand Surface Card
    textPrimary: "#FFFFFF",
    textSecondary: "#94A3B8",
    border: "#31394d", // Brand Bright Border
    inputBg: "#060e20", // Brand Input Box
    // 🎯 STEP 2: Stripped out the duplicate line that was overwriting sharedColors
  },
  margins: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
} as const;

export const lightTheme = {
  colors: {
    ...sharedColors,
    background: "#F8FAFC", // Slate light canvas
    surface: "#FFFFFF", // White card background
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    border: "#E2E8F0",
    inputBg: "#F1F5F9",
  },
  margins: darkTheme.margins,
} as const;

export const breakpoints = {
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
} as const;
