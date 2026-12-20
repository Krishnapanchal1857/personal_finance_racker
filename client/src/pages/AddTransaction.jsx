import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/ui/PageHeader';
import TransactionForm from '../components/transactions/TransactionForm';
import { createTransaction } from '../services/transactionService';

export default function AddTransaction() {
  const navigate = useNavigate();

  const onSubmit = async (payload) => {
    await createTransaction(payload);
    toast.success('Transaction added.');
    navigate('/transactions');
  };

  return (
    <>
      <PageHeader title="Add transaction" subtitle="Record income or an expense." />
      <TransactionForm submitLabel="Add transaction" onSubmit={onSubmit} onCancel={() => navigate(-1)} />
    </>
  );
}
