import { useState } from 'react';
import usePageTitle from '../hooks/usePageTitle';
import toast from 'react-hot-toast';
import AuthShell, { AuthLink } from '../components/auth/AuthShell';
import Field from '../components/ui/Field';
import PasswordField from '../components/ui/PasswordField';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { collectErrors, validateEmail } from '../utils/validators';

export default function Login() {
  usePageTitle('Sign in');
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '', form: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = collectErrors({ email: validateEmail(form.email), password: form.password ? '' : 'Password is required.' });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Signed in. Welcome back!');
    } catch (error) {
      const message = getErrorMessage(error);
      setErrors({ form: message });
      if (!error.notified) toast.error(error.response?.status === 401 ? 'Invalid credentials.' : message);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your latest balance and budgets."
      footer={<>New here? <AuthLink to="/register">Create an account</AuthLink></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.form && (
          <p role="alert" className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm font-medium text-expense-fg">
            {errors.form}
          </p>
        )}
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} placeholder="you@example.com" />
        <PasswordField label="Password" autoComplete="current-password" value={form.password} onChange={update('password')} error={errors.password} />
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  );
}
