/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#03110a',
          900: '#04140c',
          800: '#062012',
          700: '#0a2f1c',
          600: '#0f4a2c',
          500: '#166b3f',
          400: '#1f8a52',
          300: '#34b06b',
        },
        gold: {
          200: '#f7e7a8',
          300: '#f0d878',
          400: '#e6c65c',
          500: '#d4af37',
          600: '#b8860b',
          700: '#8a6508',
        },
      },
      fontFamily: {
        sans: ['Cairo', 'system-ui', 'sans-serif'],
        display: ['Rakkas', 'Cairo', 'serif'],
      },
    },
  },
  plugins: [],
};
