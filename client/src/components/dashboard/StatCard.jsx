import PropTypes from 'prop-types';
import Card from '../ui/Card';

export default function StatCard({ title, value, icon: Icon, tone = 'brand', children }) {
  const tones = {
    brand: 'bg-brand-soft text-brand-dark dark:text-brand',
    income: 'bg-income/10 text-income',
    expense: 'bg-expense/10 text-expense',
    navy: 'bg-navy text-white dark:bg-raised',
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-muted">{title}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 truncate text-2xl font-extrabold tracking-tight">{value}</p>
      <div className="mt-2 space-y-1">{children}</div>
    </Card>
  );
}

StatCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  icon: PropTypes.elementType.isRequired,
  tone: PropTypes.oneOf(['brand', 'income', 'expense', 'navy']),
  children: PropTypes.node,
};
