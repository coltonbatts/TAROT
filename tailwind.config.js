/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      aspectRatio: {
        /** Shared ratio of every trimmed scan. See scripts/generate-card-thumbnails.mjs */
        card: "0.585",
      },
      colors: {
        /* Names date from the dark theme; values are the Magpie palette. */
        void: "#f7f0e1", // paper
        panel: "#fffaf0", // raised paper
        inset: "#eee4cf", // pressed paper
        bone: { DEFAULT: "#17181c", 50: "#000000", 100: "#17181c", 200: "#33343a" }, // ink
        muted: "#4f4c45",
        faint: "#524e46",
        line: "rgba(23, 24, 28, 0.15)",
        "line-strong": "rgba(23, 24, 28, 0.34)",
        ochre: "#1b5877", // deck blue, dark enough for text
        blood: "#96291a",
        gold: "#e8b93c",
        sky: "#5b9dbf",
        ember: "#a23a1c",
        abyss: "#1f5f84",
        gale: "#4a586e",
        moss: "#3f6630",
      },
      fontFamily: {
        display: ["Gloock", "Georgia", "serif"],
        body: ["Hanken Grotesk Variable", "system-ui", "sans-serif"],
      },
      transitionDuration: {
        reveal: "600ms",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "card-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.975)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "pulse-slow": {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.85" },
        },
        shimmer: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(220%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 520ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "card-in": "card-in 400ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "pulse-slow": "pulse-slow 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
