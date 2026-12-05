/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#edf9fd",
        surface: "#f8fcfe",
        primary: "#168db5",
      }
    },
  },
  plugins: [],
}
