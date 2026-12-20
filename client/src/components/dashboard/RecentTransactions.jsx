import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { ArrowRight, ReceiptText } from 'lucide-react';
import Card from '../ui/Card';
import { TransactionRow } from '../transactions/TransactionList';

export default function RecentTransactions({ transactions, currency, onDelete }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-base font-bold">Recent transactions</h2>
        <Link to="/transactions" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-dark hover:underline dark:text-brand">
          View all <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center border-t border-line px-6 py-12 text-center">
          <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand-dark dark:text-brand"><ReceiptText size={20} aria-hidden="true" /></span>
          <p className="font-bold">No transactions yet</p>
          <p className="mt-1 max-w-xs text-sm text-muted">Add your first income or expense to see your balance and trends.</p>
          <Link to="/transactions/new" className="mt-4 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Add transaction</Link>
        </div>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {transactions.map((t) => <TransactionRow key={t._id} transaction={t} currency={currency} onDelete={onDelete} />)}
        </ul>
      )}
    </Card>
  );
}

RecentTransactions.propTypes = {
  transactions: PropTypes.array.isRequired,
  currency: PropTypes.string.isRequired,
  onDelete: PropTypes.func.isRequired,
};
