import PropTypes from 'prop-types';
import { BarChart3, TriangleAlert } from 'lucide-react';
import Skeleton from '../ui/Skeleton';
import Button from '../ui/Button';

// Shared frame for a chart: title, optional controls, and consistent loading / error / empty states.
export default function ChartCard({ title, subtitle, controls, status, refreshing = false, message, empty, emptyTitle, emptyText, onRetry, children, className = '' }) {
  let body;
  if (status === 'loading' && !refreshing) {
    body = <div aria-busy="true" aria-label={`Loading ${title}`}><Skeleton className="h-64 w-full" /></div>;
  } else if (status === 'error') {
    body = (
      <div className="flex h-64 flex-col items-center justify-center text-center">
        <TriangleAlert size={22} className="mb-2 text-expense" aria-hidden="true" />
        <p className="text-sm font-semibold">Couldn&apos;t load this chart</p>
        <p className="mt-1 max-w-xs text-xs text-muted">{message}</p>
        <Button variant="secondary" className="mt-4" onClick={onRetry}>Try again</Button>
      </div>
    );
  } else if (empty) {
    body = (
      <div className="flex h-64 flex-col items-center justify-center text-center">
        <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand-dark dark:text-brand"><BarChart3 size={20} aria-hidden="true" /></span>
        <p className="text-sm font-bold">{emptyTitle}</p>
        <p className="mt-1 max-w-xs text-xs text-muted">{emptyText}</p>
      </div>
    );
  } else {
    body = <div className={`transition-opacity ${refreshing ? 'opacity-50' : ''}`} aria-busy={refreshing}>{children}</div>;
  }

  return (
    <section className={`rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {controls}
      </div>
      {body}
    </section>
  );
}

ChartCard.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  controls: PropTypes.node,
  status: PropTypes.oneOf(['loading', 'ready', 'error']).isRequired,
  refreshing: PropTypes.bool,
  message: PropTypes.string,
  empty: PropTypes.bool,
  emptyTitle: PropTypes.string,
  emptyText: PropTypes.string,
  onRetry: PropTypes.func,
  children: PropTypes.node,
  className: PropTypes.string,
};
