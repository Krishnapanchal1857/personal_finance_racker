import PropTypes from 'prop-types';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { chartColors } from './chartTheme';
import { formatCompactCurrency, formatCurrency, formatDate } from '../../utils/format';

const monthShort = (key) => formatDate(`${key}-01`, 'en-IN', { month: 'short' });
const monthFull = (key) => formatDate(`${key}-01`, 'en-IN', { month: 'long', year: 'numeric' });

export default function MonthlyTrendsChart({ months, currency, isDark }) {
  const colors = chartColors(isDark);
  const fmt = (v) => formatCurrency(v, currency);
  const data = months.map((m) => ({ ...m, label: monthShort(m.month) }));

  return (
    <div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: colors.axis, fontSize: 12 }} tickFormatter={(v) => formatCompactCurrency(v, currency)} />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(100,116,139,0.08)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const m = payload[0].payload;
                return <ChartTooltip title={monthFull(m.month)} rows={[
                  { label: 'Income', value: fmt(m.income), color: colors.income },
                  { label: 'Expenses', value: fmt(m.expense), color: colors.expense },
                  { label: 'Net', value: `${m.net < 0 ? '−' : ''}${fmt(Math.abs(m.net))}` },
                ]} />;
              }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.axis }} />
            <Bar dataKey="income" name="Income" fill={colors.income} radius={[6, 6, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expense" name="Expenses" fill={colors.expense} radius={[6, 6, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Wrapped in a clipped div: a bare sr-only <table> ignores its 1px box and widens the page on small screens. */}
      <div className="sr-only">
      <table>
        <caption>Income and expenses by month</caption>
        <thead><tr><th>Month</th><th>Income</th><th>Expenses</th></tr></thead>
        <tbody>{months.map((m) => <tr key={m.month}><td>{monthFull(m.month)}</td><td>{fmt(m.income)}</td><td>{fmt(m.expense)}</td></tr>)}</tbody>
      </table>
      </div>
    </div>
  );
}

MonthlyTrendsChart.propTypes = {
  months: PropTypes.arrayOf(PropTypes.shape({ month: PropTypes.string, income: PropTypes.number, expense: PropTypes.number, net: PropTypes.number })).isRequired,
  currency: PropTypes.string.isRequired,
  isDark: PropTypes.bool.isRequired,
};
