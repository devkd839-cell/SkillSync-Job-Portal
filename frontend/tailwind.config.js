export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "'Inter'", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "#FAFAFA",
        surface: "#FFFFFF",
        ink: "#0F172A",
        accent: "#0D9488",
        warning: "#D97706",
      },
    },
  },
  plugins: [],
};
