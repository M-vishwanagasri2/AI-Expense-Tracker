import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus, Sparkles, TrendingDown, TrendingUp, Wallet, Receipt,
  Trash2, Search, Calendar, Tag, CreditCard, Store, Lightbulb,
  AlertTriangle, CheckCircle, Info, X, ArrowRight, PieChart,
  Loader2, Target, Server, Cloud, LogOut,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import type { Expense, Budget } from './lib/supabase';
import {
  fetchBudgets, upsertBudget, deleteBudget, parseExpenseAI,
} from './lib/supabase';
import {
  parseExpenseInput, generateInsights, CATEGORIES, formatINR,
  type ParsedExpense, type Insight,
} from './lib/ai';
import { useAuth } from './lib/auth';
import LoginPage from './LoginPage';

const CATEGORY_COLORS: Record<string, string> = {
  'Food & Dining': '#f59e0b',
  'Groceries': '#16b07a',
  'Transport': '#3b82f6',
  'Shopping': '#ec4899',
  'Entertainment': '#8b5cf6',
  'Health & Fitness': '#f43f5e',
  'Bills & Utilities': '#14b8a6',
  'Travel': '#06b6d4',
  'Education': '#6366f1',
  'Subscriptions': '#f97316',
  'Income': '#22c55e',
  'Other': '#64748b',
};

type Tab = 'dashboard' | 'expenses' | 'insights' | 'budgets';
type ParseMode = 'server' | 'client';

type StatsType = {
  thisTotal: number;
  lastTotal: number;
  change: number;
  count: number;
  thisMonthCount: number;
  byCategory: Record<string, number>;
  avgPerExpense: number;
  totalBudget: number;
  budgetUsed: number;
};

export default function App() {
  const { session, loading: authLoading, signOut } = useAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950">
        <Loader2 className="h-8 w-8 animate-spin text-accent-400" />
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  return <DashboardApp session={session} onSignOut={signOut} />;
}

