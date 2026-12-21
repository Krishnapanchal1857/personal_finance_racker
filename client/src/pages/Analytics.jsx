import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import ChartCard from '../components/charts/ChartCard';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import MonthlyTrendsChart from '../components/charts/MonthlyTrendsChart';
import BalanceTrendChart from '../components/charts/BalanceTrendChart';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getBalanceTrends, getCategoryExpenses, getMonthlyTrends } from '../services/analyticsService';
import { todayInputValue } from '../utils/format';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// First / last day of the month `offset` months from the current local month.
const monthStartOffset = (offset) => { const n = new Date(); return ymd(new Date(n.getFullYear(), n.getMonth() + offset, 1)); };
const monthEndOffset = (offset) => { const n = new Date(); return ymd(new Date(n.getFullYear(), n.getMonth() + offset + 1, 0)); };

const PERIODS = [
  { id: 'this', label: 'This month', range: () => ({ from: monthStartOffset(0), to: monthEndOffset(0) }) },
  { id: 'last', label: 'Last month', range: () => ({ from: monthStartOffset(-1), to: monthEndOffset(-1) }) },
  { id: 'three', label: 'Last 3 months', range: () => ({ from: monthStartOffset(-2), to: monthEndOffset(0) }) },
  { id: 'all', label: 'All time', range: () => ({}) },
];

function PeriodTabs({ value, onChange }) {
  return (
    <div role="group" aria-label="Period" className="flex flex-wrap gap-1 rounded-xl border border-line bg-raised p-1">
      {PERIODS.map((p) => (
        <button key={p.id} type="button" aria-pressed={value === p.id} onClick={() => onChange(p.id)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${value === p.id ? 'bg-surface shadow-card' : 'text-muted hover:text-ink'}`}>
          {p.label}
        </button>
      ))}
    </div>
  );
}
PeriodTabs.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

export default function Analytics() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [period, setPeriod] = useState('this');
  const today = todayInputValue();

  const categoryParams = useMemo(() => PERIODS.find((p) => p.id === period).range(), [period]);
  const balanceParams = useMemo(() => ({ from: monthStartOffset(-5), to: today }), [today]);

  const categories = useFetch((signal) => getCategoryExpenses(categoryParams, signal), [categoryParams]);
  const trends = useFetch((signal) => getMonthlyTrends({ months: 6, month: today.slice(0, 7) }, signal), [today]);
  const balance = useFetch((signal) => getBalanceTrends(balanceParams, signal), [balanceParams]);

  const trendsEmpty = trends.data && trends.data.months.every((m) => m.income === 0 && m.expense === 0);

  return (
    <>
      <PageHeader title="Analytics" subtitle="See where your money goes over time." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          className="xl:col-span-2"
          title="Spending by category"
          subtitle="Expenses only, based on your recorded transactions."
          controls={<PeriodTabs value={period} onChange={setPeriod} />}
          status={categories.status} refreshing={categories.refreshing} message={categories.message} onRetry={categories.retry}
          empty={categories.status === 'ready' && categories.data.categories.length === 0}
          emptyTitle="No expenses in this period" emptyText="Add expense transactions, or choose a longer period, to see how your spending is split."
        >
          {categories.data && <CategoryPieChart categories={categories.data.categories} total={categories.data.total} currency={user.currency} isDark={isDark} />}
        </ChartCard>

        <ChartCard
          title="Monthly income vs expenses" subtitle="The last six months."
          status={trends.status} refreshing={trends.refreshing} message={trends.message} onRetry={trends.retry}
          empty={Boolean(trendsEmpty)} emptyTitle="No activity in the last six months" emptyText="Once you record income and expenses, monthly comparisons will appear here."
        >
          {trends.data && <MonthlyTrendsChart months={trends.data.months} currency={user.currency} isDark={isDark} />}
        </ChartCard>

        <ChartCard
          title="Balance trend" subtitle="Running balance over the last six months."
          status={balance.status} refreshing={balance.refreshing} message={balance.message} onRetry={balance.retry}
          empty={balance.status === 'ready' && !balance.data.hasData} emptyTitle="No balance history yet" emptyText="Your balance line will build up as you add transactions."
        >
          {balance.data && <BalanceTrendChart points={balance.data.points} openingBalance={balance.data.openingBalance} closingBalance={balance.data.closingBalance} currency={user.currency} isDark={isDark} />}
        </ChartCard>
      </div>
    </>
  );
}
