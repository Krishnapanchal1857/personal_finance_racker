import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import PropTypes from 'prop-types';
import Brand from './Brand';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS } from '../../utils/navigation';

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-brand text-white shadow-card' : 'text-slate-300 hover:bg-white/5 hover:text-white'
  }`;

// The sidebar is always navy (brand surface) in both light and dark themes.
export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const onLogout = () => {
    onNavigate?.();
    logout();
    toast.success('You have been signed out.');
  };
  return (
    <div className="flex h-full flex-col bg-navy px-4 py-5 text-white">
      <div className="px-2 pb-6">
        <Brand />
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass} onClick={onNavigate}>
            <Icon size={19} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      {user && (
        <p className="mb-2 truncate px-3 text-xs text-slate-400" title={user.email}>
          {user.name}
        </p>
      )}
      <button
        type="button"
        onClick={onLogout}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
      >
        <LogOut size={19} aria-hidden="true" />
        Logout
      </button>
    </div>
  );
}

Sidebar.propTypes = { onNavigate: PropTypes.func };
