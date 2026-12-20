export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "-apple-system", "sans-serif"],
        display: ["'Fraunces'", "Georgia", "serif"],
        hand: ["'Caveat'", "cursive"],
        app: ["'DM Sans'", "system-ui", "-apple-system", "sans-serif"],
        editorial: ["'Lora'", "Georgia", "serif"],
      },
      colors: {
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        sand: "#F3F0EA",
        line: "#E6E2DA",
        ink: "#1C1917",
        muted: "#57534E",
        subtle: "#78716C",
        brand: {
          DEFAULT: "#0F5C4D",
          hover: "#0B4A3E",
          soft: "#EAF4F1",
          border: "#C1DDD4",
        },
        warm: {
          DEFAULT: "#C2593B",
          hover: "#A8492E",
          soft: "#FBF1EC",
          border: "#F0CFC2",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(28, 25, 23, 0.04), 0 6px 20px -10px rgba(28, 25, 23, 0.08)",
        lift: "0 4px 12px rgba(28, 25, 23, 0.06), 0 18px 38px -16px rgba(15, 92, 77, 0.14)",
        float: "0 12px 36px -8px rgba(28, 25, 23, 0.16), 0 2px 8px rgba(28, 25, 23, 0.06)",
      },
    },
  },
  plugins: [],
};
