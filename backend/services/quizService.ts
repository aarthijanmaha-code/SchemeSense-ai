import { repo } from '../utils/store';
import { generateAdaptiveRecommendationsAI, generateDailyQuizQuestionsAI } from './geminiService';

const SPACED_INTERVALS = [1, 2, 4, 7, 15, 30] as const;

export async function generateOrFetchDailyQuiz(params: {
  userId: string;
  topicId?: string;
  subject?: string;
  topic?: string;
  examName?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  count?: number;
  quizType?: 'daily' | 'topic' | 'subject' | 'revision';
}) {
  const count = Math.min(Math.max(params.count || 5, 3), 10);
  const difficulty = params.difficulty || 'Medium';

  // Ensure quiz reflects topics actually studied today when quizType === 'daily'
  const todayStr = new Date().toISOString().slice(0, 10);
  let targetTopic = params.topic || '';
  let targetSubject = params.subject || '';
  let targetTopicId = params.topicId || '';
  let targetExamName = params.examName || 'Competitive Exam';

  if (!targetTopic) {
    const todaySessions = await repo('study_sessions').find({ userId: params.userId, dateStr: todayStr });
    if (todaySessions.length > 0) {
      const latest = todaySessions[todaySessions.length - 1];
      targetTopic = latest.topicTitle;
      targetSubject = latest.subjectName;
      targetTopicId = latest.topicId || '';
    }
  }

  if (!targetTopic) {
    throw new Error('Study and mark at least one topic completed today to unlock your Daily Quiz.');
  }

  // Pull verified questions from bank first
  let bankQuestions = await repo('question_bank').find({
    topic: targetTopic,
    verificationStatus: 'Verified',
  });

  if (bankQuestions.length === 0 && targetSubject) {
    bankQuestions = await repo('question_bank').find({
      subject: targetSubject,
      verificationStatus: 'Verified',
    });
  }

  const selectedQuestions = bankQuestions.slice(0, count);

  // If fewer than count, generate AI practice questions via Gemini & persist with clear AI label
  let aiGeneratedCount = 0;
  if (selectedQuestions.length < count) {
    const needed = count - selectedQuestions.length;
    const material = targetTopicId ? await repo('study_materials').findOne({ topicId: targetTopicId }) : null;
    const aiRes = await generateDailyQuizQuestionsAI({
      examName: targetExamName,
      subject: targetSubject || 'General Studies',
      topic: targetTopic,
      difficulty,
      count: needed,
      studyNotes: material?.content,
    });

    for (const q of aiRes.questions) {
      const savedQ = await repo('question_bank').create({
        examName: targetExamName,
        subject: q.subject || targetSubject || 'General Studies',
        topicId: targetTopicId || undefined,
        topic: q.topic || targetTopic,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : difficulty,
        sourceType: 'ai_generated',
        year: null,
        verificationStatus: 'Pending Review',
      });
      selectedQuestions.push(savedQ);
      aiGeneratedCount++;
    }
  }

  const attempt = await repo('quiz_attempts').create({
    userId: params.userId,
    quizType: params.quizType || 'daily',
    title: `${targetTopic} — ${params.quizType === 'revision' ? 'Revision Quiz' : 'Daily Quiz'}`,
    examName: targetExamName,
    subject: targetSubject,
    topic: targetTopic,
    topicId: targetTopicId || undefined,
    questionIds: selectedQuestions.map((q) => q._id),
    answers: [],
    timeLimitSeconds: selectedQuestions.length * 60,
    negativeMarking: 0,
    status: 'in_progress',
  });

  return {
    attempt,
    questions: selectedQuestions,
    aiGeneratedCount,
  };
}

