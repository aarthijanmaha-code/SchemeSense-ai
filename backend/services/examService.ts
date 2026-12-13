import { repo } from '../utils/store';
import { evaluateExamEligibility } from './eligibilityService';
import { explainEligibilityResultAI } from './geminiService';

export async function listExamsWithEligibility(userId: string | null, filters: { search?: string; category?: string; state?: string }) {
  const query: Record<string, any> = {};
  if (filters.category && filters.category !== 'All') {
    query.category = filters.category;
  }
  if (filters.state && filters.state !== 'All') {
    query.state = filters.state;
  }

  let exams = await repo('exams').find(query, { sort: { applicationDeadline: 1 } });

  if (filters.search) {
    const q = filters.search.toLowerCase();
    exams = exams.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.conductingOrg.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.qualification.toLowerCase().includes(q)
    );
  }

  const profile = userId ? await repo('student_profiles').findOne({ userId }) : null;
  const rules = await repo('exam_eligibility_rules').find();
  const ruleByExam = new Map(rules.map((r) => [String(r.examId), r]));

  return exams.map((exam) => {
    const rule = ruleByExam.get(String(exam._id));
    const assessment = evaluateExamEligibility(profile, exam, rule);
    return {
      ...exam,
      eligibility: assessment,
    };
  });
}

export async function getExamDetailsWithEligibility(examId: string, userId: string | null, includeAiExplanation = false) {
  const exam = await repo('exams').findById(examId);
  if (!exam) return null;

  const rule = await repo('exam_eligibility_rules').findOne({ examId: exam._id });
  const profile = userId ? await repo('student_profiles').findOne({ userId }) : null;
  const assessment = evaluateExamEligibility(profile, exam, rule);

  let aiExplanation = '';
  if (includeAiExplanation && profile) {
    const studentSummary = `Qualification: ${profile.qualification}, Course: ${profile.course || 'N/A'}, DOB: ${profile.dob}, Category: ${profile.category}, PwBD: ${profile.isPwBD ? 'Yes' : 'No'}, State: ${profile.state}, Marks: ${profile.academicPercentage ?? 'Not specified'}%`;
    const aiRes = await explainEligibilityResultAI({
      opportunityType: 'exam',
      opportunityName: exam.name,
      deterministicStatus: assessment.status,
      checks: assessment.checks,
      studentSummary,
    });
    aiExplanation = aiRes.text;

    await repo('eligibility_assessments').upsert(
      { userId, opportunityType: 'exam', opportunityId: exam._id },
      {
        status: assessment.status,
        checks: assessment.checks,
        aiExplanation,
        assessedAt: new Date().toISOString(),
      }
    );
  }

  return { exam, rule, eligibility: assessment, aiExplanation };
}
