import PropTypes from 'prop-types';
import { TrendingDown, TrendingUp } from 'lucide-react';
import Card from '../ui/Card';
import { CATEGORY_COLORS } from '../../utils/categories';
import { formatCurrency, formatDate } from '../../utils/format';

const monthLabel = (key) => formatDate(`${key}-01`, 'en-IN', { month: 'long', year: 'numeric' });

function Figure({ label, value, tone }) {
  return (
    <div className="flex items-baseline justify-between gap-3 sm:block">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`text-lg font-extrabold sm:mt-1 sm:truncate ${tone}`}>{value}</p>
    </div>
  );
}
Figure.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.string.isRequired, tone: PropTypes.string };

export default function OverviewCard({ summary, currency }) {
  const { thisMonth: m, lastMonth: last, changes, topExpenseCategory: top } = summary;
  const fmt = (v) => formatCurrency(v, currency);
  const max = Math.max(m.income, m.expense, 1);
  const net = m.net;
  const spendingDown = changes.expense !== null && changes.expense < 0;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold">Financial overview</h2>
        <p className="text-sm text-muted">{monthLabel(summary.month)}</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Figure label="Monthly income" value={fmt(m.income)} tone="text-income-fg" />
        <Figure label="Monthly expenses" value={fmt(m.expense)} tone="text-expense-fg" />
        <Figure label="Net balance" value={`${net < 0 ? '−' : ''}${fmt(Math.abs(net))}`} tone={net < 0 ? 'text-expense-fg' : 'text-ink'} />
      </div>

      <div className="mt-6" role="img" aria-label={`Income ${fmt(m.income)} versus expenses ${fmt(m.expense)} this month`}>
        <p className="mb-2 text-xs font-semibold text-muted">Income vs expenses</p>
        {[['Income', m.income, 'bg-income'], ['Expenses', m.expense, 'bg-expense']].map(([label, value, color]) => (
          <div key={label} className="mb-2.5 flex items-center gap-3 last:mb-0">
            <span className="w-16 shrink-0 text-xs text-muted">{label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-raised">
              <div className={`h-full rounded-full transition-[width] duration-500 ${color}`} style={{ width: `${(value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl bg-raised p-4 text-sm">
        <p className="mb-1 text-xs font-semibold text-muted">Spending trend</p>
        {m.transactions === 0 && last.transactions === 0 ? (
          <p className="text-muted">Nothing recorded this month or last month yet.</p>
        ) : (
          <div className="space-y-1.5">
            {changes.expense === null ? (
              <p>No spending recorded last month to compare with.</p>
            ) : (
              <p className="flex items-center gap-2">
                {spendingDown ? <TrendingDown size={16} className="text-income-fg" aria-hidden="true" /> : <TrendingUp size={16} className={changes.expense === 0 ? 'text-muted' : 'text-expense-fg'} aria-hidden="true" />}
                {changes.expense === 0
                  ? 'Spending is the same as last month.'
                  : `Spending is ${spendingDown ? 'down' : 'up'} ${Math.abs(changes.expense)}% vs ${monthLabel(summary.previousMonth)} (${fmt(last.expense)}).`}
              </p>
            )}
            {top && (
              <p className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[top.category] }} aria-hidden="true" />
                Biggest category: <strong>{top.category}</strong> ({fmt(top.amount)})
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

OverviewCard.propTypes = {
  currency: PropTypes.string.isRequired,
  summary: PropTypes.shape({
    month: PropTypes.string.isRequired,
    previousMonth: PropTypes.string.isRequired,
    thisMonth: PropTypes.object.isRequired,
    lastMonth: PropTypes.object.isRequired,
    changes: PropTypes.object.isRequired,
    topExpenseCategory: PropTypes.shape({ category: PropTypes.string, amount: PropTypes.number }),
  }).isRequired,
};
