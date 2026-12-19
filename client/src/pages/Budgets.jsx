import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function Budgets() {
  return (
    <>
      <PageHeader title="Budgets" subtitle="Set limits and track spending by category." />
      <ComingSoon feature="Budget tracking" phase={6} />
    </>
  );
}
