import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Brand from '../layout/Brand';
import ThemeToggle from '../layout/ThemeToggle';

export default function AuthShell({ title, subtitle, footer, children }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-navy p-10 text-white lg:flex">
        <Brand />
        <div>
          <p className="max-w-md text-3xl font-extrabold leading-tight tracking-tight">
            Know where every rupee goes, and keep more of it.
          </p>
          <p className="mt-4 max-w-sm text-sm text-slate-300">
            Track income and spending, set budgets by category, and see your balance trend over time.
          </p>
        </div>
        <p className="text-xs text-slate-400">Your records are private and tied to your account only.</p>
      </aside>

      <div className="flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 lg:justify-end">
          <div className="lg:hidden"><Brand /></div>
          <ThemeToggle />
        </div>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-12">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </main>
      </div>
    </div>
  );
}

AuthShell.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
  footer: PropTypes.node.isRequired,
  children: PropTypes.node.isRequired,
};

export const AuthLink = ({ to, children }) => (
  <Link to={to} className="font-semibold text-brand-dark hover:underline dark:text-brand">
    {children}
  </Link>
);
AuthLink.propTypes = { to: PropTypes.string.isRequired, children: PropTypes.node.isRequired };
