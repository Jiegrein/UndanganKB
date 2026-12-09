/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  // hover: only on real pointers, so taps on phones don't leave rows stuck highlighted
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        gray: {
          750: '#2f3846',
          850: '#18202e',
        },
      },
    },
  },
  plugins: [],
}
