import { useState } from 'react';
import usePageTitle from '../hooks/usePageTitle';
import toast from 'react-hot-toast';
import AuthShell, { AuthLink } from '../components/auth/AuthShell';
import Field from '../components/ui/Field';
import PasswordField from '../components/ui/PasswordField';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { collectErrors, validateEmail, validateName, validatePassword } from '../utils/validators';

export default function Register() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '', form: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = collectErrors({
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created. Welcome aboard!');
    } catch (error) {
      const message = getErrorMessage(error);
      setErrors(error.response?.status === 409 ? { email: message } : { form: message });
      if (!error.notified) toast.error(message);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute. Your data stays private to you."
      footer={<>Already registered? <AuthLink to="/login">Sign in</AuthLink></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.form && (
          <p role="alert" className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm font-medium text-expense-fg">
            {errors.form}
          </p>
        )}
        <Field label="Full name" autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} placeholder="Asha Rao" />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} placeholder="you@example.com" />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          hint="At least 8 characters with a letter and a number."
        />
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
