/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#4f46e5',
        success: '#22c55e',
        warning: '#eab308',
        danger: '#ef4444',
        card: '#ffffff',
        'card-dark': '#1f2937'
      }
    },
  },
  plugins: [],
}
