/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#173F2B',
          fresh: '#4D8B55',
          cream: '#FAF9F5',
          gold: '#D5A84B',
          sage: '#E8EFE4',
          brown: '#8C5A2B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
