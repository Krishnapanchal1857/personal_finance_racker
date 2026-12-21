import PropTypes from 'prop-types';
import { AlertTriangle, CheckCircle2, Globe2, OctagonAlert, Pencil, Trash2 } from 'lucide-react';
import Card from '../ui/Card';
import { CATEGORY_COLORS } from '../../utils/categories';
import { formatCurrency } from '../../utils/format';

const STATUS = {
  ok: { label: 'On track', bar: 'bg-brand', pill: 'bg-income/10 text-income-fg', icon: CheckCircle2 },
  warning: { label: 'Approaching limit', bar: 'bg-amber-500', pill: 'bg-amber-500/15 text-amber-800 dark:text-amber-400', icon: AlertTriangle },
  exceeded: { label: 'Over budget', bar: 'bg-expense', pill: 'bg-expense/10 text-expense-fg', icon: OctagonAlert },
};

export default function BudgetCard({ budget: b, currency, onEdit, onDelete }) {
  const fmt = (v) => formatCurrency(v, currency);
  const s = STATUS[b.status];
  const overall = b.category === 'Overall';
  const StatusIcon = s.icon;
  const width = Math.min(b.percentage, 100);

  return (
    <Card className={`min-w-0 p-5 ${overall ? 'lg:col-span-2' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {overall ? (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy text-white dark:bg-raised"><Globe2 size={18} aria-hidden="true" /></span>
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: `${CATEGORY_COLORS[b.category]}22` }}>
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[b.category] }} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate font-bold">{overall ? 'Overall monthly budget' : `${b.category} budget`}</h2>
            <span className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${s.pill}`}>
              <StatusIcon size={12} aria-hidden="true" /> {s.label}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={() => onEdit(b)} aria-label={`Edit ${b.category} budget`} className="grid h-10 w-10 place-items-center rounded-lg md:h-9 md:w-9 text-muted hover:bg-raised hover:text-ink"><Pencil size={16} /></button>
          <button type="button" onClick={() => onDelete(b)} aria-label={`Delete ${b.category} budget`} className="grid h-10 w-10 place-items-center rounded-lg md:h-9 md:w-9 text-muted hover:bg-expense/10 hover:text-expense-fg"><Trash2 size={16} /></button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="min-w-0 break-words text-2xl font-extrabold tracking-tight">{fmt(b.spent)}</p>
        <p className="text-sm text-muted">of {fmt(b.amount)}</p>
      </div>

      <div role="progressbar" aria-label={`${b.category} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)} aria-valuetext={`${b.percentage}% used`} className="mt-3 h-3 overflow-hidden rounded-full bg-raised">
        <div className={`h-full rounded-full transition-[width] duration-500 ${s.bar}`} style={{ width: `${width}%` }} />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{b.percentage}% used</span>
        <span className={b.remaining < 0 ? 'font-semibold text-expense-fg' : 'text-muted'}>
          {b.remaining < 0 ? `${fmt(-b.remaining)} over budget` : `${fmt(b.remaining)} remaining`}
        </span>
      </div>

      {b.status !== 'ok' && (
        <p role="status" className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium ${b.status === 'exceeded' ? 'bg-expense/10 text-expense-fg' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'}`}>
          <StatusIcon size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {b.status === 'exceeded' ? `You've spent ${fmt(-b.remaining)} more than planned this month.` : 'You are close to your limit. Consider slowing down spending in this category.'}
        </p>
      )}
    </Card>
  );
}

BudgetCard.propTypes = {
  budget: PropTypes.shape({
    category: PropTypes.string.isRequired, amount: PropTypes.number.isRequired, spent: PropTypes.number.isRequired,
    remaining: PropTypes.number.isRequired, percentage: PropTypes.number.isRequired, status: PropTypes.oneOf(['ok', 'warning', 'exceeded']).isRequired,
  }).isRequired,
  currency: PropTypes.string.isRequired, onEdit: PropTypes.func.isRequired, onDelete: PropTypes.func.isRequired,
};
