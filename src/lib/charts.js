import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip, Legend, ArcElement } from 'chart.js';

// One-time Chart.js registration + defaults that match the app's design tokens.
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip, Legend, ArcElement);
ChartJS.defaults.font.family = 'Inter, ui-sans-serif, system-ui, sans-serif';
ChartJS.defaults.color = '#6B7280';
ChartJS.defaults.plugins.tooltip.backgroundColor = '#111827';
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 10;
ChartJS.defaults.plugins.tooltip.titleFont = { weight: '600' };

export const PALETTE = ['#6D28D9', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#14B8A6'];

export const barGradient = (ctx) => {
    const { chart } = ctx;
    const { ctx: c, chartArea } = chart;
    if (!chartArea) return '#8B5CF6';
    const g = c.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
    g.addColorStop(0, 'rgba(139,92,246,.55)');
    g.addColorStop(1, '#6D28D9');
    return g;
};

export const moneyAxis = {
    y: { beginAtZero: true, border: { display: false }, grid: { color: '#F1F5F9' }, ticks: { callback: (v) => '$' + v } },
    x: { border: { display: false }, grid: { display: false } },
};
