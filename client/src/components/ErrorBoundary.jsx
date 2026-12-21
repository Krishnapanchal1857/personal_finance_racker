import { Component } from 'react';
import PropTypes from 'prop-types';
import { TriangleAlert } from 'lucide-react';

// Catches render errors below it so one broken page can't blank the whole app.
// Deliberately uses plain elements (no router/context) so it still works if those are what failed.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Navigating away from the broken page gives the next page a clean start.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" className="mx-auto mt-10 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-expense/10 text-expense-fg">
          <TriangleAlert size={24} aria-hidden="true" />
        </span>
        <h1 className="text-lg font-bold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">This page hit an unexpected problem. Your data is safe. You can try again or head back to the dashboard.</p>
        {import.meta.env.DEV && <pre className="mt-4 overflow-auto rounded-lg bg-raised p-3 text-left text-xs">{String(error?.message || error)}</pre>}
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" onClick={() => this.setState({ error: null })} className="rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-raised">Try again</button>
          <a href="/" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-navy hover:bg-brand-light">Go to dashboard</a>
        </div>
      </div>
    );
  }
}

ErrorBoundary.propTypes = { children: PropTypes.node, resetKey: PropTypes.string };
