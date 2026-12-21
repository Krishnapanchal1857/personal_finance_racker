import { useEffect, useRef, useState } from 'react';
import { Outlet, matchPath, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Sidebar from './Sidebar';
import Brand from './Brand';
import ThemeToggle from './ThemeToggle';
import MobileBottomNav from './MobileBottomNav';
import ErrorBoundary from '../ErrorBoundary';
import usePageTitle from '../../hooks/usePageTitle';
import { NAV_ITEMS } from '../../utils/navigation';

const titleFor = (pathname) => {
  if (matchPath('/transactions/:id/edit', pathname)) return 'Edit transaction';
  const item = NAV_ITEMS.find((i) => matchPath({ path: i.to, end: true }, pathname));
  return item ? item.label : 'Page not found';
};

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const firstRender = useRef(true);

  usePageTitle(titleFor(pathname));

  // After client-side navigation, move focus to the content so keyboard and screen-reader users start at the top of the new page.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const skip = (e) => {
    e.preventDefault();
    mainRef.current?.focus();
  };

  return (
    <div className="min-h-full lg:flex">
      <a href="#main" onClick={skip} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer. `inert` keeps the closed drawer out of the tab order and the accessibility tree. */}
      <div className={`fixed inset-0 z-40 lg:hidden ${drawerOpen ? '' : 'pointer-events-none'}`} inert={!drawerOpen}>
        <div onClick={() => setDrawerOpen(false)} className={`absolute inset-0 bg-navy/60 transition-opacity ${drawerOpen ? 'opacity-100' : 'opacity-0'}`} />
        <aside className={`absolute inset-y-0 left-0 w-72 max-w-[85%] transition-transform ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`} aria-label="Menu">
          <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 z-10 grid h-10 w-10 place-items-center rounded-lg text-slate-300 hover:bg-white/10">
            <X size={20} />
          </button>
          <Sidebar onNavigate={() => setDrawerOpen(false)} />
        </aside>
      </div>

      <div className="flex min-h-full flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:px-6 lg:justify-end">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-raised lg:hidden">
            <Menu size={20} />
          </button>
          <div className="lg:hidden"><Brand /></div>
          <ThemeToggle />
        </header>

        <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 outline-none sm:px-6 lg:pb-10">
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      <MobileBottomNav onOpenMenu={() => setDrawerOpen(true)} />
    </div>
  );
}
