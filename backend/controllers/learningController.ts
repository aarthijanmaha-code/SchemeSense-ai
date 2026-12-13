import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  explainAnswerAI,
  explainTopicOrSummarizeAI,
  generateAdaptiveRecommendationsAI,
} from '../services/geminiService';
import { getExamNotifications, getNotificationsFeed } from '../services/notificationService';
import { generateOrFetchDailyQuiz, scoreAndFinalizeQuizAttempt } from '../services/quizService';
import { createOrRegenerateStudyPlan } from '../services/studyPlanService';
import { repo } from '../utils/store';

// ---- Study Planner ----
export async function getActiveStudyPlan(req: AuthenticatedRequest, res: Response) {
  const userId = req.user!.id;
  const plan = await repo('study_plans').findOne({ userId, isActive: true });
  const profile = await repo('student_profiles').findOne({ userId });
  const exams = await repo('exams').find({}, { sort: { name: 1 } });

  const examId = plan?.examId || profile?.targetExamId || exams[0]?._id;
  const subjects = examId ? await repo('subjects').find({ examId }) : [];
  const topics = examId ? await repo('syllabus_topics').find({ examId }, { sort: { orderIndex: 1 } }) : [];
  const sessions = await repo('study_sessions').find({ userId });
  const completedTopicIds = new Set(sessions.map((s) => String(s.topicId || '')));
  const completedTitles = new Set(sessions.map((s) => s.topicTitle));

  const enrichedTopics = topics.map((t) => ({
    ...t,
    completed: completedTopicIds.has(String(t._id)) || completedTitles.has(t.title),
  }));

  const completedCount = enrichedTopics.filter((t) => t.completed).length;
  const progressPercent = enrichedTopics.length > 0 ? Math.round((completedCount / enrichedTopics.length) * 100) : 0;

  return res.json({
    plan,
    subjects,
    topics: enrichedTopics,
    progressPercent,
    totalMinutesStudied: sessions.reduce((acc, s) => acc + Number(s.durationMinutes || 0), 0),
  });
}

export async function generateStudyPlan(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { examId, dailyHours, preparationLevel } = req.body;
    if (!examId) return res.status(400).json({ error: 'Please select an examination.' });
    const hours = Math.min(16, Math.max(1, Number(dailyHours || 4)));
    const level = ['Beginner', 'Intermediate', 'Advanced'].includes(preparationLevel) ? preparationLevel : 'Beginner';

    const result = await createOrRegenerateStudyPlan(userId, examId, hours, level);
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to generate study plan.' });
  }
}

export async function toggleStudyPlanSlot(req: AuthenticatedRequest, res: Response) {
  const { planId, slotIndex } = req.body;
  const plan = await repo('study_plans').findById(planId);
  if (!plan || String(plan.userId) !== String(req.user!.id)) {
    return res.status(404).json({ error: 'Study plan not found.' });
  }
  const slots = [...(plan.dailySlots || [])];
  if (!slots[slotIndex]) return res.status(400).json({ error: 'Invalid study slot.' });
  slots[slotIndex].completed = !slots[slotIndex].completed;
  const updated = await repo('study_plans').updateById(plan._id, { dailySlots: slots });
  return res.json({ plan: updated });
}