export async function scoreAndFinalizeQuizAttempt(params: {
  attemptId: string;
  userId: string;
  answers: { questionId: string; selectedIndex: number; markedForReview?: boolean }[];
  timeSpentSeconds: number;
}) {
  const attempt = await repo('quiz_attempts').findById(params.attemptId);
  if (!attempt || String(attempt.userId) !== String(params.userId)) {
    throw new Error('Quiz attempt not found');
  }

  const questions = await repo('question_bank').find({ _id: { $in: attempt.questionIds } });
  const qMap = new Map(questions.map((q) => [String(q._id), q]));
  const ansMap = new Map((params.answers || []).map((a) => [String(a.questionId), a]));

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const breakdown = attempt.questionIds.map((qId: string) => {
    const q = qMap.get(String(qId));
    const userAns = ansMap.get(String(qId));
    const selectedIndex = userAns && typeof userAns.selectedIndex === 'number' ? userAns.selectedIndex : -1;
    if (!q) {
      return null;
    }
    const isCorrect = selectedIndex === q.correctIndex;
    if (selectedIndex < 0) unansweredCount++;
    else if (isCorrect) correctCount++;
    else wrongCount++;

    return {
      questionId: q._id,
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
      sourceType: q.sourceType,
      subject: q.subject,
      topic: q.topic,
    };
  }).filter(Boolean);

  const totalQuestions = breakdown.length || 1;
  const neg = Number(attempt.negativeMarking || 0);
  const rawScore = Math.max(0, Number((correctCount * 1 - wrongCount * neg).toFixed(2)));
  const maxScore = totalQuestions;
  const percentage = Math.round((rawScore / maxScore) * 100);

  let performanceBand: 'Needs Revision' | 'Practice More' | 'Good Progress' = 'Practice More';
  if (percentage < 40) performanceBand = 'Needs Revision';
  else if (percentage > 70) performanceBand = 'Good Progress';

  await repo('quiz_attempts').updateById(attempt._id, {
    answers: params.answers,
    timeSpentSeconds: params.timeSpentSeconds,
    status: 'completed',
  });

  // Update Topic Mastery
  const topicKey = attempt.topic || breakdown[0]?.topic || 'General Topic';
  const subjectKey = attempt.subject || breakdown[0]?.subject || 'General Studies';
  const existingMastery = await repo('topic_mastery').findOne({ userId: params.userId, topic: topicKey });

  const newAttemptsCount = (existingMastery?.attemptsCount || 0) + 1;
  const newTotalQ = (existingMastery?.totalQuestions || 0) + totalQuestions;
  const newCorrect = (existingMastery?.correctAnswers || 0) + correctCount;
  const newMasteryPercent = Math.round((newCorrect / Math.max(1, newTotalQ)) * 100);
  const newClass: 'Needs Revision' | 'Practice More' | 'Good Progress' =
    newMasteryPercent < 40 ? 'Needs Revision' : newMasteryPercent > 70 ? 'Good Progress' : 'Practice More';

  await repo('topic_mastery').upsert(
    { userId: params.userId, topic: topicKey },
    {
      topicId: attempt.topicId || undefined,
      subject: subjectKey,
      attemptsCount: newAttemptsCount,
      totalQuestions: newTotalQ,
      correctAnswers: newCorrect,
      masteryPercent: newMasteryPercent,
      classification: newClass,
      lastPracticedAt: new Date().toISOString(),
    }
  );

  // Mark today's study session quizCompleted if applicable
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySessions = await repo('study_sessions').find({ userId: params.userId, dateStr: todayStr, topicTitle: topicKey });
  for (const s of todaySessions) {
    await repo('study_sessions').updateById(s._id, { quizCompleted: true });
  }

  // Adaptive Spaced Revision Scheduling (Day 1, 2, 4, 7, 15, 30)
  const existingRevs = await repo('revision_schedule').find({ userId: params.userId, topic: topicKey, status: 'Pending' });
  if (existingRevs.length === 0) {
    const intervalsToSchedule = performanceBand === 'Needs Revision' ? [1, 2, 4, 7, 15, 30] : [2, 4, 7, 15, 30];
    for (const intervalDay of intervalsToSchedule) {
      const dueDate = new Date(Date.now() + intervalDay * 86400000).toISOString().slice(0, 10);
      await repo('revision_schedule').create({
        userId: params.userId,
        topicId: attempt.topicId || undefined,
        subject: subjectKey,
        topic: topicKey,
        intervalDay,
        dueDate,
        status: 'Pending',
        priority: performanceBand === 'Needs Revision' && intervalDay <= 4 ? 'High' : 'Normal',
      });
    }
  }

  // Generate AI improvement recommendation
  const aiRec = await generateAdaptiveRecommendationsAI({
    examName: attempt.examName || 'Competitive Exam',
    weakTopics: performanceBand !== 'Good Progress' ? [{ topic: topicKey, subject: subjectKey, masteryPercent: newMasteryPercent }] : [],
    strongTopics: performanceBand === 'Good Progress' ? [{ topic: topicKey, subject: subjectKey, masteryPercent: newMasteryPercent }] : [],
    averageScore: percentage,
  });

  const result = await repo('quiz_results').create({
    attemptId: attempt._id,
    userId: params.userId,
    quizType: attempt.quizType,
    title: attempt.title,
    subject: subjectKey,
    topic: topicKey,
    totalQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    rawScore,
    maxScore,
    percentage,
    performanceBand,
    questionBreakdown: breakdown,
    aiImprovementNote: aiRec.data.summary,
  });

  return result;
}
