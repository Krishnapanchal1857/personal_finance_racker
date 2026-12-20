import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Plus, ReceiptText, RotateCcw, SearchX, TriangleAlert } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import SelectField from '../components/ui/SelectField';
import Field from '../components/ui/Field';
import TransactionList from '../components/transactions/TransactionList';
import useDebounce from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';
import { deleteTransaction, listTransactions } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/categories';

const PAGE_SIZE = 10;
const DEFAULT_FILTERS = { search: '', type: '', category: '', from: '', to: '', sort: 'newest' };

const categoryOptions = (type) => {
  if (type === 'income') return INCOME_CATEGORIES;
  if (type === 'expense') return EXPENSE_CATEGORIES;
  return [{ label: 'Income', options: INCOME_CATEGORIES }, { label: 'Expense', options: EXPENSE_CATEGORIES }];
};

export default function Transactions() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: null, status: 'loading', items: [], pagination: null, message: '' });
  const [reload, setReload] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const search = useDebounce(filters.search);
  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to);
  const filtersActive = Object.entries(filters).some(([k, v]) => v !== DEFAULT_FILTERS[k]);

  const update = (field) => (e) => {
    const value = e.target.value;
    setFilters((f) => {
      const next = { ...f, [field]: value };
      // A category from the other type would match nothing, so drop it when the type changes.
      if (field === 'type' && next.category) {
        const allowed = value === 'income' ? INCOME_CATEGORIES : value === 'expense' ? EXPENSE_CATEGORIES : null;
        if (allowed && !allowed.includes(next.category)) next.category = '';
      }
      return next;
    });
    setPage(1);
  };

  const params = useMemo(() => {
    const p = { page, limit: PAGE_SIZE, sort: filters.sort };
    if (search.trim()) p.search = search.trim();
    ['type', 'category', 'from', 'to'].forEach((k) => filters[k] && (p[k] = filters[k]));
    return p;
  }, [page, search, filters]);
  const requestKey = JSON.stringify([params, reload]);

  useEffect(() => {
    if (rangeInvalid) return undefined;
    const controller = new AbortController();
    listTransactions(params, controller.signal)
      .then((data) => {
        if (data.items.length === 0 && params.page > 1) setPage(data.pagination.pages); // e.g. last row of last page deleted
        else setState({ key: requestKey, status: 'ready', items: data.items, pagination: data.pagination, message: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, status: 'error', items: [], pagination: null, message: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [params, requestKey, rangeInvalid]);

  const clearFilters = () => { setFilters(DEFAULT_FILTERS); setPage(1); };
  const closeDialog = useCallback(() => setToDelete(null), []);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteTransaction(toDelete._id);
      toast.success('Transaction deleted.');
      setToDelete(null);
      setReload((n) => n + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  // Rows from the previous request stay on screen (dimmed) while the next one loads.
  const status = !rangeInvalid && state.key !== requestKey ? 'loading' : state.status;
  const { items, pagination } = state;
  const loadingFirst = status === 'loading' && items.length === 0;
  const total = pagination?.total ?? 0;
  const noData = status === 'ready' && total === 0 && !filtersActive;
  const noResults = status === 'ready' && total === 0 && filtersActive;

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Search, filter and manage every transaction."
        actions={<Link to="/transactions/new" className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"><Plus size={17} aria-hidden="true" /> Add transaction</Link>}
      />

      <Card className="mb-5 p-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <Field label="Search" type="search" value={filters.search} onChange={update('search')} placeholder="Search by title" className="col-span-2" maxLength={100} />
          <SelectField label="Type" value={filters.type} onChange={update('type')} placeholder="All types" options={[{ value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }]} />
          <SelectField label="Category" value={filters.category} onChange={update('category')} placeholder="All categories" options={categoryOptions(filters.type)} />
          <Field label="From" type="date" value={filters.from} onChange={update('from')} error={rangeInvalid ? '"From" is after "to".' : undefined} />
          <Field label="To" type="date" value={filters.to} onChange={update('to')} />
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <SelectField label="Sort" value={filters.sort} onChange={update('sort')} options={[{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }]} className="w-40" />
          <Button variant="ghost" onClick={clearFilters} disabled={!filtersActive}><RotateCcw size={15} aria-hidden="true" /> Clear filters</Button>
        </div>
      </Card>

      {loadingFirst && (
        <Card className="divide-y divide-line" aria-busy="true" aria-label="Loading transactions">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-20" /></div>
          ))}
        </Card>
      )}

      {status === 'error' && (
        <EmptyState icon={TriangleAlert} title="Couldn't load transactions" description={state.message} action={<Button onClick={() => setReload((n) => n + 1)}>Try again</Button>} />
      )}

      {noData && (
        <EmptyState icon={ReceiptText} title="No transactions yet" description="Add your first income or expense and it will show up here."
          action={<Link to="/transactions/new" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Add transaction</Link>} />
      )}
      {noResults && (
        <EmptyState icon={SearchX} title="No matching transactions" description="Try a different search or loosen your filters." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
      )}

      {items.length > 0 && status !== 'error' && (
        <Card className={status === 'loading' ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={status === 'loading'}>
          <TransactionList transactions={items} currency={user.currency} onDelete={setToDelete} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm">
            <p className="text-muted" aria-live="polite">
              {total} transaction{total === 1 ? '' : 's'} · page {pagination.page} of {pagination.pages}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setPage((p) => p - 1)} disabled={page <= 1 || status === 'loading'}><ChevronLeft size={16} aria-hidden="true" /> Previous</Button>
              <Button variant="secondary" onClick={() => setPage((p) => p + 1)} disabled={page >= pagination.pages || status === 'loading'}>Next <ChevronRight size={16} aria-hidden="true" /></Button>
            </div>
          </div>
        </Card>
      )}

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
