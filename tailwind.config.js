/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── WorkLens logo colors ────────────────────────────────────────────
        // Navy body: #1F2C8B  |  Electric blue: #2E5BFF  |  Cyan: #26B8FF
        brand: {
          50:  '#eef1fb',
          100: '#d5ddf7',
          200: '#aabcef',
          300: '#7f9ae6',
          400: '#5478de',
          500: '#2E5BFF',   // electric blue — primary CTA
          600: '#2650e8',
          700: '#1F2C8B',   // deep navy — logo body
          800: '#192370',
          900: '#111a55',
          950: '#0b1138',
        },
        accent: {
          DEFAULT: '#26B8FF',   // cyan — logo bottom stripe
          light:   '#e6f6ff',
          muted:   '#a8e0ff',
          dark:    '#0090d4',
        },
        success: {
          DEFAULT: '#10b981',
          light:   '#d1fae5',
          muted:   '#6ee7b7',
          dark:    '#047857',
        },
        danger: {
          DEFAULT: '#ef4444',
          light:   '#fee2e2',
          muted:   '#fca5a5',
          dark:    '#dc2626',
        },
        warn: {
          DEFAULT: '#f59e0b',
          light:   '#fef3c7',
          muted:   '#fcd34d',
          dark:    '#d97706',
        },
        surface: {
          DEFAULT: '#EEF2FA',   // cool blue-grey page background
          card:    '#FFFFFF',
          raised:  '#F4F7FC',
          border:  '#DDE4F0',
          muted:   '#E8EEF8',
        },
        ink: {
          DEFAULT:   '#0F1733',
          secondary: '#4A5578',
          muted:     '#8A94B0',
          faint:     '#C2CADF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'xs':         '0 1px 3px rgba(31,44,139,0.06)',
        'sm':         '0 2px 6px rgba(31,44,139,0.08), 0 1px 2px rgba(31,44,139,0.04)',
        'card':       '0 2px 12px rgba(31,44,139,0.07), 0 1px 3px rgba(31,44,139,0.04)',
        'card-hover': '0 8px 28px rgba(31,44,139,0.13), 0 2px 8px rgba(31,44,139,0.06)',
        'card-focus': '0 0 0 3px rgba(46,91,255,0.18)',
        'glass':      '0 8px 32px rgba(31,44,139,0.09)',
        'modal':      '0 24px 64px rgba(31,44,139,0.16), 0 4px 16px rgba(31,44,139,0.08)',
        'nav':        '4px 0 24px rgba(31,44,139,0.07)',
        'glow-blue':  '0 0 24px rgba(46,91,255,0.35)',
        'glow-accent':'0 0 20px rgba(38,184,255,0.35)',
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
      backgroundImage: {
        'brand-gradient':  'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)',
        'accent-gradient': 'linear-gradient(135deg, #2E5BFF 0%, #26B8FF 100%)',
        'success-gradient':'linear-gradient(135deg, #10b981 0%, #6ee7b7 100%)',
        'card-gradient':   'linear-gradient(145deg, #ffffff 0%, #f4f7fc 100%)',
        'hero-gradient':   'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 60%, #26B8FF 100%)',
        'shimmer-gradient':'linear-gradient(90deg, #eef2fa 0%, #dde4f0 50%, #eef2fa 100%)',
      },
    },
  },
  plugins: [],
};
