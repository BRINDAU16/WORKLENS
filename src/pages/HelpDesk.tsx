import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Search, HelpCircle, LifeBuoy, FileText, PhoneCall, Scale,
  Clock, Shield, DollarSign, CreditCard, ShieldAlert, AlertTriangle,
  UserCheck, ChevronDown, ChevronRight, Sparkles, Send, CheckCircle2, ThumbsUp,
  ThumbsDown, ArrowRight, ExternalLink, MessageSquare, RefreshCw, X,
  Zap, Copy, Check
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// FAQ Data & Categories
// ─────────────────────────────────────────────────────────────────────────────
export type FAQCategory = 'all' | 'earnings' | 'payments' | 'safety' | 'complaints' | 'account';

interface FAQItem {
  id: string;
  category: FAQCategory;
  question: string;
  answer: string;
  tags: string[];
  helpfulCount: number;
}

const CATEGORIES: { id: FAQCategory; label: string; icon: typeof DollarSign; description: string }[] = [
  { id: 'all', label: 'All Topics', icon: LifeBuoy, description: 'Search across all help articles' },
  { id: 'earnings', label: 'Earnings', icon: DollarSign, description: 'Underpayment, fuel costs, base rates & surge bonuses' },
  { id: 'payments', label: 'Payments', icon: CreditCard, description: 'Payout delays, incentive credits & bank transfers' },
  { id: 'safety', label: 'Safety', icon: Shield, description: 'SOS emergency alerts, night safety & accident insurance' },
  { id: 'complaints', label: 'Complaints', icon: FileText, description: 'Grievance filing, platform disputes & legal notices' },
  { id: 'account', label: 'Account Issues', icon: UserCheck, description: 'Unfair deactivation appeals & document verification' },
];

