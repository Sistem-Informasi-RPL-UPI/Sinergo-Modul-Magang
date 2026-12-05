import { heroui } from "@heroui/react";
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#0300B7",
          deep: "#0000A8",
          royal: "#0B13B8",
          bright: "#243BFF",
          navy: "#091353",
          secondary: "#8DCCF1",
          accent: "#FFCE55",
          gold: "#F5C531",
          goldHover: "#E5B520",
          canvas: "#F4F7FC",
          soft: "#F3F5FC",
          ink: "#0F172A",
          muted: "#475569",
          border: "#E5E7EB",
        },
      },
      boxShadow: {
        card: "0 4px 20px rgba(15, 23, 42, 0.04)",
        "nav-active": "0 6px 16px rgba(11, 19, 184, 0.25)",
        "card-hover": "0 12px 28px rgba(11, 19, 184, 0.10)",
      },
      fontFamily: {
        heading: ["var(--font-lexend)", "sans-serif"],
        sans: ["var(--font-plus-jakarta)", "sans-serif"],
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        float: "float 3s ease-in-out infinite",
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      themes: {
        light: {
          colors: {
            background: "#F2F7FF",
            foreground: "#0F172A",
            primary: {
              DEFAULT: "#0300B7",
              foreground: "#FFFFFF",
            },
            secondary: {
              DEFAULT: "#8DCCF1",
              foreground: "#0F172A",
            },
            warning: {
              DEFAULT: "#FFCE55",
              foreground: "#0F172A",
            },
          },
        },
      },
    }),
  ],
};

export default config;
