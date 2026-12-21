const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#101828', 800: '#1D2939', 700: '#344054' },
        brand: { DEFAULT: '#10B981', dark: '#059669', light: '#34D399', soft: token('brand-soft'), fg: token('brand-fg') },
        income: { DEFAULT: '#10B981', fg: token('income-fg') },
        expense: { DEFAULT: '#EF4444', fg: token('expense-fg') },
        canvas: token('canvas'),
        surface: token('surface'),
        raised: token('raised'),
        line: token('line'),
        ink: token('ink'),
        muted: token('muted'),
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      boxShadow: {
        card: '0 1px 2px rgb(16 24 40 / 0.04), 0 1px 3px rgb(16 24 40 / 0.06)',
        pop: '0 12px 32px -8px rgb(16 24 40 / 0.25)',
      },
    },
  },
  plugins: [],
};
