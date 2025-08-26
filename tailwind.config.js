/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff', 
          100: '#e0efff', 
          200: '#b9dbff', 
          300: '#8ec6ff',
          400: '#67b4ff', 
          500: '#439dff', 
          600: '#2e7ee6', 
          700: '#2361b4',
          800: '#1c4a87', 
          900: '#163a69',
        },
      },
      fontFamily: {
        'sans': ['Inter', 'ui-sans-serif', 'system-ui']
      }
    },
  },
  plugins: [],
}