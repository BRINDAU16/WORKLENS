import {
  House, Camera, Scale, Bot, ChartColumn, FileText, ShieldCheck,
  PiggyBank, Calculator, CircleHelp, ArrowRightLeft,
} from 'lucide-react';

export const navGroups = [
  { label: null, items: [
    { label: 'Home', path: '/', icon: House },
    { label: 'Add a trip', path: '/upload', icon: Camera },
  ] },
  { label: 'Check your pay', items: [
    { label: 'Fairness', path: '/fairness', icon: Scale },
    { label: 'Compare jobs', path: '/compare', icon: ArrowRightLeft },
    { label: 'Hidden costs', path: '/hidden-costs', icon: Calculator },
    { label: 'Insights', path: '/insights', icon: ChartColumn },
  ] },
  { label: 'Take action', items: [
    { label: 'Complaints', path: '/complaints', icon: FileText },
    { label: 'Safety', path: '/safety', icon: ShieldCheck },
    { label: 'Help desk', path: '/help', icon: CircleHelp },
  ] },
  { label: 'Plan ahead', items: [
    { label: 'Savings', path: '/savings', icon: PiggyBank },
    { label: 'AI assistant', path: '/assistant', icon: Bot },
  ] },
];

export const isActivePath = (pathname: string, path: string) =>
  path === '/' ? pathname === '/' : pathname.startsWith(path);
