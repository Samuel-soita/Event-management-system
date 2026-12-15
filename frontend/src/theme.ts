import { alpha, createTheme } from "@mui/material/styles";

/** The original EventHub palette (from the first version of the app). */
export const brand = {
  primary: "#4361ee",
  secondary: "#3a0ca3",
  accent: "#7209b7",
  cyan: "#4cc9f0",
  pink: "#f72585",
  ink: "#020617", // slate-950
  night: "#0f172a", // slate-900
} as const;

export const brandGradient = `linear-gradient(135deg, ${brand.primary} 0%, ${brand.accent} 100%)`;
export const textGradient = `linear-gradient(90deg, ${brand.cyan} 0%, ${brand.primary} 45%, ${brand.pink} 100%)`;

/** Where the chosen light/dark mode is remembered (also read by public/color-scheme.js before the app loads). */
export const MODE_STORAGE_KEY = "eventhub-mode";

const display = '"Plus Jakarta Sans Variable", "Inter Variable", system-ui, sans-serif';

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  defaultColorScheme: "dark",
  colorSchemes: {
    dark: {
      palette: {
        primary: { main: brand.primary, dark: brand.secondary, light: "#8ea2ff", contrastText: "#ffffff" },
        secondary: { main: brand.accent, dark: brand.secondary, light: "#b46cf0", contrastText: "#ffffff" },
        info: { main: brand.cyan, contrastText: brand.ink },
        error: { main: "#ff4d8d" },
        success: { main: "#2dd4bf" },
        warning: { main: "#fbbf24" },
        background: { default: brand.ink, paper: "#0b1222" },
        text: { primary: "#e2e8f0", secondary: "#94a3b8" },
        divider: "rgba(148, 163, 184, 0.14)",
      },
    },
    light: {
      palette: {
        primary: { main: brand.primary, dark: brand.secondary, light: "#6d84f3", contrastText: "#ffffff" },
        secondary: { main: brand.accent, dark: brand.secondary, light: "#9b4dca", contrastText: "#ffffff" },
        info: { main: "#0891b2", contrastText: "#ffffff" },
        error: { main: "#e11d63" },
        background: { default: "#f6f7fb", paper: "#ffffff" },
        text: { primary: "#0f172a", secondary: "#64748b" },
        divider: "#e2e8f0",
      },
    },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
    h1: { fontFamily: display, fontWeight: 800, letterSpacing: "-0.03em" },
    h2: { fontFamily: display, fontWeight: 800, letterSpacing: "-0.03em" },
    h3: { fontFamily: display, fontWeight: 800, letterSpacing: "-0.025em" },
    h4: { fontFamily: display, fontWeight: 800, letterSpacing: "-0.02em" },
    h5: { fontFamily: display, fontWeight: 700, letterSpacing: "-0.015em" },
    h6: { fontFamily: display, fontWeight: 700, letterSpacing: "-0.01em" },
    overline: { fontWeight: 800, letterSpacing: "0.18em" },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        body: {
          backgroundImage: `radial-gradient(1200px 600px at 10% -10%, ${alpha(brand.primary, 0.12)}, transparent 60%), radial-gradient(900px 500px at 110% 10%, ${alpha(brand.accent, 0.1)}, transparent 60%)`,
          backgroundAttachment: "fixed",
          ...theme.applyStyles("light", {
            backgroundImage: `radial-gradient(1200px 600px at 10% -10%, ${alpha(brand.primary, 0.07)}, transparent 60%)`,
          }),
        },
        "::selection": { background: brand.primary, color: "#fff" },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { transition: "none !important", animation: "none !important" },
        },
      }),
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: {
            backgroundImage: brandGradient,
            boxShadow: `0 8px 24px -8px ${alpha(brand.primary, 0.6)}`,
            "&:hover": { transform: "translateY(-1px)", boxShadow: `0 12px 28px -8px ${alpha(brand.primary, 0.75)}` },
            "&.Mui-disabled": { backgroundImage: "none" },
          },
        },
      ],
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 20, transition: "transform .2s ease, box-shadow .2s ease, background-color .2s ease" },
        sizeLarge: { paddingBlock: 12, paddingInline: 28, fontSize: "1rem" },
        text: ({ theme }) => theme.applyStyles("dark", { "&.MuiButton-colorPrimary": { color: theme.palette.primary.light } }),
        outlined: ({ theme }) =>
          theme.applyStyles("dark", { "&.MuiButton-colorPrimary": { color: theme.palette.primary.light, borderColor: alpha(brand.primary, 0.5) } }),
      },
    },
    MuiLink: {
      styleOverrides: {
        root: ({ theme }) => ({ fontWeight: 600, ...theme.applyStyles("dark", { color: theme.palette.primary.light }) }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 20,
          ...theme.applyStyles("dark", { backgroundColor: alpha(brand.night, 0.72), backdropFilter: "blur(8px)" }),
        }),
      },
    },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 12,
          ...theme.applyStyles("dark", { backgroundColor: alpha(brand.night, 0.6) }),
        }),
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAppBar: { defaultProps: { elevation: 0, color: "inherit" } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 700 } } },
    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: 3, backgroundImage: brandGradient } } },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 99 },
        bar: { borderRadius: 99, backgroundImage: `linear-gradient(90deg, ${brand.cyan}, ${brand.primary}, ${brand.accent})` },
      },
    },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } },
  },
});
