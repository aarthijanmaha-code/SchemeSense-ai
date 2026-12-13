import { repo } from '../utils/store';
import { evaluateScholarshipEligibility } from './eligibilityService';
import { explainEligibilityResultAI } from './geminiService';

export async function listScholarshipsWithMatching(userId: string | null, filters: { search?: string; type?: string; state?: string }) {
  const query: Record<string, any> = {};
  if (filters.type && filters.type !== 'All') {
    query.type = filters.type;
  }
  if (filters.state && filters.state !== 'All') {
    query.state = filters.state;
  }

  let items = await repo('scholarships').find(query, { sort: { applicationDeadline: 1 } });

  if (filters.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.eligibilitySummary.toLowerCase().includes(q)
    );
  }

  const profile = userId ? await repo('student_profiles').findOne({ userId }) : null;
  const rules = await repo('scholarship_eligibility_rules').find();
  const ruleByScholarship = new Map(rules.map((r) => [String(r.scholarshipId), r]));

  return items.map((s) => {
    const rule = ruleByScholarship.get(String(s._id));
    const assessment = evaluateScholarshipEligibility(profile, s, rule);
    return {
      ...s,
      eligibility: assessment,
    };
  });
}

export async function getScholarshipDetailsWithMatching(scholarshipId: string, userId: string | null, includeAiExplanation = false) {
  const scholarship = await repo('scholarships').findById(scholarshipId);
  if (!scholarship) return null;

  const rule = await repo('scholarship_eligibility_rules').findOne({ scholarshipId: scholarship._id });
  const profile = userId ? await repo('student_profiles').findOne({ userId }) : null;
  const assessment = evaluateScholarshipEligibility(profile, scholarship, rule);

  let aiExplanation = '';
  if (includeAiExplanation && profile) {
    const studentSummary = `Qualification: ${profile.qualification}, Course: ${profile.course || 'N/A'}, Annual Income: INR ${profile.annualFamilyIncome}, Category: ${profile.category}, Domicile: ${profile.domicile}, Marks: ${profile.academicPercentage ?? 'Not specified'}%`;
    const aiRes = await explainEligibilityResultAI({
      opportunityType: 'scholarship',
      opportunityName: scholarship.name,
      deterministicStatus: assessment.status,
      checks: assessment.checks,
      studentSummary,
    });
    aiExplanation = aiRes.text;

    await repo('eligibility_assessments').upsert(
      { userId, opportunityType: 'scholarship', opportunityId: scholarship._id },
      {
        status: assessment.status,
        checks: assessment.checks,
        aiExplanation,
        assessedAt: new Date().toISOString(),
      }
    );
  }

  return { scholarship, rule, eligibility: assessment, aiExplanation };
}
