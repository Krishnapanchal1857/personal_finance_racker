import { NavLink } from 'react-router-dom';
import { Menu } from 'lucide-react';
import PropTypes from 'prop-types';
import { NAV_ITEMS } from '../../utils/navigation';

const PRIMARY = ['/', '/transactions', '/transactions/new', '/budgets'];

export default function MobileBottomNav({ onOpenMenu }) {
  const items = NAV_ITEMS.filter((item) => PRIMARY.includes(item.to));
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {items.map(({ to, label, short, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${isActive ? 'text-brand-dark dark:text-brand' : 'text-muted'}`
          }
        >
          <Icon size={20} aria-hidden="true" />
          {short || label}
        </NavLink>
      ))}
      <button type="button" onClick={onOpenMenu} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted">
        <Menu size={20} aria-hidden="true" />
        More
      </button>
    </nav>
  );
}

MobileBottomNav.propTypes = { onOpenMenu: PropTypes.func.isRequired };