// ---- Daily Learning ----
export async function getDailyLearningWorkspace(req: AuthenticatedRequest, res: Response) {
  const userId = req.user!.id;
  const todayStr = new Date().toISOString().slice(0, 10);
  const profile = await repo('student_profiles').findOne({ userId });
  const plan = await repo('study_plans').findOne({ userId, isActive: true });

  const requestedExamId = req.query.examId ? String(req.query.examId) : '';
  const exams = await repo('exams').find({}, { sort: { name: 1 } });
  const activeExamId = requestedExamId || plan?.examId || profile?.targetExamId || exams[0]?._id;

  const subjects = activeExamId ? await repo('subjects').find({ examId: activeExamId }) : [];
  const topics = activeExamId ? await repo('syllabus_topics').find({ examId: activeExamId }, { sort: { orderIndex: 1 } }) : [];
  const materials = await repo('study_materials').find();
  const matByTopic = new Map(materials.map((m) => [String(m.topicId), m]));

  const todaySessions = await repo('study_sessions').find({ userId, dateStr: todayStr });
  const allSessions = await repo('study_sessions').find({ userId }, { sort: { createdAt: -1 }, limit: 15 });

  const topicsWithMaterials = topics.map((t) => ({
    ...t,
    material: matByTopic.get(String(t._id)) || null,
    studiedToday: todaySessions.some((s) => String(s.topicId) === String(t._id) || s.topicTitle === t.title),
  }));

  return res.json({
    activeExamId,
    exams,
    plan,
    subjects,
    topics: topicsWithMaterials,
    todaySessions,
    recentSessions: allSessions,
    dailyQuizUnlocked: todaySessions.length > 0,
  });
}

export async function recordStudySession(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { examId, subjectId, subjectName, topicId, topicTitle, durationMinutes } = req.body;
    if (!topicTitle || !subjectName) {
      return res.status(400).json({ error: 'Subject and topic are required.' });
    }
    const mins = Math.min(600, Math.max(5, Number(durationMinutes || 30)));
    const todayStr = new Date().toISOString().slice(0, 10);

    const session = await repo('study_sessions').create({
      userId,
      examId: examId || undefined,
      subjectId: subjectId || undefined,
      subjectName,
      topicId: topicId || undefined,
      topicTitle,
      durationMinutes: mins,
      dateStr: todayStr,
      completed: true,
      quizUnlocked: true,
      quizCompleted: false,
    });

    // Also update daily slot in active study plan if matching topic exists
    const plan = await repo('study_plans').findOne({ userId, isActive: true });
    if (plan && Array.isArray(plan.dailySlots)) {
      const updatedSlots = plan.dailySlots.map((s: any) =>
        s.topicTitle === topicTitle ? { ...s, completed: true } : s
      );
      await repo('study_plans').updateById(plan._id, { dailySlots: updatedSlots });
    }

    // Create initial Day-1 spaced revision reminder if none exists
    const existingRev = await repo('revision_schedule').findOne({ userId, topic: topicTitle, status: 'Pending' });
    if (!existingRev) {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      await repo('revision_schedule').create({
        userId,
        topicId: topicId || undefined,
        subject: subjectName,
        topic: topicTitle,
        intervalDay: 1,
        dueDate: tomorrow,
        status: 'Pending',
        priority: 'Normal',
      });
    }

    return res.status(201).json({ session, dailyQuizUnlocked: true });
  } catch {
    return res.status(500).json({ error: 'Could not record study session.' });
  }
}

export async function aiAssistStudyMaterial(req: AuthenticatedRequest, res: Response) {
  const { mode, subject, topic, content, language } = req.body;
  if (!topic || !content) {
    return res.status(400).json({ error: 'Topic and material content are required.' });
  }
  const result = await explainTopicOrSummarizeAI({
    mode: mode === 'summarize' ? 'summarize' : 'explain',
    subject: subject || 'General Studies',
    topic,
    content,
    language,
  });
  return res.json(result);
}

// ---- Daily Quiz & Results ----
export async function startDailyQuiz(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { topicId, subject, topic, examName, difficulty, count, quizType } = req.body;
    const quiz = await generateOrFetchDailyQuiz({
      userId,
      topicId,
      subject,
      topic,
      examName,
      difficulty,
      count,
      quizType,
    });
    return res.status(201).json(quiz);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to prepare daily quiz.' });
  }
}

export async function submitQuizAttempt(req: AuthenticatedRequest, res: Response) {
  try {
    const { attemptId, answers, timeSpentSeconds } = req.body;
    if (!attemptId || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'Invalid quiz submission payload.' });
    }
    const result = await scoreAndFinalizeQuizAttempt({
      attemptId,
      userId: req.user!.id,
      answers,
      timeSpentSeconds: Number(timeSpentSeconds || 0),
    });
    return res.json({ result });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to submit quiz.' });
  }
}

