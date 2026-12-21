import PropTypes from 'prop-types';
import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { CATEGORY_COLORS } from '../../utils/categories';
import { formatCurrency } from '../../utils/format';
import { chartColors } from './chartTheme';

const RADIAN = Math.PI / 180;

// Percentage inside each slice, hidden on slivers that are too small to hold text.
function SliceLabel({ cx, cy, midAngle, innerRadius, outerRadius, payload }) {
  if (!payload || payload.percentage < 5) return null;
  const r = innerRadius + (outerRadius - innerRadius) / 2;
  return (
    <text x={cx + r * Math.cos(-midAngle * RADIAN)} y={cy + r * Math.sin(-midAngle * RADIAN)} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} style={{ pointerEvents: 'none' }}>
      {`${payload.percentage}%`}
    </text>
  );
}
SliceLabel.propTypes = {
  cx: PropTypes.number, cy: PropTypes.number, midAngle: PropTypes.number, innerRadius: PropTypes.number, outerRadius: PropTypes.number,
  payload: PropTypes.shape({ percentage: PropTypes.number }),
};

export default function CategoryPieChart({ categories, total, currency, isDark }) {
  const data = categories.map((c) => ({ name: c.category, value: c.amount, percentage: c.percentage, fill: CATEGORY_COLORS[c.category] || '#94A3B8' }));
  const colors = chartColors(isDark);
  const fmt = (v) => formatCurrency(v, currency);

  return (
    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="92%" paddingAngle={data.length > 1 ? 2 : 0} stroke={colors.tooltipBg} strokeWidth={2} label={SliceLabel} labelLine={false} minAngle={3} isAnimationActive={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload;
                return <ChartTooltip title={p.name} rows={[{ label: 'Spent', value: fmt(p.value), color: p.fill }, { label: 'Share', value: `${p.percentage}%` }]} />;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xs font-semibold text-muted">Total spent</p>
            <p className="max-w-[9rem] truncate text-lg font-extrabold">{fmt(total)}</p>
          </div>
        </div>
      </div>

      <ul className="space-y-2.5" aria-label="Spending by category">
        {categories.map((c) => (
          <li key={c.category} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[c.category] || '#94A3B8' }} aria-hidden="true" />
              <span className="truncate font-semibold">{c.category}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="font-bold">{fmt(c.amount)}</span>
              <span className="ml-2 inline-block w-12 text-xs text-muted">{c.percentage}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

CategoryPieChart.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.shape({ category: PropTypes.string, amount: PropTypes.number, percentage: PropTypes.number })).isRequired,
  total: PropTypes.number.isRequired,
  currency: PropTypes.string.isRequired,
  isDark: PropTypes.bool.isRequired,
};
