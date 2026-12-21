import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { PiggyBank, TrendingDown, TrendingUp, TriangleAlert, Wallet } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatCard from '../components/dashboard/StatCard';
import ChangeBadge from '../components/dashboard/ChangeBadge';
import OverviewCard from '../components/dashboard/OverviewCard';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import { useAuth } from '../context/AuthContext';
import { getSummary } from '../services/analyticsService';
import { deleteTransaction, listTransactions } from '../services/transactionService';
import { notifyError } from '../utils/notify';
import { getErrorMessage } from '../services/api';
import { formatCurrency, todayInputValue } from '../utils/format';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="space-y-3 p-5"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-8 w-3/4" /><Skeleton className="h-4 w-2/3" /></Card>
        ))}
      </div>
      <Card className="space-y-4 p-6"><Skeleton className="h-5 w-40" /><Skeleton className="h-16" /><Skeleton className="h-10" /></Card>
      <Card className="space-y-3 p-6">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-8" />)}</Card>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const month = useMemo(() => todayInputValue().slice(0, 7), []);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ key: null, status: 'loading', summary: null, recent: [], message: '' });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestKey = `${month}:${reload}`;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getSummary(month, controller.signal), listTransactions({ limit: 5, sort: 'newest' }, controller.signal)])
      .then(([summary, list]) => setState({ key: requestKey, status: 'ready', summary, recent: list.items, message: '' }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, status: 'error', summary: null, recent: [], message: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [month, requestKey]);

  const closeDialog = useCallback(() => setToDelete(null), []);
  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteTransaction(toDelete._id);
      toast.success('Transaction deleted.');
      setToDelete(null);
      setReload((n) => n + 1); // refetch so every figure reflects the deletion
    } catch (error) {
      notifyError(error);
    } finally {
      setDeleting(false);
    }
  };

  const stale = state.key !== requestKey;
  const { summary, recent } = state;
  const fmt = (v) => formatCurrency(v, user.currency);
  const firstName = user.name.split(' ')[0];

  let body;
  if (state.status === 'error' && !stale) {
    body = <EmptyState icon={TriangleAlert} title="Couldn't load your dashboard" description={state.message} action={<Button onClick={() => setReload((n) => n + 1)}>Try again</Button>} />;
  } else if (!summary) {
    body = <DashboardSkeleton />;
  } else {
    const { totals, changes, thisMonth, savingsRate } = summary;
    body = (
      <div className={`space-y-5 transition-opacity ${stale ? 'opacity-60' : ''}`} aria-busy={stale}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total balance" value={fmt(totals.balance)} icon={Wallet} tone="navy">
            <ChangeBadge value={changes.balance} label="vs end of last month" />
          </StatCard>
          <StatCard title="Total income" value={fmt(totals.income)} icon={TrendingUp} tone="income">
            <p className="text-xs text-muted">This month: {fmt(thisMonth.income)}</p>
            <ChangeBadge value={changes.income} label="vs last month" />
          </StatCard>
          <StatCard title="Total expenses" value={fmt(totals.expense)} icon={TrendingDown} tone="expense">
            <p className="text-xs text-muted">This month: {fmt(thisMonth.expense)}</p>
            <ChangeBadge value={changes.expense} goodWhenDown label="vs last month" />
          </StatCard>
          <StatCard title="Savings" value={fmt(totals.savings)} icon={PiggyBank} tone="brand">
            <p className="text-xs text-muted">{savingsRate === null ? 'Add income to see your savings rate' : `${savingsRate}% of income saved`}</p>
            <ChangeBadge value={changes.savings} label="this month vs last" />
          </StatCard>
        </div>
        <OverviewCard summary={summary} currency={user.currency} />
        <RecentTransactions transactions={recent} currency={user.currency} onDelete={setToDelete} />
      </div>
    );
  }

  return (
    <>
      <PageHeader title={`${greeting()}, ${firstName}`} subtitle="Your balance, income and spending at a glance." />
      {body}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this transaction?"
        message={toDelete ? `"${toDelete.title}" will be permanently removed. This can't be undone.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={closeDialog}
      />
    </>
  );
}
