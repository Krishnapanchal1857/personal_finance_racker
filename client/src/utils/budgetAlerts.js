import toast from 'react-hot-toast';
import { formatCurrency } from './format';

const label = (category) => (category === 'Overall' ? 'overall monthly budget' : `${category} budget`);

// Shows a toast for each budget an expense has pushed near or over its limit.
export function notifyBudgetAlerts(alerts = [], currency) {
  alerts.forEach((a) => {
    const amounts = `${formatCurrency(a.spent, currency)} of ${formatCurrency(a.amount, currency)}`;
    if (a.status === 'exceeded') {
      toast.error(`Budget exceeded: your ${label(a.category)} is over (${amounts}).`, { duration: 7000 });
    } else if (a.status === 'warning') {
      toast(`You've used ${a.percentage}% of your ${label(a.category)} (${amounts}).`, { icon: '⚠️', duration: 6000 });
    }
  });
}
