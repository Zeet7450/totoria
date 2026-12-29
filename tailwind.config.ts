import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas-rgb) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        subtle: 'rgb(var(--bg-subtle-rgb) / <alpha-value>)',
        border: {
          DEFAULT: 'rgb(var(--border-default-rgb) / <alpha-value>)',
          strong: 'rgb(var(--border-strong-rgb) / <alpha-value>)',
        },
        ink: {
          primary: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        },
        ingub: {
          organik: {
            DEFAULT: 'rgb(var(--ingub-organik-rgb) / <alpha-value>)',
            tint: 'rgb(var(--ingub-organik-tint-rgb) / <alpha-value>)',
            border: 'rgb(var(--ingub-organik-border-rgb) / <alpha-value>)',
            hover: 'rgb(var(--ingub-organik-hover-rgb) / <alpha-value>)',
          },
          anorganik: {
            DEFAULT: 'rgb(var(--ingub-anorganik-rgb) / <alpha-value>)',
            tint: 'rgb(var(--ingub-anorganik-tint-rgb) / <alpha-value>)',
            border: 'rgb(var(--ingub-anorganik-border-rgb) / <alpha-value>)',
            ink: 'rgb(var(--ingub-anorganik-ink-rgb) / <alpha-value>)',
          },
          b3: {
            DEFAULT: 'rgb(var(--ingub-b3-rgb) / <alpha-value>)',
            tint: 'rgb(var(--ingub-b3-tint-rgb) / <alpha-value>)',
            border: 'rgb(var(--ingub-b3-border-rgb) / <alpha-value>)',
            hover: 'rgb(var(--ingub-b3-hover-rgb) / <alpha-value>)',
          },
          residu: {
            DEFAULT: 'rgb(var(--ingub-residu-rgb) / <alpha-value>)',
            tint: 'rgb(var(--ingub-residu-tint-rgb) / <alpha-value>)',
            border: 'rgb(var(--ingub-residu-border-rgb) / <alpha-value>)',
          },
        },
        canal: {
          DEFAULT: 'rgb(var(--canal-blue-rgb) / <alpha-value>)',
          tint: 'rgb(var(--canal-blue-tint-rgb) / <alpha-value>)',
          border: 'rgb(var(--canal-blue-border-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
        tag: '6px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        floating:
          '0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04)',
      },
      transitionTimingFunction: {
        civic: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
