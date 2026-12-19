import PageHeader from '../components/ui/PageHeader';
import ComingSoon from '../components/ui/ComingSoon';

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Profile, currency and appearance." />
      <ComingSoon feature="Settings" phase={2} />
    </>
  );
}
