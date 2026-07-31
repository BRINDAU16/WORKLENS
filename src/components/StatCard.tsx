import { TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  color?: 'blue' | 'accent' | 'success' | 'danger' | 'warn' | 'navy';
  index?: number;
  alert?: boolean;
}

const colorMap: Record<string, { icon: string; tile: string }> = {
  blue:    { icon: 'bg-brand-50 text-brand-600',    tile: 'kpi-tile' },
  navy:    { icon: 'bg-brand-100 text-brand-700',   tile: 'kpi-tile' },
  accent:  { icon: 'bg-accent-light text-brand-500', tile: 'kpi-tile' },
  success: { icon: 'bg-success-light text-success-dark', tile: 'kpi-tile-success' },
  danger:  { icon: 'bg-danger-light text-danger-dark',   tile: 'kpi-tile-alert' },
  warn:    { icon: 'bg-warn-light text-warn-dark',   tile: 'kpi-tile' },
};

export default function StatCard({ label, value, change, changeLabel, icon, color = 'blue', index = 0, alert }: StatCardProps) {
  const positive = change !== undefined && change >= 0;
  const cfg = colorMap[color] ?? colorMap.blue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className={`${cfg.tile} relative overflow-hidden`}
    >
      {alert && (
        <span className="absolute top-3 right-3 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-danger" />
        </span>
      )}
      <div className="flex items-start justify-between mb-3">
        <p className="label-xs">{label}</p>
        <div className={`p-2 rounded-xl ${cfg.icon} flex-shrink-0`}>{icon}</div>
      </div>
      <p className="text-[22px] font-bold text-ink tracking-tight leading-none">{value}</p>
      {change !== undefined && (
        <div className={`mt-2 flex items-center gap-1 text-[11px] font-semibold ${positive ? 'text-success-dark' : 'text-danger-dark'}`}>
          {positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
          {positive ? '+' : ''}{change}% {changeLabel}
        </div>
      )}
    </motion.div>
  );
}
