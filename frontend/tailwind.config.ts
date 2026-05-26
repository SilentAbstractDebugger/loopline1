import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/hooks/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#0D1117',
          panel: '#161B22',
          elevated: '#1C2230',
        },
        edge: {
          DEFAULT: '#30363D',
          subtle: '#21262D',
        },
        accent: {
          DEFAULT: '#8A2BE2',
          bright: '#A855F7',
        },
        track: {
          kick: '#F85149',
          snare: '#D29922',
          hat: '#3FB950',
          open: '#00D2FF',
          clap: '#FF007F',
          tom: '#8A2BE2',
          perc: '#A78BFA',
          cymbal: '#FBBF24',
        },
        mute: {
          DEFAULT: '#8B949E',
          high: '#C9D1D9',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.18s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
