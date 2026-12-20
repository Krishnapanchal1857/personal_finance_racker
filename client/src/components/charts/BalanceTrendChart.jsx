import PropTypes from 'prop-types';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { chartColors } from './chartTheme';
import { formatCompactCurrency, formatCurrency, formatDate } from '../../utils/format';

const shortDay = (d) => formatDate(d, 'en-IN', { day: 'numeric', month: 'short' });

export default function BalanceTrendChart({ points, openingBalance, closingBalance, currency, isDark }) {
  const colors = chartColors(isDark);
  const fmt = (v) => `${v < 0 ? '−' : ''}${formatCurrency(Math.abs(v), currency)}`;
  const hasNegative = points.some((p) => p.balance < 0);
  const gradientId = 'balanceFill';

  return (
    <div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors.line} stopOpacity={0.35} />
                <stop offset="100%" stopColor={colors.line} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 12 }} tickFormatter={shortDay} minTickGap={48} interval="preserveStartEnd" />
            <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: colors.axis, fontSize: 12 }} tickFormatter={(v) => formatCompactCurrency(v, currency)} />
            {hasNegative && <ReferenceLine y={0} stroke={colors.axis} strokeDasharray="4 4" />}
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload;
                const rows = [{ label: 'Balance', value: fmt(p.balance), color: colors.line }];
                if (p.income) rows.push({ label: 'Income that day', value: fmt(p.income), color: colors.income });
                if (p.expense) rows.push({ label: 'Expenses that day', value: fmt(p.expense), color: colors.expense });
                return <ChartTooltip title={formatDate(p.date)} rows={rows} />;
              }}
            />
            <Area type="monotone" dataKey="balance" stroke={colors.line} strokeWidth={2.5} fill={`url(#${gradientId})`} dot={false} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">
        Balance moved from {fmt(openingBalance)} before {shortDay(points[0].date)} to {fmt(closingBalance)} on {shortDay(points[points.length - 1].date)}.
      </p>
    </div>
  );
}

BalanceTrendChart.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({ date: PropTypes.string, balance: PropTypes.number })).isRequired,
  openingBalance: PropTypes.number.isRequired,
  closingBalance: PropTypes.number.isRequired,
  currency: PropTypes.string.isRequired,
  isDark: PropTypes.bool.isRequired,
};
