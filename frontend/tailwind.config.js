/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4fb",
          100: "#d7e6f5",
          200: "#b0cdeb",
          300: "#82b0df",
          400: "#5493d2",
          500: "#3178bd",
          600: "#255f99",
          700: "#1e3a5f",
          800: "#17293f",
          900: "#101a29",
        },
      },
    },
  },
  plugins: [],
};
