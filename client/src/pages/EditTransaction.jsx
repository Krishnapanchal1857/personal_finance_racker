import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { SearchX } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import Card from '../components/ui/Card';
import TransactionForm from '../components/transactions/TransactionForm';
import { getTransaction, updateTransaction } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import { notifyBudgetAlerts } from '../utils/budgetAlerts';
import { useAuth } from '../context/AuthContext';

export default function EditTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'loading', transaction: null, message: '' });

  useEffect(() => {
    const controller = new AbortController();
    getTransaction(id, controller.signal)
      .then((transaction) => setState({ status: 'ready', transaction, message: '' }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        const missing = error.response?.status === 404 || error.response?.status === 400;
        setState({ status: missing ? 'missing' : 'error', transaction: null, message: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [id]);

  const onSubmit = async (payload) => {
    const { budgetAlerts } = await updateTransaction(id, payload);
    toast.success('Transaction updated.');
    notifyBudgetAlerts(budgetAlerts, user.currency);
    navigate('/transactions');
  };

  const back = <Link to="/transactions" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Back to transactions</Link>;

  return (
    <>
      <PageHeader title="Edit transaction" subtitle="Update the details and save." />
      {state.status === 'loading' && (
        <Card className="max-w-2xl space-y-4 p-7" aria-busy="true">
          <Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-24" />
        </Card>
      )}
      {state.status === 'missing' && <EmptyState icon={SearchX} title="Transaction not found" description="It may have been deleted, or it doesn't belong to your account." action={back} />}
      {state.status === 'error' && <EmptyState icon={SearchX} title="Couldn't load this transaction" description={state.message} action={back} />}
      {state.status === 'ready' && (
        <TransactionForm transaction={state.transaction} submitLabel="Save changes" onSubmit={onSubmit} onCancel={() => navigate('/transactions')} />
      )}
    </>
  );
}
