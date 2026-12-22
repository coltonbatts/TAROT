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
        /* White page, black type, and one accent used sparingly. */
        accent: "#8a1230", // garnet: the only color in the design
        void: "#ffffff", // the page
        panel: "#ffffff", // raised
        inset: "#f4f3f5", // quiet gray
        bone: { DEFAULT: "#121114", 50: "#000000", 100: "#121114", 200: "#35333a" }, // ink
        muted: "#55525c",
        faint: "#67636f",
        line: "rgba(18, 17, 20, 0.13)",
        "line-strong": "rgba(18, 17, 20, 0.32)",
        ochre: "#8a1230",
        blood: "#121114",
        ember: "#55525c",
        abyss: "#55525c",
        gale: "#55525c",
        moss: "#55525c",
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
