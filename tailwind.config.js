/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0a0813',
          900: '#0f0c1d',
          800: '#181430',
          700: '#221a4a',
          600: '#2d2160',
          500: '#3a2a78',
        },
        brand: {
          50: '#eefcf5',
          100: '#d6f7e8',
          200: '#aef0d4',
          300: '#75e3b8',
          400: '#3ace96',
          500: '#16b07a',
          600: '#0a8f62',
          700: '#087050',
          800: '#075941',
          900: '#064a37',
        },
        accent: {
          300: '#a78bfa',
          400: '#8b5cf6',
          500: '#7c3aed',
          600: '#6d28d9',
        },
        cyan: {
          400: '#22d3ee',
          500: '#06b6d4',
        },
        pink: {
          400: '#f472b6',
          500: '#ec4899',
        },
        amber: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
        coral: {
          400: '#fb7185',
          500: '#f43f5e',
        },
        warn: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
        err: {
          400: '#f87171',
          500: '#ef4444',
        },
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