const FAQS: FAQItem[] = [
  // Earnings
  {
    id: 'earn-1',
    category: 'earnings',
    question: 'How does WorkLens detect platform underpayment on my trips?',
    answer: 'WorkLens calculates expected fair compensation by combining base pay, actual distance driven, traffic delay time, peak surge bonuses, and fuel operating expenses. If your actual payout falls below this threshold, it marks the trip as underpaid with exact rupee loss breakdown.',
    tags: ['underpayment', 'fair fare', 'calculation'],
    helpfulCount: 342,
  },
  {
    id: 'earn-2',
    category: 'earnings',
    question: 'Why does my gross earnings look higher than my actual take-home income?',
    answer: 'Gross earnings do not account for hidden operational expenses such as petrol/fuel consumption, vehicle wear and tear (oil, tires, maintenance), mobile data plans, unpaid waiting time between orders, and platform commission cuts. Check the Hidden Cost Calculator to see your real net pay.',
    tags: ['hidden costs', 'net pay', 'fuel'],
    helpfulCount: 289,
  },
  {
    id: 'earn-3',
    category: 'earnings',
    question: 'What should I do if a platform cuts my payout due to long customer wait time?',
    answer: 'If order delay occurred at the restaurant or pickup hub through no fault of your own, screenshot your arrival timestamp and queue waiting time. You can use our Complaint Generator to draft a formal compensation claim for waiting time compensation.',
    tags: ['wait time', 'penalty', 'restaurant delay'],
    helpfulCount: 195,
  },

  // Payments
  {
    id: 'pay-1',
    category: 'payments',
    question: 'My weekly payout has been delayed past the scheduled day. What steps should I take?',
    answer: '1. Verify your bank account credentials and IFSC code in the platform app.\n2. Check if your weekly earnings crossed the minimum payout threshold (₹100-₹500 depending on platform).\n3. If unpaid after 48 hours, use our "Payment Delay Help" quick action to send an automated payment escalation ticket with transaction logs.',
    tags: ['payout delay', 'bank transfer', 'weekly payout'],
    helpfulCount: 412,
  },
  {
    id: 'pay-2',
    category: 'payments',
    question: 'Why was my weekly peak bonus or incentive not credited to my account?',
    answer: 'Incentives are often withheld due to order rejection rates, customer rating thresholds, or incomplete minimum working hours during peak slots. Use WorkLens OCR Upload to audit whether you met all conditions required for peak bonuses.',
    tags: ['incentives', 'peak bonus', 'bonus delay'],
    helpfulCount: 215,
  },

  // Safety
  {
    id: 'safe-1',
    category: 'safety',
    question: 'How does the WorkLens SOS Emergency Alert work during late night shifts?',
    answer: 'The Safety module allows one-tap broadcasting of your live GPS location, order details, and emergency SOS distress alerts to emergency contacts, local police (112), and nearby gig worker support networks.',
    tags: ['sos', 'emergency', 'night safety', 'gps'],
    helpfulCount: 518,
  },
  {
    id: 'safe-2',
    category: 'safety',
    question: 'Am I covered under platform accident insurance if injured on duty?',
    answer: 'Yes, major platforms (Swiggy, Zomato, Uber, Ola) provide group personal accident insurance covering medical expenses up to ₹2–₹5 Lakhs and hospital cash allowances. You must report the incident within 48 hours with an FIR copy or hospital discharge card.',
    tags: ['insurance', 'accident', 'medical claim'],
    helpfulCount: 376,
  },

  // Complaints
  {
    id: 'comp-1',
    category: 'complaints',
    question: 'How do I generate and submit a formal grievance complaint for unfair penalties?',
    answer: 'Navigate to the Complaints section in WorkLens, select the affected job, choose the violation type (e.g., Unfair Penalty, Missing Surge, Payment Withholding), and click "Generate Complaint". The tool drafts a legal-formatted grievance notice that you can email to platform nodal officers or labor forums.',
    tags: ['complaint generator', 'legal notice', 'grievance'],
    helpfulCount: 310,
  },
  {
    id: 'comp-2',
    category: 'complaints',
    question: 'Can I file a joint complaint with other workers affected by platform pay cuts?',
    answer: 'Yes! Collective complaints carry significantly higher weight. WorkLens allows exporting anonymized aggregated underpayment data to gig worker unions (like IFAT and KGWU) for collective bargaining.',
    tags: ['collective complaint', 'union', 'advocacy'],
    helpfulCount: 184,
  },

  // Account
  {
    id: 'acc-1',
    category: 'account',
    question: 'What can I do if my platform account was suddenly blocked or deactivated?',
    answer: 'Unfair automated deactivation without a fair hearing violates gig worker guidelines. 1. Submit an official appeal asking for exact reasons and log evidence.\n2. Attach your WorkLens fairness history & high completion rating.\n3. Escalate to the platform Ombudsman or Labor Commissioner office using our Rights template.',
    tags: ['deactivation', 'account blocked', 'appeal'],
    helpfulCount: 465,
  },
  {
    id: 'acc-2',
    category: 'account',
    question: 'How do I update my vehicle or driving license details without pending verification delays?',
    answer: 'Upload clear high-resolution photos of your RC book, DL, and Insurance in the platform partner app. Make sure vehicle registration numbers match perfectly to prevent automated OCR rejection.',
    tags: ['documents', 'verification', 'license'],
    helpfulCount: 142,
  },
];

// Platform Helplines
const PLATFORM_SUPPORTS = [
  { platform: 'Swiggy', phone: '080-67466746', email: 'support@swiggy.in', hours: '24/7 Partner Helpline' },
  { platform: 'Zomato', phone: '0124-6224444', email: 'delivery@zomato.com', hours: '24/7 Rider Support' },
  { platform: 'Uber', phone: '1800-103-0386', email: 'support.india@uber.com', hours: '24/7 Emergency Support' },
  { platform: 'Ola', phone: '080-37101888', email: 'partner.support@olacabs.com', hours: '24/7 Driver Care' },
  { platform: 'Rapido', fontColor: 'text-amber-500', phone: '080-45688900', email: 'captain@rapido.bike', hours: '8 AM - 10 PM Captain Support' },
  { platform: 'Porter', phone: '022-44104410', email: 'help@porter.in', hours: '24/7 Driver Helpline' },
];

