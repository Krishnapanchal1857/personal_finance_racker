import { TrendingUp } from 'lucide-react';

export default function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
        <TrendingUp size={19} strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span className="text-lg font-extrabold tracking-tight">Ledgerly</span>
    </div>
  );
}
