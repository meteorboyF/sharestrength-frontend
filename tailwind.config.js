/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#6D28D9',
                    light: '#8B5CF6',
                    dark: '#5B21B6',
                    50: '#F5F3FF',
                    100: '#EDE9FE',
                    200: '#DDD6FE',
                },
                secondary: {
                    DEFAULT: '#10B981',
                    light: '#34D399',
                    dark: '#059669',
                },
                neutral: {
                    light: '#F3F4F6',
                    medium: '#6B7280',
                    dark: '#374151',
                    darkest: '#111827',
                },
                canvas: '#F7F6FB',
            },
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            boxShadow: {
                soft: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)',
                card: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.08)',
                lift: '0 12px 32px -8px rgba(76,29,149,.18)',
                glow: '0 8px 24px -6px rgba(109,40,217,.45)',
            },
            keyframes: {
                'toast-in': { from: { opacity: 0, transform: 'translateY(8px) scale(.98)' }, to: { opacity: 1, transform: 'none' } },
                'scale-in': { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'none' } },
                shimmer: { '100%': { transform: 'translateX(100%)' } },
            },
            animation: {
                'toast-in': 'toast-in .25s ease-out',
                'scale-in': 'scale-in .18s ease-out',
                shimmer: 'shimmer 1.4s infinite',
            },
        },
    },
    plugins: [],
}