function DashboardApp({
  session, onSignOut,
}: {
  session: { user: { email?: string } };
  onSignOut: () => Promise<void>;
}) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [parseMode, setParseMode] = useState<ParseMode>('server');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('expense_date', { ascending: false });
    if (error) {
      console.error('Fetch error:', error);
    } else {
      setExpenses((data as Expense[]) || []);
    }
    setLoading(false);
  }, []);

  const loadBudgets = useCallback(async () => {
    const data = await fetchBudgets();
    setBudgets(data);
  }, []);

  useEffect(() => {
    fetchExpenses();
    loadBudgets();
  }, [fetchExpenses, loadBudgets]);

  const handleAdd = async (parsed: ParsedExpense, amount: number, notes?: string) => {
    const { error } = await supabase.from('expenses').insert({
      description: parsed.description,
      amount,
      category: parsed.category,
      expense_date: parsed.expenseDate,
      merchant: parsed.merchant,
      payment_method: parsed.paymentMethod,
      notes: notes || null,
    });
    if (error) {
      console.error('Insert error:', error);
      return false;
    }
    await fetchExpenses();
    return true;
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (!error) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    }
  };

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const matchesSearch =
        !searchQuery ||
        e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.merchant || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = filterCategory === 'all' || e.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchQuery, filterCategory]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = expenses.filter((e) => {
      const d = new Date(e.expense_date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const lastMonth = expenses.filter((e) => {
      const d = new Date(e.expense_date);
      const lm = new Date(now.getFullYear(), now.getMonth() - 1);
      return d.getMonth() === lm.getMonth() && d.getFullYear() === lm.getFullYear();
    });

    const thisTotal = thisMonth.reduce((s, e) => s + Number(e.amount), 0);
    const lastTotal = lastMonth.reduce((s, e) => s + Number(e.amount), 0);
    const change = lastTotal > 0 ? ((thisTotal - lastTotal) / lastTotal) * 100 : 0;

    const byCategory: Record<string, number> = {};
    for (const e of thisMonth) {
      byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount);
    }

    const totalBudget = budgets.reduce((s, b) => s + Number(b.monthly_limit), 0);
    const budgetUsed = totalBudget > 0 ? (thisTotal / totalBudget) * 100 : 0;

    return {
      thisTotal, lastTotal, change, count: expenses.length,
      thisMonthCount: thisMonth.length, byCategory,
      avgPerExpense: thisMonth.length > 0 ? thisTotal / thisMonth.length : 0,
      totalBudget, budgetUsed,
    };
  }, [expenses, budgets]);

  const insights = useMemo(() => generateInsights(expenses.map((e) => ({
    amount: Number(e.amount), category: e.category, description: e.description,
  }))), [expenses]);

  return (
    <div className="min-h-screen bg-ink-950 text-slate-200">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 via-accent-400 to-pink-500 shadow-lg shadow-accent-500/20">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-white">SpendAI</h1>
                <p className="text-xs text-slate-500">{session.user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1 rounded-lg border border-white/5 bg-ink-800 p-1 sm:flex">
                <button
                  onClick={() => setParseMode('server')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    parseMode === 'server' ? 'bg-accent-500/20 text-accent-300' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Server className="h-3 w-3" />Server
                </button>
                <button
                  onClick={() => setParseMode('client')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    parseMode === 'client' ? 'bg-accent-500/20 text-accent-300' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Cloud className="h-3 w-3" />Client
                </button>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent-500/20 transition-all hover:shadow-xl hover:shadow-accent-500/30 active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Expense</span>
              </button>
              <button
                onClick={onSignOut}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-slate-400 transition-colors hover:text-white hover:bg-ink-700"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="sticky top-16 z-30 border-b border-white/5 bg-ink-950/60 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 py-2 overflow-x-auto scrollbar-thin">
            {([
              { id: 'dashboard', label: 'Dashboard', icon: PieChart, color: 'text-cyan-400' },
              { id: 'expenses', label: 'Expenses', icon: Receipt, color: 'text-brand-400' },
              { id: 'budgets', label: 'Budgets', icon: Target, color: 'text-pink-400' },
              { id: 'insights', label: 'AI Insights', icon: Lightbulb, color: 'text-accent-300' },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                    tab === t.id
                      ? 'bg-white/10 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${tab === t.id ? t.color : ''}`} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex h-96 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-accent-400" />
          </div>
        ) : (
          <>
            {tab === 'dashboard' && <Dashboard stats={stats} expenses={expenses} budgets={budgets} />}
            {tab === 'expenses' && (
              <ExpenseList
                expenses={filtered} totalCount={expenses.length}
                searchQuery={searchQuery} setSearchQuery={setSearchQuery}
                filterCategory={filterCategory} setFilterCategory={setFilterCategory}
                onDelete={handleDelete}
              />
            )}
            {tab === 'budgets' && <BudgetsView budgets={budgets} stats={stats} onRefresh={loadBudgets} />}
            {tab === 'insights' && <InsightsView insights={insights} stats={stats} />}
          </>
        )}
      </main>

      {showAddModal && (
        <AddExpenseModal onClose={() => setShowAddModal(false)} onAdd={handleAdd} parseMode={parseMode} />
      )}
    </div>
  );
}

function StatCard({
  label, value, icon: Icon, sub, trend, gradient,
}: {
  label: string; value: string; icon: React.ElementType;
  sub?: string; trend?: 'up' | 'down' | null; gradient: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/5 bg-ink-900 p-5 transition-all hover:border-white/10">
      <div className={`absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40 ${gradient}`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-white">{value}</p>
          {sub && (
            <div className="mt-1 flex items-center gap-1.5 text-xs">
              {trend === 'up' && <TrendingUp className="h-3.5 w-3.5 text-coral-400" />}
              {trend === 'down' && <TrendingDown className="h-3.5 w-3.5 text-brand-400" />}
              <span className={trend === 'up' ? 'text-coral-400' : trend === 'down' ? 'text-brand-400' : 'text-slate-500'}>
                {sub}
              </span>
            </div>
          )}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 transition-colors group-hover:bg-white/10 ${gradient.replace('bg-', 'text-').replace('/20', '')}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function Dashboard({ stats, expenses, budgets }: { stats: StatsType; expenses: Expense[]; budgets: Budget[] }) {
  const categoryData = Object.entries(stats.byCategory).sort(([, a], [, b]) => b - a).slice(0, 6);
  const maxCat = categoryData.length > 0 ? categoryData[0][1] : 1;

  const last7 = useMemo(() => {
    const days: { label: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const total = expenses.filter((e) => e.expense_date === key).reduce((s, e) => s + Number(e.amount), 0);
      days.push({ label: d.toLocaleDateString('en', { weekday: 'short' }), total });
    }
    return days;
  }, [expenses]);

  const maxDay = Math.max(...last7.map((d) => d.total), 1);
  const recent = expenses.slice(0, 5);

  const budgetProgress = useMemo(() => {
    return budgets.map((b) => {
      const spent = stats.byCategory[b.category] || 0;
      const pct = Number(b.monthly_limit) > 0 ? (spent / Number(b.monthly_limit)) * 100 : 0;
      return { ...b, spent, pct: Math.min(pct, 100), over: pct > 100 };
    });
  }, [budgets, stats.byCategory]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="This Month" value={formatINR(stats.thisTotal)} icon={Wallet}
          sub={`${stats.change >= 0 ? '+' : ''}${stats.change.toFixed(1)}% vs last month`}
          trend={stats.change > 0 ? 'up' : stats.change < 0 ? 'down' : null}
          gradient="bg-brand-500/20" />
        <StatCard label="Last Month" value={formatINR(stats.lastTotal)} icon={Calendar} sub="Previous period" gradient="bg-cyan-500/20" />
        <StatCard label="Transactions" value={String(stats.count)} icon={Receipt} sub={`${stats.thisMonthCount} this month`} gradient="bg-pink-500/20" />
        <StatCard label="Avg / Expense" value={formatINR(stats.avgPerExpense)} icon={Tag} sub="This month average" gradient="bg-accent-500/20" />
      </div>

      {stats.totalBudget > 0 && (
        <div className="rounded-2xl border border-white/5 bg-ink-900 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-pink-400" />
              <h3 className="font-display text-sm font-semibold text-white">Monthly Budget</h3>
            </div>
            <span className={`text-sm font-medium ${stats.budgetUsed > 100 ? 'text-coral-400' : stats.budgetUsed > 80 ? 'text-amber-400' : 'text-brand-400'}`}>
              {stats.budgetUsed.toFixed(0)}% used
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/5">
            <div className={`h-full rounded-full transition-all duration-500 ${stats.budgetUsed > 100 ? 'bg-coral-500' : stats.budgetUsed > 80 ? 'bg-amber-500' : 'bg-gradient-to-r from-brand-500 to-accent-500'}`}
              style={{ width: `${Math.min(stats.budgetUsed, 100)}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>{formatINR(stats.thisTotal)} spent</span>
            <span>{formatINR(stats.totalBudget)} budgeted</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-ink-900 p-6">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">Last 7 Days</h3>
          <div className="flex items-end justify-between gap-2 h-40">
            {last7.map((day, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div className="w-full rounded-t-md bg-gradient-to-t from-accent-600 via-brand-500 to-cyan-400 transition-all duration-500 hover:opacity-80"
                    style={{ height: `${(day.total / maxDay) * 100}%`, minHeight: day.total > 0 ? '4px' : '2px' }}
                    title={formatINR(day.total)} />
                </div>
                <span className="text-[10px] text-slate-500">{day.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-ink-900 p-6">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">By Category (This Month)</h3>
          {categoryData.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No data yet</p>
          ) : (
            <div className="space-y-3">
              {categoryData.map(([cat, amt]) => (
                <div key={cat}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-300">{cat}</span>
                    <span className="font-medium text-white">{formatINR(amt)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${(amt / maxCat) * 100}%`, backgroundColor: CATEGORY_COLORS[cat] || '#64748b' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {budgetProgress.length > 0 && (
        <div className="rounded-2xl border border-white/5 bg-ink-900 p-6">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">Budget Progress</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {budgetProgress.map((b) => (
              <div key={b.id} className="rounded-lg border border-white/5 bg-ink-800 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-300">{b.category}</span>
                  <span className={`font-medium ${b.over ? 'text-coral-400' : b.pct > 80 ? 'text-amber-400' : 'text-slate-400'}`}>
                    {formatINR(b.spent)} / {formatINR(Number(b.monthly_limit))}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div className={`h-full rounded-full transition-all duration-500 ${b.over ? 'bg-coral-500' : b.pct > 80 ? 'bg-amber-500' : 'bg-gradient-to-r from-brand-500 to-accent-500'}`}
                    style={{ width: `${b.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-white/5 bg-ink-900 p-6">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Recent Transactions</h3>
        {recent.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="mx-auto h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm text-slate-500">No expenses yet. Click "Add Expense" to get started.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-lg p-2.5 transition-colors hover:bg-white/5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold"
                  style={{ backgroundColor: `${CATEGORY_COLORS[e.category] || '#64748b'}20`, color: CATEGORY_COLORS[e.category] || '#64748b' }}>
                  {e.category.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{e.description}</p>
                  <p className="text-xs text-slate-500">{e.category} · {new Date(e.expense_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</p>
                </div>
                <span className="font-display text-sm font-semibold text-white">{formatINR(Number(e.amount))}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ExpenseList({
  expenses, totalCount, searchQuery, setSearchQuery, filterCategory, setFilterCategory, onDelete,
}: {
  expenses: Expense[]; totalCount: number; searchQuery: string; setSearchQuery: (v: string) => void;
  filterCategory: string; setFilterCategory: (v: string) => void; onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search expenses..."
            className="w-full rounded-xl border border-white/10 bg-ink-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-colors focus:border-accent-400/50" />
        </div>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border border-white/10 bg-ink-900 px-4 py-2.5 text-sm text-white outline-none focus:border-accent-400/50">
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <p className="text-xs text-slate-500">{expenses.length} of {totalCount} expenses</p>

      {expenses.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-ink-900 py-16 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-sm text-slate-500">No matching expenses found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map((e) => (
            <div key={e.id} className="group flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900 p-4 transition-all hover:border-white/10 animate-slide-up">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                style={{ backgroundColor: `${CATEGORY_COLORS[e.category] || '#64748b'}20`, color: CATEGORY_COLORS[e.category] || '#64748b' }}>
                {e.category.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{e.description}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Tag className="h-3 w-3" />{e.category}</span>
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(e.expense_date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  {e.merchant && <span className="flex items-center gap-1"><Store className="h-3 w-3" />{e.merchant}</span>}
                  {e.payment_method && <span className="flex items-center gap-1"><CreditCard className="h-3 w-3" />{e.payment_method}</span>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-semibold text-white">{formatINR(Number(e.amount))}</span>
                <button onClick={() => onDelete(e.id)}
                  className="rounded-lg p-1.5 text-slate-600 opacity-0 transition-all hover:bg-coral-500/10 hover:text-coral-400 group-hover:opacity-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BudgetsView({ budgets, stats, onRefresh }: { budgets: Budget[]; stats: StatsType; onRefresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [formCategory, setFormCategory] = useState<string>(CATEGORIES[0]);
  const [formLimit, setFormLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    const limit = parseFloat(formLimit);
    if (isNaN(limit) || limit <= 0) return;
    setSaving(true);
    await upsertBudget(formCategory, limit);
    setSaving(false);
    setFormLimit('');
    setShowForm(false);
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteBudget(id);
    onRefresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10">
            <Target className="h-6 w-6 text-pink-400" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">Monthly Budgets</h2>
            <p className="text-sm text-slate-400">Set spending limits per category</p>
          </div>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-accent-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/20 transition-all hover:shadow-xl active:scale-95">
          <Plus className="h-4 w-4" /><span className="hidden sm:inline">Set Budget</span>
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-white/5 bg-ink-900 p-5 animate-slide-up">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
              <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-white outline-none focus:border-accent-400/50">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Monthly Limit (₹)</label>
              <input type="number" step="1" value={formLimit} onChange={(e) => setFormLimit(e.target.value)} placeholder="e.g. 5000"
                className="w-full rounded-lg border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-white placeholder-slate-600 outline-none focus:border-accent-400/50" />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 hover:bg-white/10">Cancel</button>
            <button onClick={handleSubmit} disabled={saving || !formLimit}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-pink-500 to-accent-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Save Budget
            </button>
          </div>
        </div>
      )}

      {budgets.length === 0 && !showForm ? (
        <div className="rounded-2xl border border-white/5 bg-ink-900 py-16 text-center">
          <Target className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-sm text-slate-500">No budgets set. Click "Set Budget" to create one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const spent = stats.byCategory[b.category] || 0;
            const pct = Number(b.monthly_limit) > 0 ? (spent / Number(b.monthly_limit)) * 100 : 0;
            const over = pct > 100;
            const near = pct > 80 && pct <= 100;
            return (
              <div key={b.id} className="group rounded-2xl border border-white/5 bg-ink-900 p-5 transition-all hover:border-white/10">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
                      style={{ backgroundColor: `${CATEGORY_COLORS[b.category] || '#64748b'}20`, color: CATEGORY_COLORS[b.category] || '#64748b' }}>
                      {b.category.charAt(0)}
                    </div>
                    <span className="text-sm font-medium text-white">{b.category}</span>
                  </div>
                  <button onClick={() => handleDelete(b.id)}
                    className="rounded-lg p-1.5 text-slate-600 opacity-0 transition-all hover:bg-coral-500/10 hover:text-coral-400 group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/5">
                  <div className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-coral-500' : near ? 'bg-amber-500' : 'bg-gradient-to-r from-brand-500 to-accent-500'}`}
                    style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-400">{formatINR(spent)} spent</span>
                  <span className={`font-medium ${over ? 'text-coral-400' : near ? 'text-amber-400' : 'text-slate-400'}`}>{formatINR(Number(b.monthly_limit))} limit</span>
                </div>
                {over && <p className="mt-2 text-xs text-coral-400">Over budget by {formatINR(spent - Number(b.monthly_limit))}</p>}
                {near && <p className="mt-2 text-xs text-amber-400">Approaching limit — {formatINR(Number(b.monthly_limit) - spent)} remaining</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InsightsView({ insights, stats }: { insights: Insight[]; stats: StatsType }) {
  const iconMap = { warning: AlertTriangle, info: Info, positive: CheckCircle };
  const colorMap = {
    warning: 'border-amber-500/30 bg-amber-500/5 text-amber-400',
    info: 'border-cyan-500/30 bg-cyan-500/5 text-cyan-400',
    positive: 'border-brand-500/30 bg-brand-500/5 text-brand-400',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-accent-500/20 bg-gradient-to-br from-accent-500/10 via-pink-500/5 to-cyan-500/10 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500 to-pink-500 shadow-lg shadow-accent-500/30">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">AI Spending Analysis</h2>
            <p className="text-sm text-slate-400">Automatic insights based on your {stats.count} transactions</p>
          </div>
        </div>
      </div>

      {insights.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-ink-900 py-16 text-center">
          <Lightbulb className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-sm text-slate-500">Add some expenses to get AI-powered insights.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {insights.map((ins, i) => {
            const Icon = iconMap[ins.type];
            return (
              <div key={i} className={`rounded-2xl border p-5 ${colorMap[ins.type]} animate-slide-up`} style={{ animationDelay: `${i * 80}ms` }}>
                <div className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">{ins.title}</h3>
                    <p className="mt-1 text-sm text-slate-400">{ins.message}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {Object.keys(stats.byCategory).length > 0 && (
        <div className="rounded-2xl border border-white/5 bg-ink-900 p-6">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">Spending Distribution</h3>
          <div className="space-y-2.5">
            {Object.entries(stats.byCategory).sort(([, a], [, b]) => b - a).map(([cat, amt]) => {
              const total = Object.values(stats.byCategory).reduce((s, v) => s + v, 0);
              const pct = total > 0 ? (amt / total) * 100 : 0;
              return (
                <div key={cat} className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] || '#64748b' }} />
                  <span className="flex-1 text-sm text-slate-300">{cat}</span>
                  <span className="text-sm font-medium text-white">{pct.toFixed(1)}%</span>
                  <span className="w-24 text-right text-sm text-slate-500">{formatINR(amt)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function AddExpenseModal({ onClose, onAdd, parseMode }: { onClose: () => void; onAdd: (p: ParsedExpense, a: number, n?: string) => Promise<boolean>; parseMode: ParseMode }) {
  const [input, setInput] = useState('');
  const [parsed, setParsed] = useState<ParsedExpense | null>(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  const handleParse = async () => {
    if (!input.trim()) return;
    setParsing(true);
    setError('');
    if (parseMode === 'server') {
      const result = await parseExpenseAI(input, false);
      if (result && result.parsed) {
        const p = result.parsed;
        setParsed({ description: p.description, amount: p.amount, category: p.category, merchant: p.merchant, paymentMethod: p.paymentMethod, expenseDate: p.expenseDate, confidence: p.confidence });
        setCategory(p.category);
        if (p.amount) setAmount(p.amount.toFixed(2));
      } else {
        setError('Server parsing failed. Try switching to Client mode.');
      }
    } else {
      const result = parseExpenseInput(input);
      setParsed(result);
      setCategory(result.category);
      if (result.amount) setAmount(result.amount.toFixed(2));
    }
    setParsing(false);
  };

  const handleSubmit = async () => {
    setError('');
    const amt = parseFloat(amount);
    if (!parsed || isNaN(amt) || amt <= 0) { setError('Please enter a valid amount.'); return; }
    setSaving(true);
    const ok = await onAdd({ ...parsed, category }, amt, notes);
    setSaving(false);
    if (ok) onClose();
    else setError('Failed to save. Please try again.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-ink-900 p-6 animate-scale-in">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent-400" />
            <h2 className="font-display text-lg font-bold text-white">Add Expense</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500">Describe your expense (AI will parse it)</label>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. Spent ₹450 at Swiggy on lunch today via UPI" rows={2}
            className="w-full resize-none rounded-xl border border-white/10 bg-ink-800 p-3 text-sm text-white placeholder-slate-600 outline-none transition-colors focus:border-accent-400/50" />
          <button onClick={handleParse} disabled={!input.trim() || parsing}
            className="mt-2 flex items-center gap-2 rounded-lg bg-accent-500/10 px-3 py-2 text-xs font-medium text-accent-300 transition-colors hover:bg-accent-500/20 disabled:opacity-40">
            {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Parse with AI {parseMode === 'server' ? '(Server)' : '(Client)'}
          </button>
        </div>

        {parsed && (
          <div className="mb-4 space-y-3 rounded-xl border border-white/5 bg-ink-800 p-4 animate-slide-up">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1 rounded-md bg-brand-500/10 px-2 py-0.5 text-brand-400"><Sparkles className="h-3 w-3" /> {Math.round(parsed.confidence * 100)}% confidence</span>
              {parseMode === 'server' && <span className="flex items-center gap-1 rounded-md bg-cyan-500/10 px-2 py-0.5 text-cyan-400"><Server className="h-3 w-3" /> Parsed on server</span>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Amount (₹)</label>
              <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-white/5 bg-ink-700 px-3 py-2 text-sm text-white outline-none focus:border-accent-400/50" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-white/5 bg-ink-700 px-3 py-2 text-sm text-white outline-none focus:border-accent-400/50">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {parsed.merchant && <span className="flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-slate-300"><Store className="h-3 w-3" />{parsed.merchant}</span>}
              {parsed.paymentMethod && <span className="flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-slate-300"><CreditCard className="h-3 w-3" />{parsed.paymentMethod}</span>}
              <span className="flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-slate-300"><Calendar className="h-3 w-3" />{new Date(parsed.expenseDate).toLocaleDateString()}</span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Notes (optional)</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a note..."
                className="w-full rounded-lg border border-white/5 bg-ink-700 px-3 py-2 text-sm text-white placeholder-slate-600 outline-none focus:border-accent-400/50" />
            </div>
          </div>
        )}

        {error && <div className="mb-3 rounded-lg bg-coral-500/10 px-3 py-2 text-xs text-coral-400">{error}</div>}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10">Cancel</button>
          <button onClick={handleSubmit} disabled={!parsed || saving}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent-500/20 hover:shadow-xl disabled:opacity-40">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" />Save Expense</>}
          </button>
        </div>
      </div>
    </div>
  );
}
