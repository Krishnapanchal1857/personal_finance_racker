import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, OctagonAlert, PiggyBank, Plus, TriangleAlert } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import BudgetCard from '../components/budgets/BudgetCard';
import BudgetFormDialog from '../components/budgets/BudgetFormDialog';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { createBudget, deleteBudget, getBudgets, updateBudget } from '../services/budgetService';
import { notifyError } from '../utils/notify';
import { formatCurrency, formatDate } from '../utils/format';

const pad = (n) => String(n).padStart(2, '0');

export default function Budgets() {
  const { user } = useAuth();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [dialog, setDialog] = useState({ open: false, budget: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data, status, message, refreshing, retry } = useFetch((signal) => getBudgets(period, signal), [period]);

  const shiftMonth = (delta) =>
    setPeriod(({ month, year }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { month: d.getMonth() + 1, year: d.getFullYear() };
    });
  const isCurrent = period.month === now.getMonth() + 1 && period.year === now.getFullYear();
  const monthLabel = formatDate(`${period.year}-${pad(period.month)}-01`, 'en-IN', { month: 'long', year: 'numeric' });

  const closeForm = useCallback(() => setDialog({ open: false, budget: null }), [setDialog]);
  const closeDelete = useCallback(() => setToDelete(null), [setToDelete]);

  const save = async (payload) => {
    if (dialog.budget) await updateBudget(dialog.budget._id, payload);
    else await createBudget(payload);
    toast.success(dialog.budget ? 'Budget updated.' : 'Budget created.');
    closeForm();
    retry();
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteBudget(toDelete._id);
      toast.success('Budget deleted.');
      setToDelete(null);
      retry();
    } catch (error) {
      notifyError(error);
    } finally {
      setDeleting(false);
    }
  };

  const budgets = data?.budgets ?? [];
  const exceeded = budgets.filter((b) => b.status === 'exceeded');
  const taken = budgets.map((b) => b.category);
  const allBudgeted = taken.length >= 11;

  return (
    <>
      <PageHeader
        title="Budgets"
        subtitle="Set limits and track spending by category."
        actions={<Button onClick={() => setDialog({ open: true, budget: null })} disabled={status !== 'ready' || allBudgeted}><Plus size={17} aria-hidden="true" /> Set budget</Button>}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface hover:bg-raised"><ChevronLeft size={18} /></button>
          <p className="min-w-40 text-center text-base font-bold" aria-live="polite">{monthLabel}</p>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface hover:bg-raised"><ChevronRight size={18} /></button>
        </div>
        {!isCurrent && <Button variant="ghost" onClick={() => setPeriod({ month: now.getMonth() + 1, year: now.getFullYear() })}>Back to this month</Button>}
        {data && <p className="text-sm text-muted">Spent this month: <strong className="text-ink">{formatCurrency(data.totalSpent, user.currency)}</strong></p>}
      </div>

      {status === 'loading' && !refreshing && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading budgets">
          {[0, 1, 2].map((i) => <Card key={i} className={`space-y-4 p-5 ${i === 0 ? 'lg:col-span-2' : ''}`}><Skeleton className="h-9 w-1/2" /><Skeleton className="h-8 w-1/3" /><Skeleton className="h-3" /></Card>)}
        </div>
      )}

      {status === 'error' && <EmptyState icon={TriangleAlert} title="Couldn't load budgets" description={message} action={<Button onClick={retry}>Try again</Button>} />}

      {status === 'ready' && budgets.length === 0 && (
        <EmptyState icon={PiggyBank} title={`No budgets for ${monthLabel}`} description="Set an overall monthly limit or a budget for a category such as Food, and we'll track your spending against it."
          action={<Button onClick={() => setDialog({ open: true, budget: null })}><Plus size={17} aria-hidden="true" /> Set your first budget</Button>} />
      )}

      {budgets.length > 0 && status !== 'error' && (
        <div className={`transition-opacity ${refreshing ? 'opacity-60' : ''}`} aria-busy={refreshing}>
          {exceeded.length > 0 && (
            <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm font-semibold text-expense-fg">
              <OctagonAlert size={18} aria-hidden="true" />
              {exceeded.length === 1 ? '1 budget is' : `${exceeded.length} budgets are`} over the limit for {monthLabel}: {exceeded.map((b) => b.category).join(', ')}.
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {budgets.map((b) => (
              <BudgetCard key={b._id} budget={b} currency={user.currency} onEdit={(budget) => setDialog({ open: true, budget })} onDelete={setToDelete} />
            ))}
          </div>
        </div>
      )}

      <BudgetFormDialog open={dialog.open} budget={dialog.budget} month={period.month} year={period.year} takenCategories={taken} currency={user.currency} onSubmit={save} onClose={closeForm} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this budget?"
        message={toDelete ? `Your ${toDelete.category === 'Overall' ? 'overall' : toDelete.category} budget for ${monthLabel} will be removed. Your transactions are not affected.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      />
    </>
  );
}
