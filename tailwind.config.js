/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // One cobalt from the logo, neutral greys, and coral reserved for money owed.
        brand: {
          50:  '#f0f2ff', 100: '#dfe4ff', 200: '#c0c9ff', 300: '#94a3ff', 400: '#6177fb',
          500: '#3350f2', 600: '#2238d8', 700: '#1c2db0', 800: '#19268c', 900: '#161f6b', 950: '#0e1444',
        },
        accent:  { DEFAULT: '#26B8FF', light: '#e6f6ff', muted: '#a8e0ff', dark: '#0072a8' },
        success: { DEFAULT: '#12875a', light: '#e4f5ed', muted: '#a9dcc5', dark: '#0b6644' },
        danger:  { DEFAULT: '#d93a1c', light: '#fff0ec', muted: '#ffc4b5', dark: '#b32b11', bright: '#ff7a5c' },
        warn:    { DEFAULT: '#b86e00', light: '#fff5e0', muted: '#f3d595', dark: '#8a5200' },
        surface: { DEFAULT: '#ffffff', card: '#ffffff', raised: '#f6f6f4', border: '#e3e3df', muted: '#f0f0ed' },
        ink:     { DEFAULT: '#14151a', secondary: '#42444e', muted: '#646773', faint: '#a9abb5' },
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        display: ['"Sofia Sans Condensed"', '"Arial Narrow"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.2rem' }],
      },
      borderRadius: {
        lg: '6px', xl: '8px', '2xl': '10px', '3xl': '12px', '4xl': '16px',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        // Flat by default: only things that float above the page cast a shadow.
        xs: 'none', sm: 'none', md: 'none', lg: 'none', xl: 'none', card: 'none', 'card-hover': 'none',
        modal: '0 24px 64px rgba(20,21,26,0.22)',
        pop: '0 6px 24px rgba(20,21,26,0.14)',
      },
      animation: {
        'fade-in':    'fadeIn 0.3s ease-out',
        'slide-up':   'slideUp 0.4s ease-out',
        'slide-in':   'slideIn 0.3s ease-out',
        'shimmer':    'shimmer 1.8s infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'float':      'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                          to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { from: { opacity: '0', transform: 'translateX(-8px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        float:   { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
      },
    },
  },
  plugins: [],
};
