import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { apiRequest } from '../services/api';

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<any | null>(null);

  useEffect(() => {
    apiRequest<any>('/api/admin/overview').then(setOverview);
  }, []);

  return (
    <DashboardLayout title="Admin Overview" breadcrumb="Administration / Platform Control">
      {!overview ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Registered Students</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">{overview.stats.students}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Verified Exams</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">{overview.stats.exams}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Scholarships</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">{overview.stats.scholarships}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Question Bank</p>
              <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">{overview.stats.questions}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Pending AI Review</p>
              <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">{overview.stats.pendingQuestions}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-bold text-slate-950 mb-4">Recent Admin Audit Logs</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {(overview.auditLogs || []).map((log: any) => (
                <div key={log._id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900">{log.action}</span>
                    <span className="text-slate-500 ml-2">({log.targetCollection}) — {log.details}</span>
                  </div>
                  <span className="text-slate-500 tabular-nums">{log.adminEmail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminExamManagementPage() {
  const [exams, setExams] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: '',
    category: 'SSC',
    state: 'All India',
    conductingOrg: '',
    qualification: 'Graduate',
    ageLimitText: '18 to 30 years',
    ageRelaxationSummary: 'OBC: +3 yrs | SC/ST: +5 yrs',
    applicationDeadline: '2026-11-30',
    examDate: '2027-01-20',
    officialNotificationUrl: 'https://ssc.gov.in',
    officialApplicationUrl: 'https://ssc.gov.in',
    minQualification: 'Graduate',
    minAge: 18,
    maxAgeGeneral: 30,
  });

  const load = () => {
    apiRequest<{ exams: any[] }>('/api/exams').then((r) => setExams(r.exams || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/exams', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, name: '', conductingOrg: '' });
    load();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/exams/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <DashboardLayout title="Admin Exam Management" breadcrumb="Administration / Exams & Eligibility Rules">
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <h2 className="font-display text-base font-bold text-slate-950 mb-2">Add Verified Exam</h2>
          <input
            type="text"
            required
            placeholder="Exam Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Conducting Organization"
            value={form.conductingOrg}
            onChange={(e) => setForm({ ...form, conductingOrg: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {['UPSC', 'SSC', 'Banking', 'Railway', 'Defence', 'Teaching', 'TNPSC', 'State PSC', 'Police', 'Central Govt', 'State Govt'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="State / All India"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Min Age"
              value={form.minAge}
              onChange={(e) => setForm({ ...form, minAge: Number(e.target.value) })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
            />
            <input
              type="number"
              placeholder="Max Age (Gen)"
              value={form.maxAgeGeneral}
              onChange={(e) => setForm({ ...form, maxAgeGeneral: Number(e.target.value) })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
            />
          </div>
          <input
            type="date"
            value={form.applicationDeadline}
            onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
          />
          <input
            type="url"
            value={form.officialNotificationUrl}
            onChange={(e) => setForm({ ...form, officialNotificationUrl: e.target.value })}
            placeholder="Official Notification URL"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> Save Exam & Rules
          </button>
        </form>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-950 mb-4">Published Exams ({exams.length})</h2>
          <div className="divide-y divide-slate-100">
            {exams.map((ex) => (
              <div key={ex._id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{ex.category} · {ex.state} · Deadline {ex.applicationDeadline}</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{ex.name}</p>
                </div>
                <button
                  onClick={() => handleDelete(ex._id)}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-md"
                  title="Delete exam"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminScholarshipManagementPage() {
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: '',
    provider: '',
    type: 'Central Government',
    state: 'All India',
    benefitAmount: 'INR 25,000 / year',
    maxAnnualIncome: 500000,
    applicationDeadline: '2026-12-15',
    officialWebsite: 'https://scholarships.gov.in',
  });

  const load = () => {
    apiRequest<{ scholarships: any[] }>('/api/scholarships').then((r) => setScholarships(r.scholarships || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/scholarships', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, name: '', provider: '' });
    load();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/scholarships/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <DashboardLayout title="Admin Scholarship Management" breadcrumb="Administration / Scholarships">
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <h2 className="font-display text-base font-bold text-slate-950 mb-2">Add Scholarship Scheme</h2>
          <input
            type="text"
            required
            placeholder="Scholarship Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Provider / Ministry"
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {['Central Government', 'State Government', 'Merit-Based', 'Need-Based', 'Category-Specific', 'College Scheme'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Benefit Amount"
            value={form.benefitAmount}
            onChange={(e) => setForm({ ...form, benefitAmount: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="number"
            placeholder="Max Annual Income (INR)"
            value={form.maxAnnualIncome}
            onChange={(e) => setForm({ ...form, maxAnnualIncome: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
          />
          <input
            type="date"
            value={form.applicationDeadline}
            onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" /> Publish Scholarship
          </button>
        </form>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-950 mb-4">Active Scholarships ({scholarships.length})</h2>
          <div className="divide-y divide-slate-100">
            {scholarships.map((s) => (
              <div key={s._id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{s.type} · {s.state} · Deadline {s.applicationDeadline}</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{s.name}</p>
                </div>
                <button onClick={() => handleDelete(s._id)} className="p-2 text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminQuestionManagementPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [form, setForm] = useState({
    examName: 'UPSC Civil Services Examination (IAS / IPS / IFS)',
    subject: 'Indian Polity & Governance',
    topic: 'Constitutional Bodies',
    question: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    explanation: '',
    sourceType: 'pyq',
    year: 2024,
    difficulty: 'Medium',
  });

  const load = () => {
    apiRequest<{ questions: any[] }>('/api/admin/questions').then((r) => setQuestions(r.questions || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        options: [form.opt0, form.opt1, form.opt2, form.opt3],
      }),
    });
    setForm({ ...form, question: '', opt0: '', opt1: '', opt2: '', opt3: '', explanation: '' });
    load();
  };

  return (
    <DashboardLayout title="Admin Question Bank" breadcrumb="Administration / Question Management">
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <h2 className="font-display text-base font-bold text-slate-950 mb-2">Add PYQ or Verified Question</h2>
          <select
            value={form.sourceType}
            onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="pyq">Official Previous-Year Question (PYQ)</option>
            <option value="admin_verified">Admin-Verified Practice Question</option>
          </select>
          <input
            type="text"
            required
            placeholder="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Topic"
            value={form.topic}
            onChange={(e) => setForm({ ...form, topic: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Question text"
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input type="text" required placeholder="Option A" value={form.opt0} onChange={(e) => setForm({ ...form, opt0: e.target.value })} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
          <input type="text" required placeholder="Option B" value={form.opt1} onChange={(e) => setForm({ ...form, opt1: e.target.value })} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
          <input type="text" required placeholder="Option C" value={form.opt2} onChange={(e) => setForm({ ...form, opt2: e.target.value })} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
          <input type="text" required placeholder="Option D" value={form.opt3} onChange={(e) => setForm({ ...form, opt3: e.target.value })} className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.correctIndex}
              onChange={(e) => setForm({ ...form, correctIndex: Number(e.target.value) })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value={0}>Correct: A</option>
              <option value={1}>Correct: B</option>
              <option value={2}>Correct: C</option>
              <option value={3}>Correct: D</option>
            </select>
            <input
              type="number"
              placeholder="Year (PYQ)"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs tabular-nums"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Official explanation"
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />
          <button type="submit" className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg">
            Save to Question Bank
          </button>
        </form>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-950 mb-4">Question Repository ({questions.length})</h2>
          <div className="divide-y divide-slate-100">
            {questions.map((q) => (
              <div key={q._id} className="py-3">
                <p className="text-xs text-slate-500">
                  {q.sourceType.toUpperCase()} {q.year ? `(${q.year})` : ''} · {q.subject} · {q.verificationStatus}
                </p>
                <p className="text-sm font-medium text-slate-900 mt-1">{q.question}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminContentReviewPage() {
  const [overview, setOverview] = useState<any | null>(null);
  const [notifForm, setNotifForm] = useState({
    title: '',
    portal: 'UPSC (upsc.gov.in)',
    category: 'Exam Alert',
    type: 'New Notification',
    officialSourceUrl: 'https://upsc.gov.in',
    applicationDeadline: '2026-12-31',
    summary: '',
  });
  const [publishedMsg, setPublishedMsg] = useState('');

  const load = () => {
    apiRequest<any>('/api/admin/overview').then(setOverview);
  };

  useEffect(() => {
    load();
  }, []);

  const reviewQuestion = async (id: string, status: 'Verified' | 'Rejected') => {
    await apiRequest(`/api/admin/questions/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const publishNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(notifForm),
    });
    setPublishedMsg('Verified official notification published to all students.');
    setNotifForm({ ...notifForm, title: '', summary: '' });
    load();
  };

  return (
    <DashboardLayout title="Content Review & Official Notices" breadcrumb="Administration / Verification Queue">
      <div className="grid lg:grid-cols-2 gap-6">
        {/* AI Question Verification Queue */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-950 mb-4">
            AI-Generated Questions Pending Review ({overview?.pendingQuestions?.length || 0})
          </h2>
          {!overview?.pendingQuestions?.length ? (
            <p className="text-xs text-slate-500">All AI-generated practice questions have been reviewed.</p>
          ) : (
            <div className="divide-y divide-slate-100 space-y-3">
              {overview.pendingQuestions.map((q: any) => (
                <div key={q._id} className="pt-3 first:pt-0">
                  <p className="text-xs text-indigo-700 font-medium">{q.subject} · {q.topic}</p>
                  <p className="text-sm font-medium text-slate-900 mt-1">{q.question}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => reviewQuestion(q._id, 'Verified')}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-md"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => reviewQuestion(q._id, 'Rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-rose-600 text-white text-xs font-semibold rounded-md"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Publish Verified Official Notification */}
        <form onSubmit={publishNotification} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <h2 className="font-display text-base font-bold text-slate-950 mb-1">Publish Verified Official Notification</h2>
          <p className="text-xs text-slate-500 mb-3">Only admin-verified notices appear on the student Notification Tracker.</p>
          {publishedMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-50 text-xs text-emerald-800">{publishedMsg}</div>
          )}
          <input
            type="text"
            required
            placeholder="Notification Title"
            value={notifForm.title}
            onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Portal Name (e.g. SSC)"
              value={notifForm.portal}
              onChange={(e) => setNotifForm({ ...notifForm, portal: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <select
              value={notifForm.type}
              onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {['New Notification', 'Application Opening', 'Deadline Alert', 'Exam Date', 'Admit Card', 'Result'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <input
            type="url"
            required
            placeholder="Official Source URL"
            value={notifForm.officialSourceUrl}
            onChange={(e) => setNotifForm({ ...notifForm, officialSourceUrl: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="date"
            value={notifForm.applicationDeadline}
            onChange={(e) => setNotifForm({ ...notifForm, applicationDeadline: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
          />
          <textarea
            required
            rows={3}
            placeholder="Summary of official notice"
            value={notifForm.summary}
            onChange={(e) => setNotifForm({ ...notifForm, summary: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button type="submit" className="w-full py-2.5 bg-slate-950 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">
            Verify & Publish Notification
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
