import { useState } from 'react';
import {
  Sparkles, Mail, Lock, ArrowRight, Loader2, Wallet, PieChart,
} from 'lucide-react';
import { useAuth } from './lib/auth';

export default function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const fn = mode === 'login' ? signIn : signUp;
    const { error } = await fn(email, password);

    setLoading(false);
    if (error) {
      setError(error);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-950">
      {/* Animated gradient blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-accent-500/30 blur-3xl animate-float" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-pink-500/20 blur-3xl animate-float" />
        <div className="absolute right-1/4 bottom-1/4 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl animate-float-slow" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 via-accent-400 to-pink-500 shadow-2xl shadow-accent-500/30 animate-gradient">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h1 className="font-display text-3xl font-bold text-white">SpendAI</h1>
            <p className="mt-1 text-sm text-slate-400">AI-Powered Expense Tracker</p>
          </div>

          {/* Card */}
          <div className="rounded-3xl border border-white/10 bg-ink-900/60 p-8 backdrop-blur-xl animate-scale-in">
            {/* Tab toggle */}
            <div className="mb-6 flex rounded-xl bg-ink-800 p-1">
              <button
                onClick={() => { setMode('login'); setError(''); }}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-brand-500 to-accent-500 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setMode('signup'); setError(''); }}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-brand-500 to-accent-500 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-ink-800 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-colors focus:border-accent-400/50 focus:ring-2 focus:ring-accent-400/20"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-ink-800 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-colors focus:border-accent-400/50 focus:ring-2 focus:ring-accent-400/20"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-coral-500/10 px-4 py-2.5 text-sm text-coral-400 animate-fade-in">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 py-3 text-sm font-semibold text-white shadow-lg shadow-accent-500/30 transition-all hover:shadow-xl hover:shadow-accent-500/40 active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In' : 'Create Account'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-500">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}
                className="font-medium text-accent-400 hover:text-accent-300"
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>

          {/* Feature highlights */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: Sparkles, label: 'AI Parsing', color: 'text-brand-400' },
              { icon: PieChart, label: 'Insights', color: 'text-accent-400' },
              { icon: Wallet, label: 'Budgets', color: 'text-pink-400' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.label} className="flex flex-col items-center gap-2 rounded-2xl border border-white/5 bg-ink-900/40 p-4 text-center">
                  <Icon className={`h-5 w-5 ${f.color}`} />
                  <span className="text-xs text-slate-400">{f.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
