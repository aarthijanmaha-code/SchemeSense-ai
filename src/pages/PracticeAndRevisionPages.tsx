import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck2, CheckCircle2, Clock, FileText, Play, Search } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { apiRequest } from '../services/api';

export function PreviousYearQuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [revealed, setRevealed] = useState<Record<string, number>>({});

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    apiRequest<{ questions: any[] }>(`/api/pyqs?${params.toString()}`).then((r) => setQuestions(r.questions || []));
  }, [search]);

  return (
    <DashboardLayout title="Official Previous-Year Questions" breadcrumb="Daily Study & Tests / PYQ Bank">
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search verified official PYQs by topic, subject, or keyword..."
            className="w-full text-sm focus:outline-none"
          />
        </div>

        <div className="space-y-4">
          {questions.map((q) => {
            const picked = revealed[q._id];
            return (
              <div key={q._id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{q.examName} · {q.subject} · {q.topic}</span>
                  <span className="font-semibold text-slate-800 tabular-nums">Official PYQ {q.year} · {q.difficulty}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-950">{q.question}</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(q.options || []).map((opt: string, idx: number) => {
                    const showOutcome = picked !== undefined;
                    const isCorrect = idx === q.correctIndex;
                    const isPicked = idx === picked;
                    return (
                      <button
                        key={idx}
                        onClick={() => setRevealed((p) => ({ ...p, [q._id]: idx }))}
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                          showOutcome && isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold'
                            : showOutcome && isPicked
                            ? 'bg-rose-50 border-rose-300 text-rose-900'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {picked !== undefined && (
                  <div className="p-3.5 rounded-lg bg-slate-50 text-xs text-slate-700 leading-relaxed">
                    <strong>Verified Solution:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MockTestsPage() {
  const navigate = useNavigate();
  const [mocks, setMocks] = useState<any[]>([]);
  const [startingId, setStartingId] = useState('');

  useEffect(() => {
    apiRequest<{ mockTests: any[] }>('/api/mock-tests').then((r) => setMocks(r.mockTests || []));
  }, []);

  const handleStart = async (mockId: string) => {
    setStartingId(mockId);
    try {
      const res = await apiRequest<{ attempt: any; questions: any[] }>(`/api/mock-tests/${mockId}/start`, {
        method: 'POST',
      });
      navigate('/daily-quiz', {
        state: {
          attempt: res.attempt,
          questions: res.questions,
        },
      });
    } finally {
      setStartingId('');
    }
  };

  return (
    <DashboardLayout title="Timed Mock Tests" breadcrumb="Daily Study & Tests / Mock Tests">
      <div className="grid md:grid-cols-2 gap-5">
        {mocks.map((m) => (
          <div key={m._id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-indigo-700">
                {m.testType} · {m.subject}
              </p>
              <h2 className="font-display text-lg font-bold text-slate-950 mt-1">{m.title}</h2>
              <p className="text-xs text-slate-600 mt-1">{m.examName}</p>
              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Duration</span>
                  <p className="font-semibold text-slate-900 tabular-nums mt-0.5">{m.durationMinutes} mins</p>
                </div>
                <div>
                  <span className="text-slate-500">Max Marks</span>
                  <p className="font-semibold text-slate-900 tabular-nums mt-0.5">{m.totalMarks}</p>
                </div>
                <div>
                  <span className="text-slate-500">Negative</span>
                  <p className="font-semibold text-rose-700 tabular-nums mt-0.5">-{m.negativeMarking}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 mt-3">{m.instructions}</p>
            </div>
            <button
              onClick={() => handleStart(m._id)}
              disabled={startingId === m._id}
              className="mt-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-950 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              {startingId === m._id ? 'Launching Mock...' : 'Start Timed Mock Test'}
            </button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function RevisionCalendarPage() {
  const navigate = useNavigate();
  const [revisions, setRevisions] = useState<any[]>([]);

  const load = () => {
    apiRequest<{ revisions: any[] }>('/api/revisions').then((r) => setRevisions(r.revisions || []));
  };

  useEffect(() => {
    load();
  }, []);

  const markDone = async (id: string) => {
    await apiRequest(`/api/revisions/${id}/complete`, { method: 'PATCH' });
    load();
  };

  return (
    <DashboardLayout title="Spaced Revision Calendar" breadcrumb="Daily Study & Tests / Day 1 · 2 · 4 · 7 · 15 · 30">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">Scheduled Recall Intervals</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Intervals automatically adapt to your quiz scores (topics below 40% receive Day 1 & Day 2 high-priority reinforcement).
            </p>
          </div>
          <span className="text-xs font-semibold text-indigo-700 tabular-nums">
            {revisions.filter((r) => r.status === 'Completed').length} / {revisions.length} Completed
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {revisions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Complete a daily study topic or quiz to populate your spaced revision schedule.
            </div>
          ) : (
            revisions.map((rev) => (
              <div key={rev._id} className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <CalendarCheck2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Day {rev.intervalDay} Revision</span>
                    <span>·</span>
                    <span>Due {rev.dueDate}</span>
                    {rev.priority === 'High' && (
                      <>
                        <span>·</span>
                        <span className="text-rose-700 font-semibold">High Priority</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {rev.topic} <span className="text-xs font-normal text-slate-500">({rev.subject})</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {rev.status === 'Completed' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Completed
                    </span>
                  ) : (
                    <>
                      <button
                        onClick={() =>
                          navigate('/daily-quiz', {
                            state: { topicId: rev.topicId, subject: rev.subject, topic: rev.topic, quizType: 'revision' },
                          })
                        }
                        className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                      >
                        Revision Quiz
                      </button>
                      <button
                        onClick={() => markDone(rev._id)}
                        className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                      >
                        Mark Done
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
