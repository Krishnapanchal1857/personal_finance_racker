import { useState } from 'react';
import PropTypes from 'prop-types';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import Field from '../ui/Field';
import SelectField from '../ui/SelectField';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { CATEGORIES_BY_TYPE } from '../../utils/categories';
import { currencySymbol, parseAmountToPaise, paiseToInputValue, todayInputValue } from '../../utils/format';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const MAX_PAISE = 100_000_000_000;

const toFormState = (t) =>
  t
    ? { title: t.title, amount: paiseToInputValue(t.amount), type: t.type, category: t.category, date: t.date.slice(0, 10), description: t.description || '' }
    : { title: '', amount: '', type: 'expense', category: '', date: todayInputValue(), description: '' };

const validate = (f) => {
  const errors = {};
  if (!f.title.trim()) errors.title = 'Title is required.';
  else if (f.title.trim().length > 100) errors.title = 'Title must be at most 100 characters.';
  const paise = parseAmountToPaise(f.amount);
  if (!f.amount.trim()) errors.amount = 'Amount is required.';
  else if (paise === null) errors.amount = 'Enter a valid amount, e.g. 1250 or 1250.50 (max 2 decimals).';
  else if (paise <= 0) errors.amount = 'Amount must be greater than zero.';
  else if (paise > MAX_PAISE) errors.amount = 'Amount is too large.';
  if (!f.category) errors.category = 'Choose a category.';
  if (!f.date) errors.date = 'Date is required.';
  if (f.description.length > 500) errors.description = 'Notes must be at most 500 characters.';
  return { errors, paise };
};

const TYPES = [
  { value: 'expense', label: 'Expense', icon: ArrowDownRight, active: 'bg-red-600 text-white' },
  { value: 'income', label: 'Income', icon: ArrowUpRight, active: 'bg-emerald-700 text-white' },
];

export default function TransactionForm({ transaction, submitLabel, onSubmit, onCancel }) {
  const { user } = useAuth();
  const [form, setForm] = useState(() => toFormState(transaction));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '', form: '' }));
  };
  const onChange = (field) => (e) => set(field, e.target.value);

  const changeType = (type) => {
    if (type === form.type) return;
    // Categories differ per type, so a previously chosen category no longer applies.
    setForm((f) => ({ ...f, type, category: '' }));
    setErrors((e) => ({ ...e, category: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const { errors: found, paise } = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        amount: paise,
        type: form.type,
        category: form.category,
        date: form.date,
        description: form.description.trim(),
      });
    } catch (error) {
      // Map server-side field errors onto the form where possible.
      const fieldErrors = {};
      (error.response?.data?.errors || []).forEach(({ field, message }) => {
        if (field && !fieldErrors[field]) fieldErrors[field] = message;
      });
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: getErrorMessage(error) });
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-2xl p-5 sm:p-7">
      <form onSubmit={submit} noValidate className="space-y-5">
        {errors.form && (
          <p role="alert" className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm font-medium text-expense-fg">{errors.form}</p>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Type</legend>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-raised p-1">
            {TYPES.map(({ value, label, icon: Icon, active }) => (
              <button
                key={value}
                type="button"
                aria-pressed={form.type === value}
                onClick={() => changeType(value)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${form.type === value ? active : 'text-muted hover:text-ink'}`}
              >
                <Icon size={16} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        </fieldset>

        <Field label="Title" value={form.title} onChange={onChange('title')} error={errors.title} placeholder={form.type === 'income' ? 'e.g. December salary' : 'e.g. Groceries'} maxLength={120} />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={`Amount (${currencySymbol(user.currency)})`} inputMode="decimal" value={form.amount} onChange={onChange('amount')} error={errors.amount} placeholder="0.00" autoComplete="off" />
          <Field label="Date" type="date" value={form.date} onChange={onChange('date')} error={errors.date} />
        </div>

        <SelectField
          label="Category"
          value={form.category}
          onChange={onChange('category')}
          error={errors.category}
          placeholder="Select a category"
          options={CATEGORIES_BY_TYPE[form.type]}
        />

        <Field label="Notes (optional)" error={errors.description} hint={`${form.description.length}/500`}>
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              rows={3}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              value={form.description}
              onChange={onChange('description')}
              className={`w-full resize-y rounded-xl border bg-surface px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/30 ${invalid ? 'border-expense' : 'border-line'}`}
            />
          )}
        </Field>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : submitLabel}</Button>
        </div>
      </form>
    </Card>
  );
}

TransactionForm.propTypes = {
  transaction: PropTypes.shape({
    title: PropTypes.string, amount: PropTypes.number, type: PropTypes.string,
    category: PropTypes.string, date: PropTypes.string, description: PropTypes.string,
  }),
  submitLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
