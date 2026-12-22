const { heroui } = require("@heroui/theme");

/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    "../node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
        monoSpace: ["var(--font-mono-space)"],
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({
    themes: {
      dark: {
        colors: {
          background: "#060708",
          primary: {DEFAULT: "#54e6be", foreground: "#041812"}, content1: "#101315", content2:"#181c20", focus:"#54e6be",
          danger: "#ff6879",
        }
      }
    }
  })],
}

module.exports = config;