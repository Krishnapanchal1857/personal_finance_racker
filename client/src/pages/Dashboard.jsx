import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function Dashboard() {
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your balance, income and spending at a glance." />
      <ComingSoon feature="The dashboard" phase={4} />
    </>
  );
}
