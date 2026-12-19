import { LayoutDashboard, ArrowLeftRight, PlusCircle, PiggyBank, BarChart3, Settings } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, end: true },
  { to: '/transactions/new', label: 'Add Transaction', short: 'Add', icon: PlusCircle },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];
