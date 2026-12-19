/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Morado inspirado en Twitch.
        brand: {
          50: "#f5f0ff",
          100: "#ece1ff",
          200: "#d9c4ff",
          300: "#bf9bff",
          400: "#a46bff",
          500: "#9146ff",
          600: "#7c2df0",
          700: "#6a21d0",
          800: "#561ca8",
          900: "#471a87",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
