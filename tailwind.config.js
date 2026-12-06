/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#050506",
        panel: "#0c0c0f",
        inset: "#141418",
        bone: {
          DEFAULT: "#e7e2d9",
          50: "#f4f0e8",
          100: "#e7e2d9",
          200: "#cdc6b8",
        },
        muted: "#969087",
        faint: "#6a645c",
        line: "rgba(231, 226, 217, 0.13)",
        "line-strong": "rgba(231, 226, 217, 0.26)",
        blood: "#7a2222",
        ochre: "#b39b6a",
        mist: "#5e5170",
        charcoal: {
          950: "#050506",
          900: "#0c0c0f",
          800: "#141418",
          700: "#1d1d22",
          600: "#292930",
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
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "card-in": {
          from: { opacity: "0", transform: "translateY(10px) scale(0.97)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 560ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "card-in": "card-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};
