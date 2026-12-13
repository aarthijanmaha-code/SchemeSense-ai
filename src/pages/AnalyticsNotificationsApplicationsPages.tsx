import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Bell, CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function PerformanceAnalyticsPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<any>('/api/analytics')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Performance Analytics" breadcrumb="Daily Study & Tests / Analytics & Weak Topics">
      {loading || !data ? (
        <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total Study Hours</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {data.summary.totalStudyHours} hrs
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">{data.summary.streakDays} day active streak</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Quizzes Attended</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {data.summary.totalQuizzes}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">Avg score: {data.summary.avgQuizScore}%</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Revision Completion</p>
              <p className="font-display text-2xl font-bold text-indigo-700 tabular-nums mt-1">
                {data.summary.revisionCompletionRate}%
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {data.summary.completedRevisions} / {data.summary.totalRevisions} sessions
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Mock Tests Completed</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {data.summary.mockTestsTaken}
              </p>
              <p className="text-xs text-slate-500 mt-1">Timed full & sectional</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-slate-950 mb-4">Weekly Study Minutes (Last 7 Days)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklyStudy}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="minutes" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-slate-950 mb-4">Subject Mastery (%)</h2>
              <div className="h-64">
                {data.subjectPerformance?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.subjectPerformance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <YAxis dataKey="subject" type="category" width={130} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="mastery" fill="#0f172a" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Complete a quiz to view subject mastery chart.
                  </div>
                )}
              </div>
            </div>
          </div>

          {data.quizTrend?.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-slate-950 mb-4">Quiz Score Progression (%)</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.quizTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="percentage" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Weak & Strong Topics + Gemini Recommendations */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-950 mb-3">Weak Topics (&lt;70%)</h3>
              {data.weakTopics?.length === 0 ? (
                <p className="text-xs text-slate-500">No weak topics flagged right now.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.weakTopics.map((w: any) => (
                    <div key={w._id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{w.topic}</p>
                        <p className="text-[11px] text-rose-700">{w.classification}</p>
                      </div>
                      <span className="font-mono text-xs font-bold text-rose-700 tabular-nums">{w.masteryPercent}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-950 mb-3">Strong Topics (&ge;70%)</h3>
              {data.strongTopics?.length === 0 ? (
                <p className="text-xs text-slate-500">Keep practicing daily to build topic mastery.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.strongTopics.map((s: any) => (
                    <div key={s._id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{s.topic}</p>
                        <p className="text-[11px] text-emerald-700">{s.classification}</p>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">{s.masteryPercent}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-indigo-950 mb-2">Gemini Improvement Plan</h3>
              <p className="text-xs text-indigo-900 leading-relaxed mb-3">{data.recommendations?.summary}</p>
              <ul className="list-disc list-inside space-y-1.5 text-xs text-indigo-950">
                {(data.recommendations?.actionItems || []).map((a: string, i: number) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export function NotificationsPage() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [portalFilter, setPortalFilter] = useState('All');

  useEffect(() => {
    const params = new URLSearchParams();
    if (portalFilter !== 'All') params.set('portal', portalFilter);
    apiRequest<{ officialAlerts: any[] }>(`/api/notifications?${params.toString()}`).then((r) =>
      setAlerts(r.officialAlerts || [])
    );
  }, [portalFilter]);

  const content = (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-1.5">
        {['All', 'UPSC', 'SSC', 'IBPS', 'RRB', 'TNPSC', 'NSP'].map((p) => (
          <button
            key={p}
            onClick={() => setPortalFilter(p)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              portalFilter === p ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {alerts.map((n) => (
          <div key={n._id} className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-semibold text-indigo-700">
                <Bell className="w-3.5 h-3.5" />
                {n.portal} · {n.type}
              </span>
              <span className="tabular-nums">
                Published {n.publicationDate} · Last Checked {n.lastCheckedDate} · {n.verificationStatus}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-950 mt-2">{n.title}</h2>
            <p className="text-sm text-slate-700 mt-2 leading-relaxed">{n.summary}</p>
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-amber-800 font-semibold tabular-nums">
                {n.applicationDeadline ? `Application Deadline: ${n.applicationDeadline}` : 'Ongoing Official Notice'}
              </span>
              <a
                href={n.officialSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
              >
                Verify Official Source <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="Official Notification Tracker" breadcrumb="Overview / Verified Portal Alerts">
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="font-display text-lg font-bold text-slate-950 whitespace-nowrap">SchemeSense AI</Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link to="/exams" className="hover:text-indigo-700 whitespace-nowrap">Exams</Link>
            <Link to="/scholarships" className="hover:text-indigo-700 whitespace-nowrap">Scholarships</Link>
            <Link to="/notifications" className="text-indigo-700 font-semibold whitespace-nowrap">Notifications</Link>
            <Link to="/login" className="hover:text-indigo-700 whitespace-nowrap">Daily Study</Link>
          </nav>
          <Link to="/register" className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg whitespace-nowrap">
            Get Started
          </Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="font-display text-2xl font-bold text-slate-950 mb-6">Official Notification Tracker</h1>
        {content}
      </main>
    </div>
  );
}

export function ApplicationTrackerPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [opportunityType, setOpportunityType] = useState<'exam' | 'scholarship'>('exam');
  const [deadline, setDeadline] = useState('2026-10-31');

  const load = () => {
    apiRequest<{ applications: any[] }>('/api/applications').then((r) => setApplications(r.applications || []));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (app: any, status: string) => {
    await apiRequest('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ id: app._id, status }),
    });
    load();
  };

  const toggleChecklistItem = async (app: any, idx: number) => {
    const nextList = [...(app.checklist || [])];
    nextList[idx].completed = !nextList[idx].completed;
    await apiRequest('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ id: app._id, checklist: nextList }),
    });
    load();
  };

  const addCustomTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    await apiRequest('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        opportunityType,
        opportunityId: `custom-${Date.now()}`,
        title,
        organization,
        deadline,
        status: 'Preparing',
      }),
    });
    setTitle('');
    setOrganization('');
    load();
  };

  const removeApp = async (id: string) => {
    await apiRequest(`/api/applications/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <DashboardLayout title="Application Tracker" breadcrumb="Overview / Saved & Submitted Applications">
      <div className="space-y-6">
        <form onSubmit={addCustomTracker} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-slate-700 mb-1">Exam or Scholarship Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SSC CGL 2026 Tier-I"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-medium text-slate-700 mb-1">Organization / Portal</label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="SSC / NSP"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="w-36">
            <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
            <select
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="exam">Exam</option>
              <option value="scholarship">Scholarship</option>
            </select>
          </div>
          <div className="w-40">
            <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> Add Tracker
          </button>
        </form>

        <div className="grid md:grid-cols-2 gap-5">
          {applications.map((app) => (
            <div key={app._id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 capitalize">
                    {app.opportunityType} · {app.organization || 'Official Portal'} · Deadline {app.deadline || 'N/A'}
                  </p>
                  <h2 className="font-display text-base font-bold text-slate-950 mt-1">{app.title}</h2>
                </div>
                <button onClick={() => removeApp(app._id)} className="p-1.5 text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Application Stage</label>
                <select
                  value={app.status}
                  onChange={(e) => updateStatus(app, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                >
                  {['Saved', 'Preparing', 'Documents Ready', 'Submitted', 'Admit Card Issued', 'Result Awaited'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Document & Form Checklist</p>
                {(app.checklist || []).map((item: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => toggleChecklistItem(app, idx)}
                    className="w-full text-left flex items-center gap-2 text-xs text-slate-700 hover:text-slate-950"
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${item.completed ? 'text-emerald-600' : 'text-slate-300'}`} />
                    <span className={item.completed ? 'line-through text-slate-400' : ''}>{item.item}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
