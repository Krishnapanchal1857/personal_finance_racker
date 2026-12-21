import { useState } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import { LogOut, Monitor, Moon, Sun } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Field from '../components/ui/Field';
import PasswordField from '../components/ui/PasswordField';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { changePasswordRequest, updateProfileRequest } from '../services/authService';
import { notifyError } from '../utils/notify';
import { getErrorMessage } from '../services/api';
import { collectErrors, validateEmail, validateName, validatePassword } from '../utils/validators';

const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee (₹)' },
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
];

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

function SectionCard({ title, description, children }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

SectionCard.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  children: PropTypes.node.isRequired,
};

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = form.name.trim() !== user.name || form.email.trim().toLowerCase() !== user.email;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = collectErrors({ name: validateName(form.name), email: validateEmail(form.email) });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const data = await updateProfileRequest({ name: form.name.trim(), email: form.email.trim() });
      setUser(data.user);
      setForm({ name: data.user.name, email: data.user.email });
      toast.success('Profile updated.');
    } catch (error) {
      const message = getErrorMessage(error);
      if (error.response?.status === 409) setErrors({ email: message });
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
      </div>
      <Button type="submit" disabled={saving || !dirty}>{saving ? 'Saving…' : 'Save profile'}</Button>
    </form>
  );
}

function PreferencesForm() {
  const { user, setUser } = useAuth();
  const { preference, setPreference } = useTheme();
  const [saving, setSaving] = useState(false);

  const changeCurrency = async (e) => {
    const currency = e.target.value;
    setSaving(true);
    try {
      const data = await updateProfileRequest({ currency });
      setUser(data.user);
      toast.success('Currency preference saved.');
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field label="Currency" hint="Used when amounts are displayed.">
        {({ id, describedBy }) => (
          <select
            id={id}
            aria-describedby={describedBy}
            value={user.currency}
            onChange={changeCurrency}
            disabled={saving}
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
          >
            {CURRENCIES.map(({ code, label }) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
        )}
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Theme</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-raised p-1">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={preference === value}
              onClick={() => setPreference(value)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold transition-colors ${
                preference === value ? 'bg-surface shadow-card' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function PasswordForm() {
  const { startSession } = useAuth();
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = collectErrors({
      currentPassword: form.currentPassword ? '' : 'Current password is required.',
      newPassword: validatePassword(form.newPassword),
      confirm: form.confirm === form.newPassword ? '' : 'Passwords do not match.',
    });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      // The server invalidates older tokens and returns a fresh one for this device.
      const data = await changePasswordRequest({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      startSession(data);
      setForm(empty);
      toast.success('Password changed.');
    } catch (error) {
      const message = getErrorMessage(error);
      if (error.response?.status === 400) setErrors({ currentPassword: message });
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <PasswordField label="Current password" autoComplete="current-password" value={form.currentPassword} onChange={update('currentPassword')} error={errors.currentPassword} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField label="New password" autoComplete="new-password" value={form.newPassword} onChange={update('newPassword')} error={errors.newPassword} hint="At least 8 characters with a letter and a number." />
        <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} />
      </div>
      <Button type="submit" disabled={saving}>{saving ? 'Updating…' : 'Change password'}</Button>
    </form>
  );
}

export default function Settings() {
  const { logout } = useAuth();
  return (
    <>
      <PageHeader title="Settings" subtitle="Profile, currency and appearance." />
      <div className="max-w-3xl space-y-5">
        <SectionCard title="Profile" description="Your name and sign-in email."><ProfileForm /></SectionCard>
        <SectionCard title="Preferences"><PreferencesForm /></SectionCard>
        <SectionCard title="Password" description="Changing it signs out your other devices."><PasswordForm /></SectionCard>
        <SectionCard title="Session">
          <Button variant="secondary" onClick={() => { logout(); }}>
            <LogOut size={17} aria-hidden="true" /> Log out
          </Button>
        </SectionCard>
      </div>
    </>
  );
}
