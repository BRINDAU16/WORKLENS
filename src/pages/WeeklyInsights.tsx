import { motion } from 'framer-motion';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, BarChart
} from 'recharts';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { mockWeeklyInsights, formatCurrency } from '../utils/mockData';
import { DollarSign, Clock, Briefcase, TrendingUp } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-slate-700">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {p.name.includes('Hours') ? `${p.value}h` : formatCurrency(p.value)}</p>
      ))}
    </div>
  );
};

export default function WeeklyInsights() {
  const latest = mockWeeklyInsights[mockWeeklyInsights.length - 1];
  const prev = mockWeeklyInsights[mockWeeklyInsights.length - 2];
  const earningsChange = Math.round(((latest.earnings - prev.earnings) / prev.earnings) * 100);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 py-5 lg:px-6">
      <PageHeader title="Weekly Insights" subtitle="Track your performance trends over time." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="This Week" value={formatCurrency(latest.earnings)} change={earningsChange} changeLabel="vs last week" icon={<DollarSign size={18} />} color="blue" index={0} />
        <StatCard label="Hours Logged" value={`${latest.hours}h`} change={5} changeLabel="vs last week" icon={<Clock size={18} />} color="warn" index={1} />
        <StatCard label="Jobs Completed" value={latest.jobs} change={2} changeLabel="vs last week" icon={<Briefcase size={18} />} color="navy" index={2} />
        <StatCard label="Net Pay" value={formatCurrency(latest.netPay)} change={earningsChange - 2} changeLabel="after expenses" icon={<TrendingUp size={18} />} color="success" index={3} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <p className="section-title mb-1">Earnings vs Net Pay</p>
            <p className="section-subtitle mb-4">Gross vs take-home comparison</p>
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart data={mockWeeklyInsights} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="earnings" name="Earnings" fill="#bfdbfe" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="netPay" name="Net Pay" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card>
            <p className="section-title mb-1">Hours & Jobs</p>
            <p className="section-subtitle mb-4">Workload distribution by week</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={mockWeeklyInsights} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="hours" name="Hours Worked" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="jobs" name="Jobs" fill="#6ee7b7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>
      </div>

      {/* Weekly Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card>
          <p className="section-title mb-4">Weekly Breakdown</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Week', 'Gross Earnings', 'Net Pay', 'Hours', 'Jobs', 'Effective Rate'].map(h => (
                    <th key={h} className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...mockWeeklyInsights].reverse().map((w, i) => (
                  <tr key={w.week} className={`border-b border-slate-50 hover:bg-slate-50/60 transition-colors ${i === 0 ? 'bg-brand-50/40' : ''}`}>
                    <td className="py-3 px-3 font-medium text-slate-800">{w.week} {i === 0 && <span className="badge-blue ml-1">Latest</span>}</td>
                    <td className="py-3 px-3 text-slate-700">{formatCurrency(w.earnings)}</td>
                    <td className="py-3 px-3 text-emerald-600 font-medium">{formatCurrency(w.netPay)}</td>
                    <td className="py-3 px-3 text-slate-600">{w.hours}h</td>
                    <td className="py-3 px-3 text-slate-600">{w.jobs}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{formatCurrency(Math.round(w.netPay / w.hours))}/hr</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
