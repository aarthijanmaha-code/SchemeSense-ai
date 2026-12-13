import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Bookmark, CheckCircle2, ExternalLink, Search, ShieldCheck, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { EligibilityLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const SCHOLARSHIP_TYPES = ['All', 'Central Government', 'State Government', 'Merit-Based', 'Need-Based', 'Category-Specific', 'College Scheme'];

function ScholarshipShell({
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
          <Link to="/" className="font-display text-lg font-bold text-slate-950 whitespace-nowrap shrink-0">SchemeSense AI</Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link to="/exams" className="hover:text-indigo-700 whitespace-nowrap">Exams</Link>
            <Link to="/scholarships" className="text-indigo-700 font-semibold whitespace-nowrap">Scholarships</Link>
            <Link to="/notifications" className="hover:text-indigo-700 whitespace-nowrap">Notifications</Link>
            <Link to="/login" className="hover:text-indigo-700 whitespace-nowrap">Daily Study</Link>
          </nav>
          <Link to="/register" className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 whitespace-nowrap">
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

export function ScholarshipFinderPage() {
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (type !== 'All') params.set('type', type);
    apiRequest<{ scholarships: any[] }>(`/api/scholarships?${params.toString()}`)
      .then((res) => setScholarships(res.scholarships || []))
      .finally(() => setLoading(false));
  }, [search, type]);

  return (
    <ScholarshipShell
      title="Scholarship Finder"
      breadcrumb="Discovery / Verified Educational Assistance"
      action={
        <Link
          to="/scholarships/compare"
          className="px-4 py-2 border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
        >
          Compare Scholarships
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
              placeholder="Search NSP, AICTE Pragati, Post-Matric, State Scholarships..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCHOLARSHIP_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === t ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t}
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
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {scholarships.map((sch) => (
              <div key={sch._id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-slate-500">
                      {sch.type} · {sch.state}
                    </p>
                    <EligibilityLabel status={sch.eligibility?.status || 'Needs Verification'} />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-950 mt-2">{sch.name}</h2>
                  <p className="text-xs text-slate-600 mt-1">{sch.provider}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Benefit</span>
                      <p className="font-semibold text-emerald-700 mt-0.5 line-clamp-2">{sch.benefitAmount}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Income Limit</span>
                      <p className="font-medium text-slate-900 mt-0.5 line-clamp-2">{sch.incomeLimitText}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Academic Requirement</span>
                      <p className="font-medium text-slate-900 mt-0.5 line-clamp-1">{sch.academicRequirementText}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Deadline</span>
                      <p className="font-semibold text-indigo-700 mt-0.5 tabular-nums">{sch.applicationDeadline}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to={`/scholarships/${sch._id}`}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                  >
                    Match Details & Checklist
                  </Link>
                  <a
                    href={sch.officialWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950"
                  >
                    Portal <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ScholarshipShell>
  );
}

export function ScholarshipDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/scholarships/${id}?explain=true`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveOrTrack = async (track: boolean) => {
    if (!user || !data?.scholarship) return;
    await apiRequest('/api/opportunities/save', {
      method: 'POST',
      body: JSON.stringify({
        opportunityType: 'scholarship',
        opportunityId: data.scholarship._id,
        title: data.scholarship.name,
        deadline: data.scholarship.applicationDeadline,
        providerOrOrg: data.scholarship.provider,
      }),
    });
    if (track) {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          opportunityType: 'scholarship',
          opportunityId: data.scholarship._id,
          title: data.scholarship.name,
          organization: data.scholarship.provider,
          deadline: data.scholarship.applicationDeadline,
          renewalDate: 'Annual Renewal',
          checklist: (data.scholarship.requiredDocuments || []).map((doc: string) => ({
            item: `Prepare ${doc}`,
            completed: false,
          })),
        }),
      });
      setMsg('Scholarship added to Application Tracker with document checklist.');
    } else {
      setMsg('Saved scholarship list updated.');
    }
  };

  if (loading) {
    return (
      <ScholarshipShell title="Scholarship Details" breadcrumb="Discovery / Scholarships">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </ScholarshipShell>
    );
  }

  if (!data?.scholarship) {
    return (
      <ScholarshipShell title="Not Found" breadcrumb="Discovery / Scholarships">
        <div className="p-8 bg-white border border-slate-200 rounded-xl">Scholarship not found.</div>
      </ScholarshipShell>
    );
  }

  const { scholarship: sch, eligibility, aiExplanation } = data;

  return (
    <ScholarshipShell
      title={sch.name}
      breadcrumb={`Scholarships / ${sch.type}`}
      action={
        user ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSaveOrTrack(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold rounded-lg"
            >
              <Bookmark className="w-3.5 h-3.5" /> Save
            </button>
            <button
              onClick={() => handleSaveOrTrack(true)}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              Track & Create Checklist
            </button>
          </div>
        ) : undefined
      }
    >
      {msg && <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{msg}</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <p className="text-xs text-slate-500">
              {sch.provider} · {sch.state} · Verified {sch.lastVerifiedDate}
            </p>
            <EligibilityLabel status={eligibility?.status} />
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{sch.eligibilitySummary}</p>

          <div className="grid sm:grid-cols-2 gap-4 text-sm pt-2">
            <div>
              <p className="text-xs text-slate-500">Financial Benefit</p>
              <p className="font-semibold text-emerald-700 mt-1">{sch.benefitAmount}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Income Limit</p>
              <p className="font-medium text-slate-900 mt-1">{sch.incomeLimitText}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Academic Requirements</p>
              <p className="font-medium text-slate-900 mt-1">{sch.academicRequirementText}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Course Requirements</p>
              <p className="font-medium text-slate-900 mt-1">{sch.courseRequirements}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-display text-sm font-bold text-slate-950 mb-2">Required Documents</h3>
            <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
              {(sch.requiredDocuments || []).map((doc: string, i: number) => (
                <li key={i}>{doc}</li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-display text-sm font-bold text-slate-950 mb-1">Renewal Conditions</h3>
            <p className="text-sm text-slate-700">{sch.renewalConditions}</p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-600 tabular-nums">Deadline: <strong>{sch.applicationDeadline}</strong></span>
            <a
              href={sch.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-950 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              Visit Official Portal <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-950">Matching Assessment</h2>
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
                <p className="text-xs text-slate-600 mt-1 pl-6">{chk.detail}</p>
              </div>
            ))}
          </div>
          {aiExplanation && (
            <div className="mt-5 pt-4 border-t border-slate-200">
              <p className="text-xs font-semibold text-indigo-700 mb-1">Why Recommended (Gemini AI)</p>
              <p className="text-xs text-slate-700 leading-relaxed">{aiExplanation}</p>
            </div>
          )}
        </div>
      </div>
    </ScholarshipShell>
  );
}

export function ScholarshipComparisonPage() {
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparisons, setComparisons] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<{ scholarships: any[] }>('/api/scholarships').then((res) => {
      const list = res.scholarships || [];
      setScholarships(list);
      if (list.length >= 2) {
        const defaults = [list[0]._id, list[1]._id];
        setSelectedIds(defaults);
        apiRequest<{ comparisons: any[] }>('/api/scholarships/compare', {
          method: 'POST',
          body: JSON.stringify({ ids: defaults }),
        }).then((c) => setComparisons(c.comparisons || []));
      }
    });
  }, []);

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 3);
      if (next.length >= 2) {
        apiRequest<{ comparisons: any[] }>('/api/scholarships/compare', {
          method: 'POST',
          body: JSON.stringify({ ids: next }),
        }).then((c) => setComparisons(c.comparisons || []));
      }
      return next;
    });
  };

  return (
    <ScholarshipShell title="Scholarship Comparison" breadcrumb="Discovery / Compare Scholarships">
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-700 mb-3">Select 2 to 3 scholarships to compare:</p>
          <div className="flex flex-wrap gap-2">
            {scholarships.map((s) => (
              <button
                key={s._id}
                onClick={() => toggle(s._id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                  selectedIds.includes(s._id)
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {s.code} · {s.type}
              </button>
            ))}
          </div>
        </div>

        {comparisons.length >= 2 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 w-44">Criteria</th>
                  {comparisons.map((c) => (
                    <th key={c.scholarship._id} className="p-4 font-display font-bold text-slate-950 min-w-[220px]">
                      {c.scholarship.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Match Status</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4"><EligibilityLabel status={c.eligibility?.status} /></td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Benefits</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4 text-xs font-semibold text-emerald-700">{c.scholarship.benefitAmount}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Income Limit</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4 text-xs text-slate-800">{c.scholarship.incomeLimitText}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Academic Req.</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4 text-xs text-slate-800">{c.scholarship.academicRequirementText}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Renewal Rules</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4 text-xs text-slate-800">{c.scholarship.renewalConditions}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-medium text-slate-500">Deadline</td>
                  {comparisons.map((c) => (
                    <td key={c.scholarship._id} className="p-4 text-xs font-semibold text-indigo-700 tabular-nums">
                      {c.scholarship.applicationDeadline}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ScholarshipShell>
  );
}
