import type { Config } from "tailwindcss";
import sharedPreset from "../../packages/shared/tailwind.preset";

const brandFont = ['"Montserrat Variable"', "Montserrat", "ui-sans-serif", "system-ui", "sans-serif"];

export default {
  presets: [sharedPreset],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/shared/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      // Brand Kit colours (full strength) plus the Partners Hub's light helpers.
      colors: {
        pkf: {
          navy: "#0e234b",
          sky: "#00a3e0",
          orange: "#f37023",
          gold: "#fdb813",
          magenta: "#d81b60",
          hair: "#dcecf5",
          canvas: "#f6fafc",
          "sky-wash": "#e8f6fc",
          "sun-wash": "#fff6e0",
        },
      },
      fontFamily: {
        sans: brandFont,
        display: brandFont,
        brand: brandFont,
      },
      fontWeight: {
        850: "850",
      },
      // Square-ish corners site-wide ("the one with rounded edge looks ai"). rounded-full stays for avatars,
      // dots and the magenta URL pill.
      borderRadius: {
        none: "0",
        sm: "2px",
        DEFAULT: "3px",
        md: "4px",
        lg: "4px",
        xl: "6px",
        "2xl": "6px",
        "3xl": "8px",
      },
      transitionTimingFunction: {
        "out-soft": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
} satisfies Config;
