import { useState } from 'react';
import PropTypes from 'prop-types';
import Modal from '../ui/Modal';
import Field from '../ui/Field';
import SelectField from '../ui/SelectField';
import Button from '../ui/Button';
import { EXPENSE_CATEGORIES } from '../../utils/categories';
import { currencySymbol, formatDate, paiseToInputValue, parseAmountToPaise } from '../../utils/format';
import { getErrorMessage } from '../../services/api';

const MAX_PAISE = 100_000_000_000;
const pad = (n) => String(n).padStart(2, '0');

function BudgetForm({ budget, month, year, takenCategories, currency, onSubmit, onClose }) {
  const editing = Boolean(budget);
  const [category, setCategory] = useState(budget?.category || '');
  const [amount, setAmount] = useState(budget ? paiseToInputValue(budget.amount) : '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const options = editing ? [budget.category] : ['Overall', ...EXPENSE_CATEGORIES].filter((c) => !takenCategories.includes(c));
  const monthLabel = formatDate(`${year}-${pad(month)}-01`, 'en-IN', { month: 'long', year: 'numeric' });

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    const paise = parseAmountToPaise(amount);
    if (!category) found.category = 'Choose a category.';
    if (!amount.trim()) found.amount = 'Budget amount is required.';
    else if (paise === null) found.amount = 'Enter a valid amount, e.g. 5000 or 5000.50.';
    else if (paise <= 0) found.amount = 'Budget must be greater than zero.';
    else if (paise > MAX_PAISE) found.amount = 'Budget is too large.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSubmit({ category, amount: paise, month, year });
    } catch (error) {
      const message = getErrorMessage(error);
      setErrors(error.response?.status === 409 ? { category: message } : { form: message });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {errors.form && <p role="alert" className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm font-medium text-expense-fg">{errors.form}</p>}
      <p className="text-sm text-muted">Monthly budget for <strong className="text-ink">{monthLabel}</strong>.</p>
      <SelectField label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setErrors((p) => ({ ...p, category: '' })); }} error={errors.category}
        disabled={editing} placeholder={editing ? undefined : 'Select a category'} options={options}
        hint={!editing ? '"Overall" caps your total monthly spending.' : undefined} />
      <Field label={`Budget amount (${currencySymbol(currency)})`} inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount} error={errors.amount}
        onChange={(e) => { setAmount(e.target.value); setErrors((p) => ({ ...p, amount: '' })); }} />
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save budget' : 'Create budget'}</Button>
      </div>
    </form>
  );
}

BudgetForm.propTypes = {
  budget: PropTypes.shape({ category: PropTypes.string, amount: PropTypes.number }),
  month: PropTypes.number.isRequired, year: PropTypes.number.isRequired,
  takenCategories: PropTypes.arrayOf(PropTypes.string).isRequired,
  currency: PropTypes.string.isRequired, onSubmit: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired,
};

// The form is mounted only while open, so every opening starts with fresh state.
export default function BudgetFormDialog({ open, budget, ...props }) {
  if (!open) return null;
  return (
    <Modal title={budget ? 'Edit budget' : 'Set a budget'} onClose={props.onClose}>
      <BudgetForm budget={budget} {...props} />
    </Modal>
  );
}

BudgetFormDialog.propTypes = { open: PropTypes.bool.isRequired, budget: PropTypes.object, onClose: PropTypes.func.isRequired };
