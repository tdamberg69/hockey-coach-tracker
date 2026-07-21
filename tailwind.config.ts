import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ice: "#EAF1F5",
        rink: "#0F2A3D",
        steel: {
          50: "#F1F5F7",
          100: "#DCE6EB",
          300: "#9AB3C0",
          500: "#4C7288",
          700: "#2B4A5E",
          900: "#132835",
        },
        amber: {
          400: "#F0A83C",
          500: "#DB8F22",
          600: "#B3721A",
        },
        alert: "#B5442E",
      },
      fontFamily: {
        display: ["'Barlow Condensed'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      borderRadius: {
        card: "6px",
      },
    },
  },
  plugins: [],
};
export default config;
