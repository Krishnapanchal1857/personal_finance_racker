import PropTypes from 'prop-types';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

// `goodWhenDown` flips the colours for metrics where a decrease is good news (expenses).
export default function ChangeBadge({ value, goodWhenDown = false, label }) {
  if (value === null || value === undefined) {
    return <span className="text-xs text-muted">Not enough history to compare yet</span>;
  }
  const flat = value === 0;
  const up = value > 0;
  const good = flat ? null : goodWhenDown ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat ? 'bg-raised text-muted' : good ? 'bg-income/10 text-income-fg' : 'bg-expense/10 text-expense-fg';
  const formatted = `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Math.abs(value))}%`;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
      <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold ${tone}`}>
        <Icon size={13} aria-hidden="true" />
        <span className="sr-only">{flat ? 'No change' : up ? 'Up' : 'Down'}</span>
        {formatted}
      </span>
      {label}
    </span>
  );
}

ChangeBadge.propTypes = { value: PropTypes.number, goodWhenDown: PropTypes.bool, label: PropTypes.string };