export async function getQuizResult(req: AuthenticatedRequest, res: Response) {
  const result = await repo('quiz_results').findOne({ attemptId: req.params.attemptId, userId: req.user!.id });
  if (!result) return res.status(404).json({ error: 'Quiz result not found.' });
  return res.json({ result });
}

export async function getQuizHistory(req: AuthenticatedRequest, res: Response) {
  const results = await repo('quiz_results').find({ userId: req.user!.id }, { sort: { createdAt: -1 }, limit: 25 });
  return res.json({ results });
}

export async function explainQuestionAnswer(req: AuthenticatedRequest, res: Response) {
  const { question, correctOption, officialExplanation } = req.body;
  if (!question || !correctOption) {
    return res.status(400).json({ error: 'Question details required.' });
  }
  const result = await explainAnswerAI({
    question,
    correctOption,
    officialExplanation: officialExplanation || '',
  });
  return res.json(result);
}

// ---- Previous-Year Questions (Strictly separated from AI-generated) ----
export async function listPYQs(req: AuthenticatedRequest, res: Response) {
  const query: Record<string, any> = { sourceType: 'pyq', verificationStatus: 'Verified' };
  if (req.query.examName && req.query.examName !== 'All') query.examName = String(req.query.examName);
  if (req.query.subject && req.query.subject !== 'All') query.subject = String(req.query.subject);

  let questions = await repo('question_bank').find(query, { sort: { year: -1 } });
  if (req.query.search) {
    const s = String(req.query.search).toLowerCase();
    questions = questions.filter(
      (q) => q.question.toLowerCase().includes(s) || q.topic.toLowerCase().includes(s) || q.subject.toLowerCase().includes(s)
    );
  }
  return res.json({ questions });
}

// ---- Mock Tests ----
export async function listMockTests(_req: AuthenticatedRequest, res: Response) {
  const mockTests = await repo('mock_tests').find({}, { sort: { createdAt: -1 } });
  return res.json({ mockTests });
}

export async function startMockTest(req: AuthenticatedRequest, res: Response) {
  const mock = await repo('mock_tests').findById(req.params.id);
  if (!mock) return res.status(404).json({ error: 'Mock test not found.' });

  let questions = await repo('question_bank').find({ _id: { $in: mock.questionIds || [] } });
  if (questions.length === 0) {
    questions = await repo('question_bank').find({ verificationStatus: 'Verified' }, { limit: 5 });
  }

  const attempt = await repo('quiz_attempts').create({
    userId: req.user!.id,
    quizType: 'mock',
    title: mock.title,
    examName: mock.examName,
    subject: mock.subject,
    topic: mock.testType,
    mockTestId: mock._id,
    questionIds: questions.map((q) => q._id),
    answers: [],
    timeLimitSeconds: (mock.durationMinutes || 15) * 60,
    negativeMarking: mock.negativeMarking || 0.25,
    status: 'in_progress',
  });

  return res.status(201).json({ attempt, questions, mock });
}

// ---- Spaced Revision Calendar ----
export async function listRevisions(req: AuthenticatedRequest, res: Response) {
  const revisions = await repo('revision_schedule').find({ userId: req.user!.id }, { sort: { dueDate: 1 } });
  return res.json({ revisions });
}

export async function completeRevision(req: AuthenticatedRequest, res: Response) {
  const rev = await repo('revision_schedule').findById(req.params.id);
  if (!rev || String(rev.userId) !== String(req.user!.id)) {
    return res.status(404).json({ error: 'Revision entry not found.' });
  }
  const updated = await repo('revision_schedule').updateById(rev._id, {
    status: 'Completed',
    completedAt: new Date().toISOString(),
  });
  return res.json({ revision: updated });
}

