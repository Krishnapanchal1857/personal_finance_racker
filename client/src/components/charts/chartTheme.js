// Recharts draws SVG attributes, so theme colours are passed as concrete values.
export const chartColors = (isDark) => ({
  grid: isDark ? '#273448' : '#E2E8F0',
  axis: isDark ? '#94A3B8' : '#64748B',
  income: '#10B981',
  expense: '#EF4444',
  line: isDark ? '#34D399' : '#059669',
  tooltipBg: isDark ? '#101828' : '#FFFFFF',
  tooltipBorder: isDark ? '#273448' : '#E2E8F0',
  text: isDark ? '#F1F5F9' : '#101828',
});
