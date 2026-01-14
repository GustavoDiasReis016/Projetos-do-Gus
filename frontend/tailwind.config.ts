import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'Segoe UI', 'sans-serif']
      },
      colors: {
        bg: {
          950: '#050712',
          900: '#070A18'
        }
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.06), 0 10px 35px rgba(0,0,0,0.55), 0 0 80px rgba(124,58,237,0.18)'
      },
      backgroundImage: {
        'radial-premium':
          'radial-gradient(1200px 600px at 10% 10%, rgba(124,58,237,.35), transparent 55%), radial-gradient(900px 500px at 90% 15%, rgba(59,130,246,.28), transparent 55%), radial-gradient(900px 600px at 55% 100%, rgba(236,72,153,.22), transparent 55%)'
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' }
        }
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        shimmer: 'shimmer 10s ease-in-out infinite'
      }
    }
  },
  plugins: []
} satisfies Config;
