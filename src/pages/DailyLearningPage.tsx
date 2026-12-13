import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Pause, Play, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { apiRequest } from '../services/api';

export function DailyLearningPage() {
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<any | null>(null);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [activeTopic, setActiveTopic] = useState<any | null>(null);
  const [studyMinutes, setStudyMinutes] = useState(45);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [aiOutput, setAiOutput] = useState<{ mode: string; text: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadWorkspace = async (examId?: string) => {
    const query = examId ? `?examId=${examId}` : '';
    const res = await apiRequest<any>(`/api/daily-learning${query}`);
    setWorkspace(res);
    setSelectedExamId(res.activeExamId || '');
    if (res.topics?.length > 0 && !activeTopic) {
      setActiveTopic(res.topics[0]);
      setStudyMinutes(res.topics[0].estimatedMinutes || 45);
    } else if (res.topics?.length > 0 && examId) {
      setActiveTopic(res.topics[0]);
      setStudyMinutes(res.topics[0].estimatedMinutes || 45);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const handleExamChange = async (newId: string) => {
    setSelectedExamId(newId);
    setSelectedSubject('All');
    setAiOutput(null);
    await loadWorkspace(newId);
  };

  const handleAiAssist = async (mode: 'explain' | 'summarize') => {
    if (!activeTopic) return;
    setAiLoading(true);
    try {
      const res = await apiRequest<{ text: string }>('/api/daily-learning/ai-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          subject: activeTopic.subjectName,
          topic: activeTopic.title,
          content: activeTopic.material?.content || activeTopic.title,
        }),
      });
      setAiOutput({ mode, text: res.text });
    } finally {
      setAiLoading(false);
    }
  };

  const handleCompleteTopic = async () => {
    if (!activeTopic) return;
    setSubmitting(true);
    setStatusMsg('');
    try {
      const loggedMins = Math.max(studyMinutes, Math.round(elapsedSeconds / 60) || studyMinutes);
      await apiRequest('/api/daily-learning/session', {
        method: 'POST',
        body: JSON.stringify({
          examId: workspace?.activeExamId,
          subjectId: activeTopic.subjectId,
          subjectName: activeTopic.subjectName,
          topicId: activeTopic._id,
          topicTitle: activeTopic.title,
          durationMinutes: loggedMins,
        }),
      });
      setTimerRunning(false);
      setStatusMsg(`Recorded ${loggedMins} minutes for "${activeTopic.title}". Daily Quiz is now unlocked.`);
      await loadWorkspace(workspace?.activeExamId);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const filteredTopics = (workspace?.topics || []).filter(
    (t: any) => selectedSubject === 'All' || t.subjectName === selectedSubject
  );

  return (
    <DashboardLayout
      title="Daily Learning Workspace"
      breadcrumb="Daily Study & Tests / Today's Study Session"
      action={
        workspace?.dailyQuizUnlocked ? (
          <button
            onClick={() =>
              navigate('/daily-quiz', {
                state: {
                  topicId: activeTopic?._id,
                  subject: activeTopic?.subjectName,
                  topic: activeTopic?.title,
                  examName: workspace?.exams?.find((e: any) => e._id === selectedExamId)?.name,
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-emerald-700 whitespace-nowrap"
          >
            Take Daily Quiz <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Complete a topic to unlock Daily Quiz</span>
        )
      }
    >
      {statusMsg && (
        <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-emerald-800">{statusMsg}</span>
          <Link
            to="/daily-quiz"
            className="px-3.5 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-md hover:bg-emerald-800"
          >
            Launch Daily Quiz Now
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column: Exam, Subject & Topic Selector */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Examination Syllabus</label>
              <select
                value={selectedExamId}
                onChange={(e) => handleExamChange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {(workspace?.exams || []).map((ex: any) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Filter Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="All">All Subjects</option>
                {(workspace?.subjects || []).map((sub: any) => (
                  <option key={sub._id} value={sub.name}>{sub.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-sm font-bold text-slate-950 mb-3">Today's Syllabus Topics</h2>
            {filteredTopics.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Structured topic notes are pre-loaded for UPSC CSE, SSC CGL, IBPS PO, and TNPSC Group II. Select one above to study.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredTopics.map((topic: any) => {
                  const isActive = activeTopic?._id === topic._id;
                  return (
                    <button
                      key={topic._id}
                      onClick={() => {
                        setActiveTopic(topic);
                        setStudyMinutes(topic.estimatedMinutes || 45);
                        setAiOutput(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        isActive ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500">
                          {topic.subjectName} · {topic.difficulty}
                        </span>
                        {topic.studiedToday && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Studied
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{topic.title}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Study Notes, Timer, AI Helper & Completion */}
        <div className="lg:col-span-8 space-y-6">
          {activeTopic ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-indigo-700">
                    {activeTopic.subjectName} · {activeTopic.difficulty} · Est. {activeTopic.estimatedMinutes} mins
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-950 mt-1">{activeTopic.title}</h2>
                </div>

                {/* Live Study Timer */}
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <Clock className="w-4 h-4 text-slate-600" />
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{formatTimer(elapsedSeconds)}</span>
                  <button
                    onClick={() => setTimerRunning((r) => !r)}
                    className="p-1 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    title={timerRunning ? 'Pause timer' : 'Start timer'}
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Study Notes */}
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  {activeTopic.material?.title || 'Verified Study Notes'}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeTopic.material?.content || 'Review the foundational concepts and key statutory rules for this topic.'}
                </p>

                {activeTopic.material?.keyPoints?.length > 0 && (
                  <div className="bg-slate-50 rounded-lg p-4">
                    <p className="text-xs font-semibold text-slate-800 mb-2">Key Exam Points</p>
                    <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                      {activeTopic.material.keyPoints.map((kp: string, idx: number) => (
                        <li key={idx}>{kp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeTopic.material?.formulasOrFacts?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {activeTopic.material.formulasOrFacts.map((f: string, idx: number) => (
                      <span key={idx} className="text-xs font-mono bg-indigo-50 text-indigo-900 px-3 py-1.5 rounded-md">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Gemini AI Explanation / Summarization */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleAiAssist('explain')}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold rounded-lg hover:bg-indigo-100"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? 'Generating...' : 'Explain Simply (Gemini AI)'}
                  </button>
                  <button
                    onClick={() => handleAiAssist('summarize')}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50"
                  >
                    Summarize for Revision
                  </button>
                </div>

                {aiOutput && (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    <p className="text-xs font-semibold text-indigo-700 mb-1">
                      {aiOutput.mode === 'summarize' ? 'AI Quick Revision Summary' : 'AI Concept Explanation'}
                    </p>
                    {aiOutput.text}
                  </div>
                )}
              </div>

              {/* Log Study Duration & Mark Completed */}
              <div className="pt-5 border-t border-slate-200 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Study Duration Logged (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={360}
                    value={studyMinutes}
                    onChange={(e) => setStudyMinutes(Number(e.target.value))}
                    className="w-36 px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </div>
                <button
                  onClick={handleCompleteTopic}
                  disabled={submitting}
                  className="px-5 py-2.5 bg-slate-950 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  {submitting ? 'Saving Session...' : 'Mark Topic Completed & Unlock Daily Quiz'}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              Select a syllabus topic from the left panel to begin today's study session.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
