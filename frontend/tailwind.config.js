/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#EA5504",
          blue: "#1A73E8",
          "blue-hover": "#1557B0",
          surface: "#F4F6F9",
        },
      },
      fontFamily: {
        sans: [
          '"Noto Sans JP"',
          '"Yu Gothic UI"',
          '"Hiragino Sans"',
          '"Meiryo"',
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
