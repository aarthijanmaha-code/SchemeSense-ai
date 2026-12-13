import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { apiRequest } from '../services/api';

export function StudyPlannerPage() {
  const [exams, setExams] = useState<any[]>([]);
  const [data, setData] = useState<any | null>(null);
  const [examId, setExamId] = useState('');
  const [dailyHours, setDailyHours] = useState(4);
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [generating, setGenerating] = useState(false);

  const loadPlan = async () => {
    const [exRes, planRes] = await Promise.all([
      apiRequest<{ exams: any[] }>('/api/exams'),
      apiRequest<any>('/api/study-plan'),
    ]);
    setExams(exRes.exams || []);
    setData(planRes);
    if (!examId && planRes.plan?.examId) {
      setExamId(planRes.plan.examId);
      setDailyHours(planRes.plan.dailyHours || 4);
      setLevel(planRes.plan.preparationLevel || 'Intermediate');
    } else if (!examId && exRes.exams?.length) {
      setExamId(exRes.exams[0]._id);
    }
  };

  useEffect(() => {
    loadPlan();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await apiRequest('/api/study-plan/generate', {
        method: 'POST',
        body: JSON.stringify({ examId, dailyHours, preparationLevel: level }),
      });
      await loadPlan();
    } finally {
      setGenerating(false);
    }
  };

  const toggleSlot = async (slotIndex: number) => {
    if (!data?.plan?._id) return;
    await apiRequest('/api/study-plan/slot', {
      method: 'PATCH',
      body: JSON.stringify({ planId: data.plan._id, slotIndex }),
    });
    await loadPlan();
  };

  const plan = data?.plan;

  return (
    <DashboardLayout title="Personalized Study Planner" breadcrumb="Daily Study & Tests / Study Planner">
      <div className="space-y-6">
        {/* Generator Form */}
        <form onSubmit={handleGenerate} className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Examination</label>
              <select
                value={examId}
                onChange={(e) => setExamId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>
            </div>
            <div className="w-36">
              <label className="block text-xs font-medium text-slate-700 mb-1">Daily Hours</label>
              <input
                type="number"
                min={1}
                max={16}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div className="w-44">
              <label className="block text-xs font-medium text-slate-700 mb-1">Preparation Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
              {generating ? 'Building Schedule...' : 'Generate AI Timetable'}
            </button>
          </div>
        </form>

        {plan && (
          <>
            {/* Progress & Strategy Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-950">{plan.examName}</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {plan.dailyHours} hrs/day · {plan.preparationLevel} · {(data.totalMinutesStudied / 60).toFixed(1)} hrs logged
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Syllabus Completion</p>
                  <p className="font-display text-xl font-bold text-indigo-700 tabular-nums">{data.progressPercent}%</p>
                </div>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-indigo-600 transition-all" style={{ width: `${data.progressPercent}%` }} />
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{plan.aiStrategySummary}</p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Daily Study Slots */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-display text-base font-bold text-slate-950 mb-4 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-indigo-600" />
                  Daily Study Blocks
                </h3>
                <div className="space-y-3">
                  {(plan.dailySlots || []).map((slot: any, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => toggleSlot(idx)}
                      className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-start gap-3 transition-colors"
                    >
                      {slot.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {slot.slotLabel} · {slot.durationMinutes} mins
                        </p>
                        <p className={`text-sm font-semibold mt-0.5 ${slot.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {slot.topicTitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 7-Day Weekly Timetable */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
                <h3 className="font-display text-base font-bold text-slate-950 mb-4">Weekly Study & Revision Schedule</h3>
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Day</th>
                      <th className="py-2.5 pr-4 font-semibold">Subject</th>
                      <th className="py-2.5 pr-4 font-semibold">Focus Topics</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Study</th>
                      <th className="py-2.5 font-semibold text-right">Revision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(plan.weeklySchedule || []).map((row: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{row.day}</td>
                        <td className="py-3 pr-4 text-slate-700">{row.focusSubject}</td>
                        <td className="py-3 pr-4 text-slate-600">{(row.topics || []).join(', ')}</td>
                        <td className="py-3 pr-4 text-right tabular-nums text-slate-800">{row.allocatedMinutes}m</td>
                        <td className="py-3 text-right tabular-nums text-indigo-700 font-medium">{row.revisionMinutes}m</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Subject-wise Syllabus Checklist */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-950 mb-4">Syllabus Topics Tracker</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(data.topics || []).map((t: any) => (
                  <div key={t._id} className="p-3.5 rounded-lg border border-slate-200 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">{t.subjectName} · {t.difficulty}</p>
                      <p className="text-sm font-medium text-slate-900 mt-0.5">{t.title}</p>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${t.completed ? 'text-emerald-700' : 'text-slate-400'}`}>
                      {t.completed ? 'Done' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
