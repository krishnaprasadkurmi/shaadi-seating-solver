/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Poppins"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Poppins"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        shaadi: {
          deep: '#25142F',
          purple: '#783CEB',
          purpleLight: '#E9D9FF',
          rose: '#F7E7EF',
          gold: '#D9B66F',
          cream: '#FFF8F0',
          dark: '#21152E',
          green: '#31A66B',
        },
      },
      boxShadow: {
        bento: '0 22px 55px -20px rgba(37, 20, 47, 0.24), 0 8px 20px -10px rgba(120, 60, 235, 0.14)',
        pill: '0 10px 26px -10px rgba(120, 60, 235, 0.55)',
      },
    },
  },
  plugins: [],
};
