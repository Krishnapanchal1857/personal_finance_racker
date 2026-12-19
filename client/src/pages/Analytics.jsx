import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function Analytics() {
  return (
    <>
      <PageHeader title="Analytics" subtitle="See where your money goes over time." />
      <ComingSoon feature="Analytics" phase={5} />
    </>
  );
}
