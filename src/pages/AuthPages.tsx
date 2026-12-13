import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      });
      await setSession(res.token, res.user);
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-6">
      <div className="max-w-md w-full mx-auto bg-white border border-slate-200 rounded-xl p-8">
        <div className="mb-6">
          <Link to="/" className="font-display text-lg font-bold text-slate-950">SchemeSense AI</Link>
          <h1 className="font-display text-2xl font-bold text-slate-950 mt-4">Create Student Account</h1>
          <p className="text-sm text-slate-600 mt-1">Start matching government exams, scholarships, and daily study plans.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Priya Nair"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Register & Continue'}
          </button>
        </form>

        <p className="text-sm text-slate-600 mt-6 text-center">
          Already registered?{' '}
          <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'student' | 'admin'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [adminRequiresClaim, setAdminRequiresClaim] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ adminConfigured: boolean; requiresClaim: boolean }>('/api/auth/admin-status')
      .then((res) => setAdminRequiresClaim(res.requiresClaim))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'student') {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await setSession(res.token, res.user);
        navigate(res.user.onboardingCompleted ? '/dashboard' : '/onboarding');
      } else if (adminRequiresClaim) {
        const res = await apiRequest('/api/auth/admin-claim', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password }),
        });
        await setSession(res.token, res.user);
        navigate('/admin');
      } else {
        const res = await apiRequest('/api/auth/admin-login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await setSession(res.token, res.user);
        navigate('/admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoStudent = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/demo-student', { method: 'POST' });
      await setSession(res.token, res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to launch demo student');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-6">
      <div className="max-w-md w-full mx-auto bg-white border border-slate-200 rounded-xl p-8">
        <div className="mb-6">
          <Link to="/" className="font-display text-lg font-bold text-slate-950">SchemeSense AI</Link>
          <h1 className="font-display text-2xl font-bold text-slate-950 mt-4">Sign In to Workspace</h1>
        </div>

        {/* Role Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'student' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Student Portal
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'admin' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Portal
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}

        {mode === 'admin' && adminRequiresClaim && (
          <div className="mb-4 p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
            First-run setup: claim the initial administrator account below. Once claimed, this setup form locks permanently.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'admin' && adminRequiresClaim && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Administrator Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Platform Administrator"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === 'admin' ? 'admin@schemesense.in' : 'arjun.sharma@student.in'}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {mode === 'admin' && adminRequiresClaim ? 'Create Admin Password (min 8 chars)' : 'Password'}
            </label>
            <input
              type="password"
              required
              minLength={mode === 'admin' && adminRequiresClaim ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-slate-950 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Verifying...'
              : mode === 'admin' && adminRequiresClaim
              ? 'Claim Admin Account'
              : mode === 'admin'
              ? 'Sign In as Admin'
              : 'Sign In'}
          </button>
        </form>

        {mode === 'student' && (
          <div className="mt-5 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={handleDemoStudent}
              disabled={submitting}
              className="w-full py-2.5 px-4 border border-indigo-200 bg-indigo-50 text-indigo-800 text-sm font-semibold rounded-lg hover:bg-indigo-100 transition-colors"
            >
              Sign In with Demo Student (Arjun Sharma)
            </button>
            <p className="text-xs text-slate-500 text-center mt-4">
              New to SchemeSense AI?{' '}
              <Link to="/register" className="text-indigo-600 font-semibold hover:underline">
                Register here
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
