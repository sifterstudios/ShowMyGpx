/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Road paint. See DESIGN.md for what each colour is for.
      colors: {
        tar: { DEFAULT: '#33363a', light: '#4a4d53' },
        line: { DEFAULT: '#ffc81e', light: '#ffd95e' },
        ink: { DEFAULT: '#1f2124', soft: '#575b61' },
        chalk: { DEFAULT: '#eef0ef', dark: '#d3d7d6' },
        stop: '#b3261e',
        focus: '#0b62d6',
      },
      fontFamily: { sans: ['"Overpass Variable"', 'Overpass', 'system-ui', 'sans-serif'] },
      fontSize: {
        display: ['clamp(2.25rem, 1.4rem + 3.6vw, 4.25rem)', { lineHeight: '1', letterSpacing: '-0.025em', fontWeight: '900' }],
        title: ['clamp(1.75rem, 1.5rem + 1.1vw, 2.375rem)', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '900' }],
        heading: ['1.375rem', { lineHeight: '1.25', letterSpacing: '-0.01em', fontWeight: '800' }],
      },
      borderRadius: { DEFAULT: '4px' },
      keyframes: {
        lane: { to: { transform: 'translateX(-2.75rem)' } },
        lay: { from: { clipPath: 'inset(100% -20% 0 -20%)' }, to: { clipPath: 'inset(-20% -20% -20% -20%)' } },
      },
      animation: {
        lane: 'lane 0.7s linear infinite',
        lay: 'lay 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
