import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        primary: { DEFAULT: "#073B66", foreground: "#FFFFFF" },
        secondary: { DEFAULT: "#078F91", foreground: "#FFFFFF" },
        accent: { DEFAULT: "#12A878", foreground: "#FFFFFF" },
        surface: "#F4FAFB",
        ink: "#102B49",
        line: "#E5EDF2",
      },
      borderRadius: { xl: "0.875rem", "2xl": "1.25rem" },
      boxShadow: { card: "0 2px 12px rgba(7,59,102,0.07)", lift: "0 8px 28px rgba(7,59,102,0.14)" },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
