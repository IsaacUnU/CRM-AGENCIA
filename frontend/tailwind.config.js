/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef4ff',
          100: '#d9e6ff',
          200: '#bcd1ff',
          300: '#8eb3ff',
          400: '#5b8bff',
          500: '#3367f7',
          600: '#2350e0',
          700: '#1d40b5',
          800: '#1d3a91',
          900: '#1c3475',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -8px rgb(0 0 0 / 0.08)',
      },
    },
  },
  plugins: [],
};
