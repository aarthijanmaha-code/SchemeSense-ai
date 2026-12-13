import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Flag, History, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { apiRequest } from '../services/api';

export function DailyQuizPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = (location.state as any) || {};

  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [attempt, setAttempt] = useState<any | null>(routeState.attempt || null);
  const [questions, setQuestions] = useState<any[]>(routeState.questions || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selectedIndex: number; markedForReview: boolean }>>({});
  const [secondsLeft, setSecondsLeft] = useState(routeState.attempt?.timeLimitSeconds || 300);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ results: any[] }>('/api/quizzes/history')
      .then((r) => setHistory(r.results || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!attempt || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s: number) => {
        if (s <= 1) {
          clearInterval(t);
          handleSubmitQuiz();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [attempt]);

  const startQuiz = async (overrideParams?: any) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ attempt: any; questions: any[] }>('/api/quizzes/start', {
        method: 'POST',
        body: JSON.stringify({
          topicId: overrideParams?.topicId || routeState.topicId,
          subject: overrideParams?.subject || routeState.subject,
          topic: overrideParams?.topic || routeState.topic,
          examName: overrideParams?.examName || routeState.examName,
          difficulty,
          count: questionCount,
          quizType: overrideParams?.quizType || 'daily',
        }),
      });
      setAttempt(res.attempt);
      setQuestions(res.questions || []);
      setCurrentIndex(0);
      setAnswers({});
      setSecondsLeft(res.attempt.timeLimitSeconds || 300);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start daily quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        selectedIndex: optionIdx,
        markedForReview: prev[questionId]?.markedForReview || false,
      },
    }));
  };

  const toggleReview = (questionId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        selectedIndex: prev[questionId]?.selectedIndex ?? -1,
        markedForReview: !(prev[questionId]?.markedForReview || false),
      },
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!attempt) return;
    setLoading(true);
    try {
      const payloadAnswers = questions.map((q) => ({
        questionId: q._id,
        selectedIndex: answers[q._id]?.selectedIndex ?? -1,
        markedForReview: answers[q._id]?.markedForReview || false,
      }));
      const spent = (attempt.timeLimitSeconds || 300) - secondsLeft;
      await apiRequest('/api/quizzes/submit', {
        method: 'POST',
        body: JSON.stringify({
          attemptId: attempt._id,
          answers: payloadAnswers,
          timeSpentSeconds: Math.max(1, spent),
        }),
      });
      navigate(`/quiz-results/${attempt._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz submission failed');
      setLoading(false);
    }
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, '0');
    const secs = (s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  if (attempt && questions.length > 0) {
    const q = questions[currentIndex];
    const currentAns = answers[q._id];
    const sourceLabel =
      q.sourceType === 'pyq'
        ? `Official PYQ (${q.year || 'Past Paper'})`
        : q.sourceType === 'ai_generated'
        ? 'AI-Generated Practice (Gemini)'
        : 'Verified Practice Question';

    return (
      <DashboardLayout
        title={attempt.title}
        breadcrumb={`Quiz Session · ${attempt.subject || 'Daily Practice'}`}
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md tabular-nums">
              <Clock className="w-4 h-4 text-indigo-600" />
              {formatTime(secondsLeft)}
            </span>
            <button
              onClick={handleSubmitQuiz}
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              Submit Quiz
            </button>
          </div>
        }
      >
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Question Viewport */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                <span className="font-semibold text-slate-700 tabular-nums">
                  Question {currentIndex + 1} of {questions.length} · {q.difficulty}
                </span>
                <span className="font-medium text-indigo-700">{sourceLabel}</span>
              </div>

              <h2 className="font-display text-lg font-semibold text-slate-950 mt-5 mb-6 leading-snug">
                {q.question}
              </h2>

              <div className="space-y-3">
                {(q.options || []).map((opt: string, idx: number) => {
                  const selected = currentAns?.selectedIndex === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(q._id, idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-center gap-3 ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-medium'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                          selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => toggleReview(q._id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                  currentAns?.markedForReview
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {currentAns?.markedForReview ? 'Marked for Review' : 'Mark for Review'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  disabled={currentIndex === 0}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg disabled:opacity-40"
                >
                  Previous
                </button>
                {currentIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-4 py-2 bg-slate-950 text-white text-xs font-semibold rounded-lg"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitQuiz}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
                  >
                    Finish & Submit
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 h-fit">
            <h3 className="font-display text-sm font-bold text-slate-950 mb-3">Question Palette</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((item, idx) => {
                const a = answers[item._id];
                const isAnswered = a && a.selectedIndex >= 0;
                const isMarked = a?.markedForReview;
                return (
                  <button
                    key={item._id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                      idx === currentIndex
                        ? 'ring-2 ring-indigo-600 border-indigo-600'
                        : isMarked
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : isAnswered
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
              <p>Answered: {Object.values(answers).filter((a) => a.selectedIndex >= 0).length} / {questions.length}</p>
              <p>Marked for Review: {Object.values(answers).filter((a) => a.markedForReview).length}</p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Daily Quiz Center" breadcrumb="Daily Study & Tests / Daily Quiz">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950">Start Today's Topic Quiz</h2>
            <p className="text-sm text-slate-600 mt-1">
              Questions are drawn strictly from the topics you studied today—blending verified questions with clearly labeled Gemini AI practice questions.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              {error}{' '}
              <Link to="/daily-learning" className="font-semibold underline ml-1">
                Go to Daily Learning
              </Link>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Number of Questions</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white tabular-nums"
              >
                <option value={3}>3 Questions (Quick Check)</option>
                <option value={5}>5 Questions (Standard Daily)</option>
                <option value={10}>10 Questions (Deep Practice)</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => startQuiz()}
            disabled={loading}
            className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
          >
            {loading ? 'Preparing Quiz...' : 'Start Daily Quiz'}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-slate-950 mb-4 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" />
            Recent Quiz History
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">No quizzes completed yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.slice(0, 6).map((h) => (
                <Link
                  key={h._id}
                  to={`/quiz-results/${h.attemptId}`}
                  className="py-3 flex items-center justify-between gap-2 hover:bg-slate-50 -mx-2 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{h.title}</p>
                    <p className="text-[11px] text-slate-500">{h.performanceBand}</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums shrink-0">{h.percentage}%</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function QuizResultsPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<any | null>(null);
  const [simpleExplanations, setSimpleExplanations] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ result: any }>(`/api/quizzes/results/${attemptId}`)
      .then((r) => setResult(r.result))
      .finally(() => setLoading(false));
  }, [attemptId]);

  const askSimpleExplanation = async (item: any) => {
    const res = await apiRequest<{ text: string }>('/api/quizzes/explain-answer', {
      method: 'POST',
      body: JSON.stringify({
        question: item.question,
        correctOption: item.options?.[item.correctIndex] || '',
        officialExplanation: item.explanation,
      }),
    });
    setSimpleExplanations((prev) => ({ ...prev, [item.questionId]: res.text }));
  };

  if (loading) {
    return (
      <DashboardLayout title="Quiz Results" breadcrumb="Daily Study & Tests / Results">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </DashboardLayout>
    );
  }

  if (!result) {
    return (
      <DashboardLayout title="Result Not Found" breadcrumb="Daily Study & Tests / Results">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm">Quiz result not found.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={result.title}
      breadcrumb="Daily Study & Tests / Performance Breakdown"
      action={
        <button
          onClick={() =>
            navigate('/daily-quiz', {
              state: { subject: result.subject, topic: result.topic },
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 bg-white text-xs font-semibold rounded-lg hover:bg-slate-50"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
        </button>
      }
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 grid sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-500">Score</p>
            <p className="font-display text-2xl font-bold text-slate-950 tabular-nums mt-1">
              {result.rawScore} / {result.maxScore}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Accuracy</p>
            <p className="font-display text-2xl font-bold text-indigo-700 tabular-nums mt-1">{result.percentage}%</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Adaptive Band</p>
            <p className="font-display text-lg font-bold text-slate-900 mt-1">{result.performanceBand}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Breakdown</p>
            <p className="text-sm font-medium text-slate-800 mt-2 tabular-nums">
              {result.correctCount} Correct · {result.wrongCount} Wrong · {result.unansweredCount} Skipped
            </p>
          </div>
        </div>

        {result.aiImprovementNote && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-indigo-800 mb-1">Adaptive Learning Next Step</p>
            <p className="text-sm text-indigo-950">{result.aiImprovementNote}</p>
          </div>
        )}

        <div className="space-y-4">
          {(result.questionBreakdown || []).map((item: any, idx: number) => (
            <div key={item.questionId} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Q{idx + 1} · {item.sourceType === 'pyq' ? 'Official PYQ' : item.sourceType === 'ai_generated' ? 'AI Practice' : 'Verified Practice'}
                </p>
                {item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                    <XCircle className="w-4 h-4" /> Incorrect
                  </span>
                )}
              </div>

              <h3 className="font-display text-base font-semibold text-slate-950">{item.question}</h3>

              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {(item.options || []).map((opt: string, optIdx: number) => {
                  const isRight = optIdx === item.correctIndex;
                  const isUserPick = optIdx === item.selectedIndex;
                  return (
                    <div
                      key={optIdx}
                      className={`p-2.5 rounded-lg border ${
                        isRight
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                          : isUserPick
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}. {opt}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 text-xs text-slate-700 leading-relaxed">
                <strong>Explanation:</strong> {item.explanation}
              </div>

              <div>
                <button
                  onClick={() => askSimpleExplanation(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Explain Simply with Gemini AI
                </button>
                {simpleExplanations[item.questionId] && (
                  <p className="mt-2 p-3 rounded-lg bg-slate-50 text-xs text-slate-800">
                    {simpleExplanations[item.questionId]}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
