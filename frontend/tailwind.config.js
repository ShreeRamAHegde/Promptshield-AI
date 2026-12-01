/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#070B14",
        panel: "#0F172A",
        panelLight: "#1E293B",
      },
    },
  },
  plugins: [],
}
