import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { CATEGORY_COLORS } from '../../utils/categories';
import { formatCurrency, formatDate } from '../../utils/format';

const GRID = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] md:items-center md:gap-x-4';

export function TransactionRow({ transaction: t, currency, onDelete, showActions = true }) {
  const isIncome = t.type === 'income';
  const TypeIcon = isIncome ? ArrowUpRight : ArrowDownRight;
  return (
    <li className={`${GRID} px-4 py-3.5 sm:px-5`}>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{t.title}</p>
        {t.description && <p className="truncate text-xs text-muted">{t.description}</p>}
      </div>
      <p className={`order-2 text-right text-sm font-bold md:order-5 ${isIncome ? 'text-income-fg' : 'text-expense-fg'}`}>
        {isIncome ? '+' : '−'}{formatCurrency(t.amount, currency)}
      </p>
      <div className="order-3 col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted md:contents">
        <span className="flex items-center gap-1.5 md:order-2 md:text-sm">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[t.category] }} aria-hidden="true" />
          {t.category}
        </span>
        <time dateTime={t.date.slice(0, 10)} className="md:order-3 md:text-sm">{formatDate(t.date)}</time>
        <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 font-semibold md:order-4 ${isIncome ? 'bg-income/10 text-income-fg' : 'bg-expense/10 text-expense-fg'}`}>
          <TypeIcon size={12} aria-hidden="true" />
          {isIncome ? 'Income' : 'Expense'}
        </span>
      </div>
      {showActions && (
        <div className="order-4 col-span-2 flex justify-end gap-1 md:order-6 md:col-span-1">
          <Link to={`/transactions/${t._id}/edit`} aria-label={`Edit ${t.title}`} className="grid h-10 w-10 place-items-center rounded-lg md:h-9 md:w-9 text-muted transition-colors hover:bg-raised hover:text-ink">
            <Pencil size={16} />
          </Link>
          <button type="button" onClick={() => onDelete(t)} aria-label={`Delete ${t.title}`} className="grid h-10 w-10 place-items-center rounded-lg md:h-9 md:w-9 text-muted transition-colors hover:bg-expense/10 hover:text-expense-fg">
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </li>
  );
}

const transactionShape = PropTypes.shape({
  _id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  amount: PropTypes.number.isRequired,
  type: PropTypes.oneOf(['income', 'expense']).isRequired,
  category: PropTypes.string.isRequired,
  date: PropTypes.string.isRequired,
});

TransactionRow.propTypes = {
  transaction: transactionShape.isRequired,
  currency: PropTypes.string.isRequired,
  onDelete: PropTypes.func,
  showActions: PropTypes.bool,
};

export default function TransactionList({ transactions, currency, onDelete }) {
  return (
    <div>
      <div className={`${GRID} hidden border-b border-line px-5 py-3 text-xs font-semibold text-muted md:grid`} aria-hidden="true">
        <span>Title</span><span>Category</span><span>Date</span><span>Type</span><span className="text-right">Amount</span><span className="w-[76px]" />
      </div>
      <ul className="divide-y divide-line">
        {transactions.map((t) => (
          <TransactionRow key={t._id} transaction={t} currency={currency} onDelete={onDelete} />
        ))}
      </ul>
    </div>
  );
}

TransactionList.propTypes = {
  transactions: PropTypes.arrayOf(transactionShape).isRequired,
  currency: PropTypes.string.isRequired,
  onDelete: PropTypes.func.isRequired,
};
