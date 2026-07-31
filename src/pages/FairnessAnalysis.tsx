import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle, Info, Scale } from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import FairnessScore from '../components/FairnessScore';
import { formatCurrency } from '../utils/mockData';
import type { Job } from '../types';

const radarData = [
  { subject: 'Pay Rate', A: 85 },
  { subject: 'Hours', A: 72 },
  { subject: 'Expenses', A: 90 },
  { subject: 'Terms', A: 65 },
  { subject: 'Benefits', A: 40 },
  { subject: 'Clarity', A: 78 },
];

const issues = [
  { type: 'high', icon: AlertTriangle, color: 'text-red-500 bg-red-50', message: 'Pay rate is 34% below market average for this skill set.' },
  { type: 'medium', icon: Info, color: 'text-amber-500 bg-amber-50', message: 'No expense reimbursement clause found in contract.' },
  { type: 'low', icon: CheckCircle, color: 'text-emerald-500 bg-emerald-50', message: 'Payment terms are clearly defined with milestone structure.' },
];

export default function FairnessAnalysis() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selected, setSelected] = useState<Job | null>(null);

  useEffect(() => {
    fetch('/jobs.json')
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Unable to load jobs')))
      .then((data: Job[]) => {
        setJobs(data);
        setSelected(data[0] ?? null);
      })
      .catch(() => setJobs([]));
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 py-5 lg:px-6">
      <PageHeader title="Fairness Analysis" subtitle="Understand how fair your gig contracts really are." />

      {!selected && (
        <div className="card p-8 text-center text-sm text-ink-muted">
          {jobs.length === 0 ? 'No demo jobs available.' : 'Loading job analysis…'}
        </div>
      )}

      {selected && <div className="grid lg:grid-cols-3 gap-5">
        {/* Job List */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Your Jobs</p>
          {jobs.map(job => (
            <motion.div
              key={job.id}
              whileHover={{ x: 2 }}
              onClick={() => setSelected(job)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${selected.id === job.id ? 'border-brand-300 bg-brand-50 shadow-card' : 'border-surface-border bg-surface-card hover:border-brand-200 hover:shadow-card'}`}
            >
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{job.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{job.platform}</p>
                </div>
                <FairnessScore score={job.fairnessScore ?? 0} size="sm" showLabel={false} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Analysis Detail */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="section-title">{selected.title}</h3>
                <p className="section-subtitle">{selected.platform} · {selected.payType === 'hourly' ? `$${selected.payRate}/hr` : formatCurrency(selected.payRate)}</p>
              </div>
              <FairnessScore score={selected.fairnessScore ?? 0} size="md" />
            </div>

            <div className="grid sm:grid-cols-3 gap-3 mb-5">
              {[
                { label: 'Effective Hourly', value: `$${((selected.payRate * (selected.hoursWorked ?? 1) - (selected.expenses ?? 0)) / (selected.hoursWorked ?? 1)).toFixed(2)}` },
                { label: 'Total Earned', value: formatCurrency(selected.payRate * (selected.hoursWorked ?? 1)) },
                { label: 'Net After Expenses', value: formatCurrency(selected.payRate * (selected.hoursWorked ?? 1) - (selected.expenses ?? 0)) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-surface-raised rounded-xl p-3 border border-surface-border">
                  <p className="text-xs text-slate-500 mb-1">{label}</p>
                  <p className="text-lg font-bold text-slate-900">{value}</p>
                </div>
              ))}
            </div>

            {/* Radar */}
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#f1f5f9" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Radar name="Score" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
                  <Tooltip formatter={(v) => [`${v}/100`, 'Score']} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Issues */}
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Scale size={16} className="text-brand-600" />
              <p className="section-title">Fairness Issues</p>
            </div>
            <div className="space-y-3">
              {issues.map((issue, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-3 p-3 rounded-xl bg-surface-raised border border-surface-border">
                  <div className={`p-1.5 rounded-lg ${issue.color}`}>
                    <issue.icon size={14} />
                  </div>
                  <p className="text-sm text-slate-700">{issue.message}</p>
                </motion.div>
              ))}
            </div>
          </Card>
        </div>
      </div>}
    </motion.div>
  );
}
