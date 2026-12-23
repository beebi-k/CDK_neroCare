import colors from "tailwindcss/colors";
import plugin from "tailwindcss/plugin";
import animate from "tailwindcss-animate";

/**
 * Theme tokens
 * ------------
 * Every colour used by the app is a CSS variable ("R G B"), so toggling the `dark` class on <html>
 * re-themes the whole UI without touching individual components.
 *
 * Brand palette (from the project brief):
 *   #8E1523 crimson · #CE4F2F burnt orange · #E29B6A sand · #F3B6B6 blush
 */

function hex(h) {
  const n = parseInt(h.replace("#", ""), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
function scale(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, hex(v)]));
}
function pick(obj, keys) {
  return Object.fromEntries(keys.map((k) => [k, obj[k]]));
}

const STATUS = [50, 100, 200, 300, 700, 800, 900];
const ALL = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

/* ----- light ----- */
const LIGHT = {
  slate: scale({
    50: "#FAF9F7", 100: "#F3F1EE", 200: "#E8E5E1", 300: "#D6D2CC", 400: "#9C9791",
    500: "#6F6A64", 600: "#55514C", 700: "#3B3834", 800: "#25221F", 900: "#171512",
  }),
  brand: scale({
    50: "#FDF3F2", 100: "#FBE4E2", 200: "#F3B6B6", 300: "#EBA48F", 400: "#E29B6A",
    500: "#CE4F2F", 600: "#8E1523", 700: "#741019", 800: "#5C0D14", 900: "#430A0F",
  }),
  // semantic status colours keep Tailwind's defaults in light mode
  red: scale(pick(colors.red, STATUS)),
  amber: scale(pick(colors.amber, STATUS)),
  emerald: scale(pick(colors.emerald, STATUS)),
  sky: scale(pick(colors.sky, STATUS)),
  orange: scale(pick(colors.orange, STATUS)),
  single: {
    surface: hex("#FFFFFF"),
    paper: hex("#F7F4EE"),
    primary: hex("#8E1523"),
    "primary-hover": hex("#741019"),
    "primary-foreground": hex("#FFFFFF"),
    sand: hex("#E29B6A"),
    blush: hex("#F3B6B6"),
  },
};

/* ----- dark ----- */
const DARK = {
  slate: scale({
    50: "#141415", 100: "#1E1E20", 200: "#2A2A2D", 300: "#3A3A3E", 400: "#7A7A80",
    500: "#85858B", 600: "#B5B5BA", 700: "#D2D2D6", 800: "#EDEDED", 900: "#F7F7F7",
  }),
  brand: scale({
    50: "#241A18", 100: "#2D211E", 200: "#4A2E28", 300: "#8E1523", 400: "#E29B6A",
    500: "#CE4F2F", 600: "#E29B6A", 700: "#F3B6B6", 800: "#F8D2D2", 900: "#FCE8E8",
  }),
  red: scale({ 50: "#3B1418", 100: "#4C1A1F", 200: "#6B2429", 300: "#8F3138", 700: "#FCA5A5", 800: "#FECACA", 900: "#FEE2E2" }),
  amber: scale({ 50: "#33240D", 100: "#45300F", 200: "#664512", 300: "#8A5E15", 700: "#FCD34D", 800: "#FDE68A", 900: "#FEF3C7" }),
  emerald: scale({ 50: "#0F2A20", 100: "#123628", 200: "#17503A", 300: "#1E6B4B", 700: "#6EE7B7", 800: "#A7F3D0", 900: "#D1FAE5" }),
  sky: scale({ 50: "#0E2535", 100: "#12324A", 200: "#194A6B", 300: "#1F6291", 700: "#7DD3FC", 800: "#BAE6FD", 900: "#E0F2FE" }),
  orange: scale({ 50: "#38200F", 100: "#4A2A12", 200: "#693B16", 300: "#8C4F1B", 700: "#FDBA74", 800: "#FED7AA", 900: "#FFEDD5" }),
  single: {
    surface: hex("#19191B"),
    paper: hex("#141415"),
    primary: hex("#E29B6A"),
    "primary-hover": hex("#EBAE86"),
    "primary-foreground": hex("#1C120D"),
    sand: hex("#E29B6A"),
    blush: hex("#F3B6B6"),
  },
};

function toVars(theme) {
  const out = {};
  for (const [group, shades] of Object.entries(theme)) {
    if (group === "single") continue;
    for (const [shade, rgb] of Object.entries(shades)) out[`--c-${group}-${shade}`] = rgb;
  }
  for (const [name, rgb] of Object.entries(theme.single)) out[`--c-${name}`] = rgb;
  return out;
}

const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
const varScale = (group, shades) => Object.fromEntries(shades.map((s) => [s, v(`${group}-${s}`)]));

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        slate: varScale("slate", ALL),
        brand: varScale("brand", ALL),
        red: { ...colors.red, ...varScale("red", STATUS) },
        amber: { ...colors.amber, ...varScale("amber", STATUS) },
        emerald: { ...colors.emerald, ...varScale("emerald", STATUS) },
        sky: { ...colors.sky, ...varScale("sky", STATUS) },
        orange: { ...colors.orange, ...varScale("orange", STATUS) },
        surface: v("surface"),
        paper: v("paper"),
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), foreground: v("primary-foreground") },
        sand: v("sand"),
        blush: v("blush"),
      },
      fontFamily: {
        sans: ['"Instrument Sans Variable"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      transitionTimingFunction: { DEFAULT: "cubic-bezier(0.22, 1, 0.36, 1)" },
      transitionDuration: { DEFAULT: "180ms" },
      boxShadow: {
        soft: "0 1px 2px rgb(0 0 0 / 0.05)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(0,-24px,0) scale(1.06)" },
        },
        "float-alt": {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(28px,18px,0) scale(0.95)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "gradient-x": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "ecg-draw": {
          "0%": { strokeDashoffset: "600" },
          "60%, 100%": { strokeDashoffset: "0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.6" },
          "100%": { transform: "scale(1.9)", opacity: "0" },
        },
      },
      animation: {
        float: "float 11s ease-in-out infinite",
        "float-slow": "float-alt 16s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
        "gradient-x": "gradient-x 8s ease infinite",
        "ecg-draw": "ecg-draw 1.6s ease-out 0.3s both",
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.2,0.6,0.3,1) infinite",
      },
    },
  },
  plugins: [
    animate,
    plugin(({ addBase }) => {
      addBase({ ":root": toVars(LIGHT), ".dark": { ...toVars(DARK), colorScheme: "dark" } });
    }),
  ],
};
