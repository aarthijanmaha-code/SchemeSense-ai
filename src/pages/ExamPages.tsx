import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, CheckCircle2, ExternalLink, Search, ShieldCheck, XCircle, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { EligibilityLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const EXAM_CATEGORIES = [
  'All', 'UPSC', 'SSC', 'Banking', 'Railway', 'Defence', 'Teaching', 'TNPSC', 'State PSC', 'Police', 'Central Govt', 'State Govt',
];

function PublicOrDashboardShell({
  title,
  breadcrumb,
  action,
  children,
}: {
  title: string;
  breadcrumb: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (user) {
    return (
      <DashboardLayout title={title} breadcrumb={breadcrumb} action={action}>
        {children}
      </DashboardLayout>
    );
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="font-display text-lg font-bold text-slate-950 whitespace-nowrap shrink-0">
            SchemeSense AI
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link to="/exams" className="text-indigo-700 font-semibold whitespace-nowrap">Exams</Link>
            <Link to="/scholarships" className="hover:text-indigo-700 whitespace-nowrap">Scholarships</Link>
            <Link to="/notifications" className="hover:text-indigo-700 whitespace-nowrap">Notifications</Link>
            <Link to="/login" className="hover:text-indigo-700 whitespace-nowrap">Daily Study</Link>
          </nav>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            Get Started
          </Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-slate-500">{breadcrumb}</p>
            <h1 className="font-display text-2xl font-bold text-slate-950">{title}</h1>
          </div>
          {action}
        </div>
        {children}
      </main>
    </div>
  );
}

export function ExamFinderPage() {
  const [exams, setExams] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category !== 'All') params.set('category', category);
    apiRequest<{ exams: any[] }>(`/api/exams?${params.toString()}`)
      .then((res) => setExams(res.exams || []))
      .finally(() => setLoading(false));
  }, [search, category]);

  return (
    <PublicOrDashboardShell
      title="Government Exam Finder"
      breadcrumb="Discovery / Central & State Exams"
      action={
        <Link
          to="/exams/compare"
          className="px-4 py-2 border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
        >
          Compare Exams
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exams by name, UPSC, SSC, Banking, Railway, TNPSC, qualification..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXAM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : exams.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            No examinations matched your filter criteria.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {exams.map((exam) => (
              <div key={exam._id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-slate-500">
                      {exam.category} · {exam.state} · Verified {exam.lastVerifiedDate}
                    </p>
                    <EligibilityLabel status={exam.eligibility?.status || 'Needs Verification'} />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-950 mt-2">{exam.name}</h2>
                  <p className="text-xs text-slate-600 mt-1">{exam.conductingOrg}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Qualification</span>
                      <p className="font-medium text-slate-900 mt-0.5 line-clamp-1">{exam.qualification}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Age Limit</span>
                      <p className="font-medium text-slate-900 mt-0.5 tabular-nums line-clamp-1">{exam.ageLimitText}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Apply Deadline</span>
                      <p className="font-semibold text-indigo-700 mt-0.5 tabular-nums">{exam.applicationDeadline}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Exam Date</span>
                      <p className="font-medium text-slate-900 mt-0.5 tabular-nums">{exam.examDate}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    to={`/exams/${exam._id}`}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    View Details & Eligibility
                  </Link>
                  <a
                    href={exam.officialNotificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950"
                  >
                    Official Portal <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicOrDashboardShell>
  );
}

export function ExamDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/exams/${id}?explain=true`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [id]);

  const handleExplainAgain = async () => {
    setExplaining(true);
    try {
      const updated = await apiRequest(`/api/exams/${id}?explain=true`);
      setData(updated);
    } finally {
      setExplaining(false);
    }
  };

  const handleSaveAndTrack = async (trackApp: boolean) => {
    if (!user || !data?.exam) return;
    await apiRequest('/api/opportunities/save', {
      method: 'POST',
      body: JSON.stringify({
        opportunityType: 'exam',
        opportunityId: data.exam._id,
        title: data.exam.name,
        deadline: data.exam.applicationDeadline,
        providerOrOrg: data.exam.conductingOrg,
      }),
    });
    if (trackApp) {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          opportunityType: 'exam',
          opportunityId: data.exam._id,
          title: data.exam.name,
          organization: data.exam.conductingOrg,
          deadline: data.exam.applicationDeadline,
          status: 'Preparing',
        }),
      });
      setActionMsg('Added to your Application Tracker.');
    } else {
      setActionMsg('Saved opportunity toggled.');
    }
  };

  if (loading) {
    return (
      <PublicOrDashboardShell title="Exam Details" breadcrumb="Discovery / Exams">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </PublicOrDashboardShell>
    );
  }

  if (!data?.exam) {
    return (
      <PublicOrDashboardShell title="Exam Not Found" breadcrumb="Discovery / Exams">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">Exam record not found.</div>
      </PublicOrDashboardShell>
    );
  }

  const { exam, eligibility, aiExplanation } = data;

  return (
    <PublicOrDashboardShell
      title={exam.name}
      breadcrumb={`Exams / ${exam.category} / ${exam.code}`}
      action={
        user ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSaveAndTrack(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
            >
              <Bookmark className="w-3.5 h-3.5" /> Save
            </button>
            <button
              onClick={() => handleSaveAndTrack(true)}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              Track Application
            </button>
          </div>
        ) : undefined
      }
    >
      {actionMsg && (
        <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {actionMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Core Official Specification */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="text-xs text-slate-500">
                {exam.conductingOrg} · {exam.state} · Last Verified {exam.lastVerifiedDate}
              </div>
              <EligibilityLabel status={eligibility?.status} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Educational Qualification</p>
                <p className="font-medium text-slate-900 mt-1">{exam.qualification}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Age Limit & Relaxation</p>
                <p className="font-medium text-slate-900 mt-1">{exam.ageLimitText}</p>
                <p className="text-xs text-slate-600 mt-0.5">{exam.ageRelaxationSummary}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Application Window</p>
                <p className="font-medium text-slate-900 mt-1 tabular-nums">
                  {exam.applicationStartDate} to {exam.applicationDeadline}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Exam Date & Salary</p>
                <p className="font-medium text-slate-900 mt-1 tabular-nums">{exam.examDate}</p>
                <p className="text-xs text-slate-600 mt-0.5">{exam.salaryScale}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="font-display text-sm font-bold text-slate-950 mb-2">Selection Process</h3>
              <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1">
                {(exam.selectionProcess || []).map((stage: string, i: number) => (
                  <li key={i}>{stage}</li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="font-display text-sm font-bold text-slate-950 mb-2">Exam Pattern</h3>
              <p className="text-sm text-slate-700">{exam.examPattern}</p>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="font-display text-sm font-bold text-slate-950 mb-3">Verified Syllabus Overview</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {(exam.syllabusSummary || []).map((sub: any, idx: number) => (
                  <div key={idx} className="bg-slate-50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-slate-900">{sub.subject}</p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                      {(sub.topics || []).map((t: string, j: number) => (
                        <li key={j}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
              <a
                href={exam.officialNotificationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Official Notification <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={exam.officialApplicationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-950 rounded-lg text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Apply on Official Portal <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Deterministic Eligibility Breakdown + Gemini Explanation */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-950">Eligibility Rule Check</h2>
            </div>

            <div className="space-y-3">
              {(eligibility?.checks || []).map((chk: any, idx: number) => (
                <div key={idx} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    {chk.result === 'passed' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    {chk.result === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                    {chk.result === 'failed' && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                    <span>{chk.criterion}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed pl-6">{chk.detail}</p>
                </div>
              ))}
            </div>

            {aiExplanation && (
              <div className="mt-5 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold text-indigo-700">Plain-Language Explanation (Gemini AI)</p>
                  <button
                    onClick={handleExplainAgain}
                    disabled={explaining}
                    className="text-[11px] font-medium text-slate-500 hover:text-indigo-700"
                  >
                    {explaining ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{aiExplanation}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicOrDashboardShell>
  );
}

export function ExamComparisonPage() {
  const [exams, setExams] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparisons, setComparisons] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<{ exams: any[] }>('/api/exams').then((res) => {
      const list = res.exams || [];
      setExams(list);
      if (list.length >= 2) {
        const defaults = [list[0]._id, list[1]._id];
        setSelectedIds(defaults);
        apiRequest<{ comparisons: any[] }>('/api/exams/compare', {
          method: 'POST',
          body: JSON.stringify({ ids: defaults }),
        }).then((c) => setComparisons(c.comparisons || []));
      }
    });
  }, []);

  const toggleExam = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 3);
      if (next.length >= 2) {
        apiRequest<{ comparisons: any[] }>('/api/exams/compare', {
          method: 'POST',
          body: JSON.stringify({ ids: next }),
        }).then((c) => setComparisons(c.comparisons || []));
      }
      return next;
    });
  };

  return (
    <PublicOrDashboardShell title="Exam Comparison" breadcrumb="Discovery / Compare Government Exams">
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-700 mb-3">Select 2 to 3 exams to compare side-by-side:</p>
          <div className="flex flex-wrap gap-2">
            {exams.map((ex) => {
              const active = selectedIds.includes(ex._id);
              return (
                <button
                  key={ex._id}
                  onClick={() => toggleExam(ex._id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {ex.code} · {ex.category}
                </button>
              );
            })}
          </div>
        </div>

        {comparisons.length >= 2 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 w-48">Parameter</th>
                  {comparisons.map((c) => (
                    <th key={c.exam._id} className="p-4 font-display font-bold text-slate-950 min-w-[220px]">
                      {c.exam.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Your Eligibility</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4">
                      <EligibilityLabel status={c.eligibility?.status} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Qualification</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs text-slate-800">{c.exam.qualification}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Age Limit & Relaxation</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs text-slate-800">
                      <p className="font-semibold">{c.exam.ageLimitText}</p>
                      <p className="text-slate-500 mt-0.5">{c.exam.ageRelaxationSummary}</p>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Selection Stages</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs text-slate-800">
                      {(c.exam.selectionProcess || []).join(' → ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Exam Pattern</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs text-slate-800">{c.exam.examPattern}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Application Deadline</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs font-semibold text-indigo-700 tabular-nums">
                      {c.exam.applicationDeadline}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Job Category & Pay</td>
                  {comparisons.map((c) => (
                    <td key={c.exam._id} className="p-4 text-xs text-slate-800">
                      <p>{c.exam.jobCategory}</p>
                      <p className="text-slate-500 mt-0.5">{c.exam.salaryScale}</p>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PublicOrDashboardShell>
  );
}