// ---- Performance Analytics ----
export async function getAnalytics(req: AuthenticatedRequest, res: Response) {
  const userId = req.user!.id;
  const sessions = await repo('study_sessions').find({ userId }, { sort: { dateStr: 1 } });
  const quizResults = await repo('quiz_results').find({ userId }, { sort: { createdAt: 1 } });
  const mastery = await repo('topic_mastery').find({ userId }, { sort: { masteryPercent: 1 } });
  const revisions = await repo('revision_schedule').find({ userId });
  const profile = await repo('student_profiles').findOne({ userId });

  const totalStudyMinutes = sessions.reduce((acc, s) => acc + Number(s.durationMinutes || 0), 0);
  const totalStudyHours = Number((totalStudyMinutes / 60).toFixed(1));

  // Compute daily streak
  const dateSet = new Set(sessions.map((s) => s.dateStr));
  let streakDays = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if (dateSet.has(d)) streakDays++;
    else if (i > 0) break;
  }

  const totalQuizzes = quizResults.length;
  const avgQuizScore =
    totalQuizzes > 0 ? Math.round(quizResults.reduce((acc, r) => acc + Number(r.percentage || 0), 0) / totalQuizzes) : 0;

  // Weekly 7-day study chart
  const weeklyStudy = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const mins = sessions.filter((s) => s.dateStr === key).reduce((a, b) => a + Number(b.durationMinutes || 0), 0);
    weeklyStudy.push({ day: label, date: key, minutes: mins, hours: Number((mins / 60).toFixed(2)) });
  }

  // Subject-wise performance
  const subMap = new Map<string, { subject: string; totalPct: number; count: number }>();
  for (const m of mastery) {
    const cur = subMap.get(m.subject) || { subject: m.subject, totalPct: 0, count: 0 };
    cur.totalPct += m.masteryPercent;
    cur.count += 1;
    subMap.set(m.subject, cur);
  }
  const subjectPerformance = Array.from(subMap.values()).map((s) => ({
    subject: s.subject,
    mastery: Math.round(s.totalPct / s.count),
  }));

  const weakTopics = mastery.filter((m) => m.masteryPercent < 70).slice(0, 5);
  const strongTopics = [...mastery].reverse().filter((m) => m.masteryPercent >= 70).slice(0, 5);

  const completedRevisions = revisions.filter((r) => r.status === 'Completed').length;
  const revisionCompletionRate = revisions.length > 0 ? Math.round((completedRevisions / revisions.length) * 100) : 0;

  const mockResults = quizResults.filter((r) => r.quizType === 'mock');

  const aiRecs = await generateAdaptiveRecommendationsAI({
    examName: profile?.targetExamName || 'Target Government Exam',
    weakTopics: weakTopics.map((w) => ({ topic: w.topic, subject: w.subject, masteryPercent: w.masteryPercent })),
    strongTopics: strongTopics.map((s) => ({ topic: s.topic, subject: s.subject, masteryPercent: s.masteryPercent })),
    averageScore: avgQuizScore,
  });

  return res.json({
    summary: {
      totalStudyHours,
      totalStudyMinutes,
      streakDays,
      totalQuizzes,
      avgQuizScore,
      revisionCompletionRate,
      completedRevisions,
      totalRevisions: revisions.length,
      mockTestsTaken: mockResults.length,
    },
    weeklyStudy,
    quizTrend: quizResults.slice(-10).map((r, idx) => ({
      label: `Q${idx + 1}`,
      title: r.title,
      percentage: r.percentage,
    })),
    subjectPerformance,
    topicMastery: mastery,
    weakTopics,
    strongTopics,
    mockResults,
    recommendations: aiRecs.data,
  });
}

// ---- Notifications ----
export async function listNotifications(req: AuthenticatedRequest, res: Response) {
  const category = String(req.query.category || 'All');
  const portal = String(req.query.portal || 'All');
  const [feed, examNotifications] = await Promise.all([
    getNotificationsFeed(req.user?.id || null, { category, portal }),
    getExamNotifications({ portal, type: String(req.query.type || 'All') }),
  ]);
  return res.json({ notifications: feed, officialAlerts: examNotifications });
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response) {
  const notif = await repo('notifications').findById(req.params.id);
  if (!notif) return res.status(404).json({ error: 'Notification not found.' });
  const updated = await repo('notifications').updateById(notif._id, { isRead: true });
  return res.json({ notification: updated });
}
