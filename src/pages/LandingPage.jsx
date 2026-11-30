import { useState } from 'react';
import {
  BrainCircuit,
  ShieldCheck,
  Repeat,
  Lightbulb,
  UserCheck,
  Lock,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function LandingPage() {
  const {
    loginWithEmail,
    registerCitizen,
    enterDemoPreview,
    isFirebaseClientConfigured,
  } = useAuth();

  const [authTab, setAuthTab] = useState('citizen-login'); // 'citizen-login' | 'citizen-register' | 'admin-login'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authTab === 'citizen-register') {
        if (displayName.trim().length < 2) {
          throw new Error('Please enter your full name (at least 2 characters).');
        }
        await registerCitizen({ displayName, email, password });
      } else {
        await loginWithEmail({ email, password });
      }
    } catch (err) {
      setError(
        err?.message || 'Authentication failed. Check your credentials and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">
                GrievanceIQ AI
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Intelligent Public Grievance &amp; Root Cause Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => enterDemoPreview('citizen')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Citizen Preview
            </button>
            <button
              type="button"
              onClick={() => enterDemoPreview('admin')}
              className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Admin Demo
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
        {/* Left Hero & Capabilities */}
        <section className="space-y-6 lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            AI-Assisted Civic &amp; Enterprise Grievance Operations
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Stop Solving the Same Complaint Twice.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            GrievanceIQ AI detects repeated complaint patterns across
            departments, surfaces probable root causes with transparent
            uncertainty, and empowers officers with human-approved preventive
            actions.
          </p>

          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <Repeat className="h-5 w-5 text-indigo-600" />
              <h2 className="mt-2.5 text-sm font-semibold text-slate-900">
                Repeat Detection
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Semantic clustering groups similar complaints even when worded
                differently.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              <h2 className="mt-2.5 text-sm font-semibold text-slate-900">
                Root Cause Insights
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Surfaces probable process or infrastructure failures with clear
                evidence.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="mt-2.5 text-sm font-semibold text-slate-900">
                Preventive Tracking
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Tracks permanent fixes with full audit logs and role-based
                approvals.
              </p>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('citizen-login');
                  setError('');
                }}
                className={`rounded-lg px-2 py-2 transition-colors ${
                  authTab === 'citizen-login'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Citizen Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('citizen-register');
                  setError('');
                }}
                className={`rounded-lg px-2 py-2 transition-colors ${
                  authTab === 'citizen-register'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('admin-login');
                  setError('');
                }}
                className={`rounded-lg px-2 py-2 transition-colors ${
                  authTab === 'admin-login'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin / Officer
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2">
              {authTab === 'admin-login' ? (
                <Lock className="h-4 w-4 text-indigo-600" />
              ) : (
                <UserCheck className="h-4 w-4 text-indigo-600" />
              )}
              <h2 className="text-base font-bold text-slate-900">
                {authTab === 'citizen-register'
                  ? 'Create Citizen Account'
                  : authTab === 'admin-login'
                    ? 'Officer / Administrator Sign In'
                    : 'Citizen Portal Sign In'}
              </h2>
            </div>

            {!isFirebaseClientConfigured && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Firebase Web Auth variables are not set yet. Use{' '}
                <strong>Admin Demo</strong> or <strong>Citizen Preview</strong>{' '}
                above to inspect the dashboard.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {authTab === 'citizen-register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isFirebaseClientConfigured}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : authTab === 'citizen-register'
                      ? 'Create Account'
                      : 'Sign In'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
