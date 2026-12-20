import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/ui/PageHeader';
import TransactionForm from '../components/transactions/TransactionForm';
import { createTransaction } from '../services/transactionService';
import { notifyBudgetAlerts } from '../utils/budgetAlerts';
import { useAuth } from '../context/AuthContext';

export default function AddTransaction() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const onSubmit = async (payload) => {
    const { budgetAlerts } = await createTransaction(payload);
    toast.success('Transaction added.');
    notifyBudgetAlerts(budgetAlerts, user.currency);
    navigate('/transactions');
  };

  return (
    <>
      <PageHeader title="Add transaction" subtitle="Record income or an expense." />
      <TransactionForm submitLabel="Add transaction" onSubmit={onSubmit} onCancel={() => navigate(-1)} />
    </>
  );
}
