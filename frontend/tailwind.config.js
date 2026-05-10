export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      animation: {
        'float-glow': 'floatGlow 14s ease-in-out infinite',
        'shimmer-slow': 'shimmerSlow 22s linear infinite',
        fadeUp: 'fadeUp 0.5s ease-out forwards',
      },
      keyframes: {
        floatGlow: {
          '0%, 100%': { transform: 'translate(0,0) scale(1)', opacity: '0.35' },
          '50%': { transform: 'translate(20px,-12px) scale(1.05)', opacity: '0.55' },
        },
        shimmerSlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(139,92,246,0.35)',
      },
    },
  },
  plugins: [],
}
