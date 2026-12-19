import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function Transactions() {
  return (
    <>
      <PageHeader title="Transactions" subtitle="Search, filter and manage every transaction." />
      <ComingSoon feature="Transaction history" phase={3} />
    </>
  );
}
