/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#050507",
        panel: "#0c0c10",
        inset: "#14141a",
        bone: {
          DEFAULT: "#e9e4db",
          50: "#f7f3eb",
          100: "#e9e4db",
          200: "#cfc8ba",
        },
        muted: "#989289",
        faint: "#6c665e",
        line: "rgba(233, 228, 219, 0.12)",
        "line-strong": "rgba(233, 228, 219, 0.26)",
        blood: "#842626",
        ochre: "#bfa471",
        mist: "#6a5c7e",
        ember: "#c7683e",
        abyss: "#4a7694",
        gale: "#9ba8b8",
        moss: "#6c8c68",
        charcoal: {
          950: "#050507",
          900: "#0c0c10",
          800: "#14141a",
          700: "#1e1e26",
          600: "#2a2a34",
        },
        smoke: {
          50: "#f4f2ed",
          100: "#d1ccc5",
          200: "#aaa49d",
          300: "#7e7973",
          400: "#595550",
        },
      },
      fontFamily: {
        /** All-caps wordmark — sharp editorial serif */
        wordmark: ["Cinzel", "Georgia", "serif"],
        /** Soft, variable-heritage serif — titles, card names */
        display: ["Fraunces", "Georgia", "serif"],
        /** Transcript / longform — newsprint séance */
        body: ["Newsreader", "Georgia", "serif"],
        /** Sigils, coordinates, UI chrome */
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        archive: "0.2em",
        label: "0.24em",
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
