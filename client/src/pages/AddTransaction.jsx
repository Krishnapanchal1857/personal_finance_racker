import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function AddTransaction() {
  return (
    <>
      <PageHeader title="Add transaction" subtitle="Record income or an expense." />
      <ComingSoon feature="The transaction form" phase={3} />
    </>
  );
}