export default function HelpDesk() {
  const navigate = useNavigate();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<FAQCategory>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>('earn-1');
  const [copiedFaqId, setCopiedFaqId] = useState<string | null>(null);

  // Modals & Drawers
  const [activeModal, setActiveModal] = useState<'support' | 'rights' | 'pay_delay' | null>(null);

  // AI Chat Assistant State
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; role: 'user' | 'assistant'; text: string; time: string }>>([
    {
      id: 'msg-1',
      role: 'assistant',
      text: 'Hello! I am your WorkLens AI Support Assistant. Ask me anything about earnings, underpayment disputes, safety policies, or gig worker rights.',
      time: 'Just now',
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Filtered FAQs
  const filteredFaqs = useMemo(() => {
    return FAQS.filter((faq) => {
      const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  // AI Chat Submit Handler
  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim()) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      role: 'user' as const,
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setIsTyping(true);

    // Simulate AI Response based on keywords
    setTimeout(() => {
      let responseText = '';
      const lower = query.toLowerCase();

      if (lower.includes('pay') || lower.includes('delay') || lower.includes('payout')) {
        responseText = 'Delayed payouts are typically caused by weekly bank cycle cutoff times or unverified IFSC codes. Check your platform app account section first. If pending past 48 hours, you can generate a formal Payment Delay Ticket via our "Payment Delay Help" quick action.';
      } else if (lower.includes('underpay') || lower.includes('fare') || lower.includes('low pay')) {
        responseText = 'WorkLens audits your distance driven, traffic time, fuel cost, and platform fees. Upload your order screenshot in the "Upload Job" tab to verify if your trip was underpaid compared to standard fair rate benchmarks.';
      } else if (lower.includes('deactivat') || lower.includes('block') || lower.includes('ban')) {
        responseText = 'Automated deactivations require explicit written reason under Indian Gig Worker Protection Guidelines. Submit an official appeal demanding your order logs and customer feedback metrics before escalating to the labor forum.';
      } else if (lower.includes('safe') || lower.includes('night') || lower.includes('sos')) {
        responseText = 'Stay safe! Make sure your WorkLens Emergency Contacts are configured under the "Safety" tab. In case of distress, tap the SOS button to instantly share live GPS tracking with emergency contacts and police helpline 112.';
      } else {
        responseText = `Regarding "${query}": We recommend reviewing our verified FAQ articles under the ${activeCategory !== 'all' ? activeCategory : 'Earnings'} section or generating a formal grievance notice via the Complaint Generator tool.`;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant' as const,
          text: responseText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsTyping(false);
    }, 700);
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFaqId(id);
    setTimeout(() => setCopiedFaqId(null), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8"
    >
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* HERO BANNER & SEARCH */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="relative rounded-3xl bg-gradient-to-br from-brand-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-10 shadow-xl overflow-hidden">
        {/* Background Decorative Blur Orbs */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-cyan-300 text-xs font-semibold">
            <LifeBuoy size={14} className="text-cyan-400" />
            <span>WORKLENS Help & Support Hub</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            How can we help you today?
          </h1>
          <p className="text-xs sm:text-base text-slate-300">
            Search for instant solutions, platform helplines, gig worker rights & AI assistance.
          </p>

          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto pt-2">
            <div className="relative flex items-center">
              <Search size={20} className="absolute left-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search common questions (e.g., payment delay, fuel costs, account block, SOS)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 sm:py-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white placeholder-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:bg-white/15 transition-all shadow-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Quick Search Suggestions */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
              <span className="text-[11px] text-slate-400">Popular:</span>
              {['Underpaid trip', 'Payment delay', 'Deactivation appeal', 'Night SOS'].map((term) => (
                <button
                  key={term}
                  onClick={() => setSearchQuery(term)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* EMERGENCY INDIAN HELPLINES BANNER */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-red-900 via-rose-900 to-slate-900 border border-red-500/30 text-white shadow-lg space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-500 text-white flex items-center justify-center font-bold shadow-md animate-pulse">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                Emergency & Crisis Helplines (India)
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/30 text-red-300 font-bold border border-red-400/30 uppercase tracking-wider">
                  24x7 Toll-Free
                </span>
              </h2>
              <p className="text-xs text-red-200/90">
                Tap any helpline to dial immediately in case of medical emergency, accident, or physical distress.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <a
            href="tel:112"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Police / Emergency</p>
            <p className="text-lg font-black text-white group-hover:scale-105 transition-transform">112</p>
            <span className="text-[10px] text-red-300">National Helpline</span>
          </a>

          <a
            href="tel:108"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Medical Ambulance</p>
            <p className="text-lg font-black text-white group-hover:scale-105 transition-transform">108 / 102</p>
            <span className="text-[10px] text-red-300">Disaster & Trauma</span>
          </a>

          <a
            href="tel:101"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Fire Force</p>
            <p className="text-lg font-black text-white group-hover:scale-105 transition-transform">101</p>
            <span className="text-[10px] text-red-300">Rescue & Safety</span>
          </a>

          <a
            href="tel:1091"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Women's Safety</p>
            <p className="text-lg font-black text-white group-hover:scale-105 transition-transform">1091</p>
            <span className="text-[10px] text-red-300">Harassment Protection</span>
          </a>

          <a
            href="tel:1033"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Highway Emergency</p>
            <p className="text-lg font-black text-white group-hover:scale-105 transition-transform">1033</p>
            <span className="text-[10px] text-red-300">NHAI Helpline</span>
          </a>

          <a
            href="tel:1800112500"
            className="p-3 rounded-2xl bg-white/10 hover:bg-red-500/30 border border-white/15 transition-all text-center group"
          >
            <p className="text-[10px] text-red-200 uppercase font-semibold">Gig Workers Union</p>
            <p className="text-sm font-black text-white group-hover:scale-105 transition-transform truncate">1800-11-2500</p>
            <span className="text-[10px] text-red-300">Welfare Board</span>
          </a>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* QUICK ACTIONS GRID */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
          <Zap size={16} className="text-brand-500" />
          Quick Support Actions
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Action 1: Generate Complaint */}
          <motion.button
            whileHover={{ y: -3 }}
            onClick={() => navigate('/complaints')}
            className="p-5 rounded-2xl bg-surface-card border border-surface-border hover:border-brand-300 shadow-xs hover:shadow-md transition-all text-left flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white transition-colors flex items-center justify-center">
                <FileText size={20} />
              </div>
              <ArrowRight size={16} className="text-ink-muted group-hover:text-brand-600 transition-colors" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink group-hover:text-brand-600 transition-colors">
                Generate Complaint
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                Draft legal grievance notices for underpaid trips & missing surge pay.
              </p>
            </div>
          </motion.button>

          {/* Action 2: Contact Platform Support */}
          <motion.button
            whileHover={{ y: -3 }}
            onClick={() => setActiveModal('support')}
            className="p-5 rounded-2xl bg-surface-card border border-surface-border hover:border-indigo-300 shadow-xs hover:shadow-md transition-all text-left flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors flex items-center justify-center">
                <PhoneCall size={20} />
              </div>
              <ExternalLink size={16} className="text-ink-muted group-hover:text-indigo-600 transition-colors" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink group-hover:text-indigo-600 transition-colors">
                Platform Helplines
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                Direct phone numbers & emails for Swiggy, Zomato, Uber & Ola support.
              </p>
            </div>
          </motion.button>

          {/* Action 3: Know Your Rights */}
          <motion.button
            whileHover={{ y: -3 }}
            onClick={() => setActiveModal('rights')}
            className="p-5 rounded-2xl bg-surface-card border border-surface-border hover:border-emerald-300 shadow-xs hover:shadow-md transition-all text-left flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors flex items-center justify-center">
                <Scale size={20} />
              </div>
              <ChevronRight size={16} className="text-ink-muted group-hover:text-emerald-600 transition-colors" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink group-hover:text-emerald-600 transition-colors">
                Know Your Rights
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                Indian labor guidelines, minimum wage rules & protection against illegal bans.
              </p>
            </div>
          </motion.button>

          {/* Action 4: Payment Delay Help */}
          <motion.button
            whileHover={{ y: -3 }}
            onClick={() => setActiveModal('pay_delay')}
            className="p-5 rounded-2xl bg-surface-card border border-surface-border hover:border-amber-300 shadow-xs hover:shadow-md transition-all text-left flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors flex items-center justify-center">
                <Clock size={20} />
              </div>
              <ChevronRight size={16} className="text-ink-muted group-hover:text-amber-600 transition-colors" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink group-hover:text-amber-600 transition-colors">
                Payment Delay Help
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                Step-by-step recovery workflow for overdue weekly payout deposits.
              </p>
            </div>
          </motion.button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* CATEGORY TABS & FAQ SECTION */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* ── LEFT 7 COLS: FAQ ACCORDION & CATEGORIES ── */}
        <div className="lg:col-span-7 space-y-6">

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-surface-card border border-surface-border text-ink-secondary hover:text-ink hover:bg-surface-muted'
                  }`}
                >
                  <Icon size={15} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* FAQ List Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <HelpCircle size={18} className="text-brand-500" />
              Frequently Asked Questions
              <span className="text-xs text-ink-muted font-normal">
                ({filteredFaqs.length} results)
              </span>
            </h3>
          </div>

          {/* FAQ Accordion Items */}
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 rounded-2xl bg-surface-card border border-surface-border text-center space-y-3">
                <Search size={32} className="mx-auto text-ink-muted" />
                <p className="text-sm font-semibold text-ink">No matching help articles found</p>
                <p className="text-xs text-ink-muted max-w-sm mx-auto">
                  Try searching for general keywords or ask our AI Support Assistant on the right.
                </p>
                <button
                  onClick={() => { setSearchQuery(''); setActiveCategory('all'); }}
                  className="px-4 py-2 rounded-xl bg-brand-50 text-brand-600 text-xs font-bold hover:bg-brand-100 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isOpen
                        ? 'bg-surface-card border-brand-300 shadow-sm'
                        : 'bg-surface-card border-surface-border hover:border-brand-200'
                    }`}
                  >
                    <button
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full p-4 text-left flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-1.5 rounded-lg mt-0.5 ${
                          isOpen ? 'bg-brand-100 text-brand-700' : 'bg-surface-muted text-ink-muted'
                        }`}>
                          <HelpCircle size={16} />
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-ink leading-snug">
                          {faq.question}
                        </span>
                      </div>
                      <ChevronDown
                        size={18}
                        className={`text-ink-muted transition-transform duration-200 flex-shrink-0 mt-1 ${
                          isOpen ? 'rotate-180 text-brand-600' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="px-4 pb-4 pt-1 border-t border-surface-border/60 text-xs text-ink-secondary leading-relaxed space-y-3">
                            <p className="whitespace-pre-line">{faq.answer}</p>

                            {/* Tags & Action Row */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                              <div className="flex items-center gap-1.5">
                                {faq.tags.map((tag) => (
                                  <span key={tag} className="text-[10px] px-2 py-0.5 rounded-md bg-surface-muted text-ink-muted font-medium">
                                    #{tag}
                                  </span>
                                ))}
                              </div>

                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => copyToClipboard(faq.id, faq.answer)}
                                  className="flex items-center gap-1 text-[11px] text-ink-muted hover:text-brand-600 transition-colors"
                                >
                                  {copiedFaqId === faq.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                                  <span>{copiedFaqId === faq.id ? 'Copied' : 'Copy'}</span>
                                </button>
                                <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                                  <ThumbsUp size={13} className="text-emerald-600" />
                                  <span>{faq.helpfulCount} found helpful</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* ── RIGHT 5 COLS: AI HELP CHAT CARD ── */}
        <div className="lg:col-span-5 space-y-6">

          {/* AI HELP CHAT CONTAINER */}
          <div className="rounded-3xl bg-surface-card border border-surface-border shadow-md flex flex-col h-[580px] overflow-hidden">

            {/* Chat Header */}
            <div className="p-4 bg-gradient-to-r from-brand-900 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center font-bold shadow-sm">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    WorkLens AI Assistant
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </h3>
                  <p className="text-[11px] text-slate-300">24/7 Instant Worker Rights & Help Chat</p>
                </div>
              </div>
            </div>

            {/* Chat Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-surface-muted/30">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-brand-600 text-white rounded-br-none shadow-xs'
                        : 'bg-surface-card border border-surface-border text-ink rounded-bl-none shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-ink-muted mt-1 px-1">{msg.time}</span>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 p-3 rounded-2xl bg-surface-card border border-surface-border text-xs text-ink-muted w-fit">
                  <RefreshCw size={14} className="animate-spin text-brand-500" />
                  <span>WorkLens AI is drafting solution...</span>
                </div>
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 bg-surface-card border-t border-surface-border flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                'Payout delayed by 3 days',
                'Unfair trip underpayment',
                'Account block appeal',
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSendMessage(chip)}
                  className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-600 hover:bg-brand-100 whitespace-nowrap transition-colors flex-shrink-0"
                >
                  + {chip}
                </button>
              ))}
            </div>

            {/* Chat Input Bar */}
            <div className="p-3 bg-surface-card border-t border-surface-border flex items-center gap-2">
              <input
                type="text"
                placeholder="Ask AI anything about your gig rights or earnings..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-muted border border-surface-border text-xs text-ink placeholder-ink-muted focus:outline-none focus:ring-1 focus:ring-brand-400"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputQuery.trim()}
                className="p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white transition-colors flex-shrink-0"
              >
                <Send size={16} />
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* MODALS: PLATFORM HELPLINES / RIGHTS / PAYMENT DELAY */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-card border border-surface-border rounded-3xl p-6 max-w-xl w-full shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setActiveModal(null)}
                className="absolute top-4 right-4 p-2 rounded-xl text-ink-muted hover:bg-surface-muted transition-colors"
              >
                <X size={18} />
              </button>

              {/* MODAL 1: PLATFORM HELPLINES */}
              {activeModal === 'support' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <PhoneCall size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">Official Platform Helplines</h3>
                      <p className="text-xs text-ink-muted">Direct emergency partner contacts & support emails</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {PLATFORM_SUPPORTS.map((item) => (
                      <div key={item.platform} className="p-3.5 rounded-2xl border border-surface-border bg-surface-muted/30 space-y-1">
                        <p className="text-xs font-bold text-ink">{item.platform}</p>
                        <p className="text-xs font-semibold text-brand-600 flex items-center gap-1">
                          <PhoneCall size={12} /> {item.phone}
                        </p>
                        <p className="text-[11px] text-ink-muted flex items-center gap-1">
                          <MessageSquare size={12} /> {item.email}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-medium">{item.hours}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODAL 2: KNOW YOUR RIGHTS */}
              {activeModal === 'rights' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Scale size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">Gig Worker Legal Rights in India</h3>
                      <p className="text-xs text-ink-muted">Key protections under Social Security Code & Guidelines</p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 text-xs text-ink-secondary leading-relaxed">
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200">
                      <h4 className="font-bold text-emerald-900 mb-1">1. Protection Against Unfair Deactivation</h4>
                      <p>Platforms cannot terminate partner accounts without providing written reasons, log evidence, and a 7-day appeal window.</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200">
                      <h4 className="font-bold text-blue-900 mb-1">2. Transparent Fare Structure & Deductions</h4>
                      <p>Workers have the legal right to see itemized breakdowns of base fare, distance rates, customer surge, and platform commission cuts.</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-200">
                      <h4 className="font-bold text-purple-900 mb-1">3. Mandatory Accident Insurance</h4>
                      <p>All active gig workers are entitled to platform-provided personal accident insurance and medical hospital cover.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* MODAL 3: PAYMENT DELAY HELP */}
              {activeModal === 'pay_delay' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Clock size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">Payment Delay Resolution Guide</h3>
                      <p className="text-xs text-ink-muted">Follow these 3 steps to recover overdue payout funds</p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="p-3.5 rounded-2xl bg-surface-muted border border-surface-border text-xs space-y-1">
                      <p className="font-bold text-ink">Step 1: Check IFSC & Bank Credentials</p>
                      <p className="text-ink-muted">Ensure your registered bank account has no name mismatch or pending KYC blocks in the partner app.</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-surface-muted border border-surface-border text-xs space-y-1">
                      <p className="font-bold text-ink">Step 2: Generate Formal Delay Dispute Notice</p>
                      <p className="text-ink-muted">Use WorkLens Complaint Generator to draft an official payment escalation email to the platform audit team.</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-surface-muted border border-surface-border text-xs space-y-1">
                      <p className="font-bold text-ink">Step 3: Escalate to Labor Helpline (1800-11-2500)</p>
                      <p className="text-ink-muted">If payout remains pending past 7 days, submit your WorkLens statement to the state gig welfare board.</p>
                    </div>

                    <button
                      onClick={() => { setActiveModal(null); navigate('/complaints'); }}
                      className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition-colors"
                    >
                      Draft Payment Complaint Notice Now →
                    </button>
                  </div>
                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
