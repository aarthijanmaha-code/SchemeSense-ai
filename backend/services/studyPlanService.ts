import { repo } from '../utils/store';
import { generateStudyTimetableAI } from './geminiService';

export async function createOrRegenerateStudyPlan(userId: string, examId: string, dailyHours: number, preparationLevel: 'Beginner' | 'Intermediate' | 'Advanced') {
  const exam = await repo('exams').findById(examId);
  if (!exam) throw new Error('Selected examination not found');

  const subjects = await repo('subjects').find({ examId: exam._id });
  const topics = await repo('syllabus_topics').find({ examId: exam._id }, { sort: { orderIndex: 1 } });

  const structuredSubjects =
    subjects.length > 0
      ? subjects.map((s) => ({
          name: s.name,
          topics: topics
            .filter((t) => String(t.subjectId) === String(s._id))
            .map((t) => ({ title: t.title, difficulty: t.difficulty })),
        }))
      : (exam.syllabusSummary || []).map((s: any) => ({
          name: s.subject,
          topics: (s.topics || []).map((title: string) => ({ title, difficulty: 'Medium' })),
        }));

  const aiResult = await generateStudyTimetableAI({
    examName: exam.name,
    dailyHours,
    preparationLevel,
    subjects: structuredSubjects,
  });

  // Deactivate previous plans
  const existingPlans = await repo('study_plans').find({ userId, isActive: true });
  for (const p of existingPlans) {
    await repo('study_plans').updateById(p._id, { isActive: false });
  }

  const totalMins = dailyHours * 60;
  const dailySlots = [];
  if (topics.length > 0) {
    const slotCount = Math.min(3, topics.length);
    const perSlot = Math.round(totalMins / slotCount);
    const labels = ['Morning Core Block', 'Afternoon Concept Block', 'Evening Practice & Revision'];
    for (let i = 0; i < slotCount; i++) {
      dailySlots.push({
        slotLabel: labels[i] || `Study Block ${i + 1}`,
        subject: topics[i].subjectName,
        topicTitle: topics[i].title,
        topicId: topics[i]._id,
        durationMinutes: perSlot,
        completed: false,
      });
    }
  } else {
    const fallbackTopics = exam.syllabusSummary?.[0]?.topics || ['Core Exam Syllabus Overview'];
    const fallbackSub = exam.syllabusSummary?.[0]?.subject || exam.category;
    dailySlots.push({
      slotLabel: 'Primary Study Block',
      subject: fallbackSub,
      topicTitle: fallbackTopics[0],
      topicId: '',
      durationMinutes: totalMins,
      completed: false,
    });
  }

  const created = await repo('study_plans').create({
    userId,
    examId: exam._id,
    examName: exam.name,
    dailyHours,
    preparationLevel,
    aiStrategySummary: aiResult.data.strategySummary,
    weeklySchedule: aiResult.data.weeklySchedule,
    dailySlots,
    isActive: true,
  });

  return { plan: created, aiPowered: aiResult.aiPowered };
}
