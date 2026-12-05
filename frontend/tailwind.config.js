/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0B0D11",
        surface: "#131720",
        primary: "#F59E0B",
        cyan: "#38BDF8",
      }
    },
  },
  plugins: [],
}
