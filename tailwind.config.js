/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        vantage: {
          bg: '#0b0f19',
          grid: '#161e2e',
          bezel: '#111827',
          panel: '#0f172a',
          compute: '#3b82f6',
          storage: '#f59e0b',
          network: '#10b981',
          backup: '#06b6d4',
          identity: '#a855f7',
          fault: '#ef4444',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
