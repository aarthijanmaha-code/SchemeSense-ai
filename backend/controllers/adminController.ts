import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import { repo } from '../utils/store';
import { isSafeHttpUrl, requireString } from '../validators/index';

async function logAdminAction(req: AuthenticatedRequest, action: string, targetCollection: string, targetId: string, details: string) {
  await repo('admin_audit_logs').create({
    adminId: req.user!.id,
    adminEmail: req.user!.email,
    action,
    targetCollection,
    targetId,
    details,
  });
}

export async function getAdminOverview(_req: AuthenticatedRequest, res: Response) {
  const [usersCount, examsCount, scholarshipsCount, questionsCount, pendingQuestions, pendingNotifs, auditLogs] =
    await Promise.all([
      repo('users').count({ role: 'student' }),
      repo('exams').count(),
      repo('scholarships').count(),
      repo('question_bank').count(),
      repo('question_bank').find({ verificationStatus: 'Pending Review' }),
      repo('exam_notifications').find({ verificationStatus: 'Pending Verification' }),
      repo('admin_audit_logs').find({}, { sort: { createdAt: -1 }, limit: 25 }),
    ]);

  return res.json({
    stats: {
      students: usersCount,
      exams: examsCount,
      scholarships: scholarshipsCount,
      questions: questionsCount,
      pendingQuestions: pendingQuestions.length,
      pendingNotifications: pendingNotifs.length,
    },
    pendingQuestions,
    pendingNotifications: pendingNotifs,
    auditLogs,
  });
}

// ---- Admin Exams ----
export async function adminCreateOrUpdateExam(req: AuthenticatedRequest, res: Response) {
  try {
    const b = req.body;
    const name = requireString(b.name, 3, 180);
    const category = requireString(b.category, 2, 50);
    const conductingOrg = requireString(b.conductingOrg, 2, 160);
    if (!name || !category || !conductingOrg) {
      return res.status(400).json({ error: 'Exam name, category, and conducting organization are required.' });
    }
    if (!isSafeHttpUrl(b.officialNotificationUrl) || !isSafeHttpUrl(b.officialApplicationUrl)) {
      return res.status(400).json({ error: 'Official URLs must use http:// or https://.' });
    }

    const examPayload = {
      code: b.code || `EXAM-${Date.now()}`,
      name,
      category,
      state: b.state || 'All India',
      conductingOrg,
      qualification: b.qualification || 'Graduate',
      ageLimitText: b.ageLimitText || '18 to 30 years',
      ageRelaxationSummary: b.ageRelaxationSummary || 'OBC: +3 yrs | SC/ST: +5 yrs',
      selectionProcess: Array.isArray(b.selectionProcess) ? b.selectionProcess : ['Written Exam', 'Document Verification'],
      syllabusSummary: Array.isArray(b.syllabusSummary) ? b.syllabusSummary : [],
      examPattern: b.examPattern || 'Objective Multiple Choice Examination',
      negativeMarking: Number(b.negativeMarking || 0),
      applicationStartDate: b.applicationStartDate || new Date().toISOString().slice(0, 10),
      applicationDeadline: b.applicationDeadline || '2026-12-31',
      examDate: b.examDate || '2027-02-15',
      officialNotificationUrl: b.officialNotificationUrl || 'https://upsc.gov.in',
      officialApplicationUrl: b.officialApplicationUrl || 'https://upsc.gov.in',
      lastVerifiedDate: new Date().toISOString().slice(0, 10),
      verificationStatus: 'Verified',
      jobCategory: b.jobCategory || 'Government Service',
      salaryScale: b.salaryScale || 'Pay Matrix Level 6+',
    };

    const exam = b._id
      ? await repo('exams').updateById(b._id, examPayload)
      : await repo('exams').create(examPayload);

    const rulePayload = {
      examId: exam._id,
      minQualification: b.minQualification || 'Graduate',
      minPercentageRequired: b.minPercentageRequired !== undefined && b.minPercentageRequired !== '' ? Number(b.minPercentageRequired) : null,
      minAge: Number(b.minAge || 18),
      maxAgeGeneral: Number(b.maxAgeGeneral || 30),
      ageCutoffDate: b.ageCutoffDate || '2026-08-01',
      ageRelaxations: b.ageRelaxations || { General: 0, EWS: 0, 'OBC-NCL': 3, SC: 5, ST: 5, PwBD: 10 },
      domicileRequired: b.domicileRequired || null,
      allowedCourses: Array.isArray(b.allowedCourses) ? b.allowedCourses : [],
      officialRuleNotes: b.officialRuleNotes || '',
    };
    await repo('exam_eligibility_rules').upsert({ examId: exam._id }, rulePayload);

    await logAdminAction(req, b._id ? 'UPDATE_EXAM' : 'CREATE_EXAM', 'exams', exam._id, `Verified exam ${name}`);
    return res.status(b._id ? 200 : 201).json({ exam });
  } catch {
    return res.status(500).json({ error: 'Unable to save exam.' });
  }
}

export async function adminDeleteExam(req: AuthenticatedRequest, res: Response) {
  await repo('exams').deleteById(req.params.id);
  await repo('exam_eligibility_rules').deleteMany({ examId: req.params.id });
  await logAdminAction(req, 'DELETE_EXAM', 'exams', req.params.id, 'Removed exam record');
  return res.json({ deleted: true });
}

// ---- Admin Scholarships ----
export async function adminCreateOrUpdateScholarship(req: AuthenticatedRequest, res: Response) {
  try {
    const b = req.body;
    const name = requireString(b.name, 3, 180);
    const provider = requireString(b.provider, 2, 160);
    if (!name || !provider) {
      return res.status(400).json({ error: 'Scholarship name and provider are required.' });
    }
    if (!isSafeHttpUrl(b.officialWebsite)) {
      return res.status(400).json({ error: 'Official website must use http:// or https://.' });
    }

    const payload = {
      code: b.code || `SCH-${Date.now()}`,
      name,
      provider,
      type: b.type || 'Central Government',
      state: b.state || 'All India',
      eligibilitySummary: b.eligibilitySummary || 'Refer to official scheme guidelines.',
      incomeLimitText: b.incomeLimitText || 'Up to INR 2,50,000 per annum',
      academicRequirementText: b.academicRequirementText || 'Passed previous qualifying exam',
      courseRequirements: b.courseRequirements || 'Recognized Diploma / UG / PG courses',
      benefitAmount: b.benefitAmount || 'Tuition Fee + Maintenance Allowance',
      applicationDeadline: b.applicationDeadline || '2026-12-31',
      requiredDocuments: Array.isArray(b.requiredDocuments) ? b.requiredDocuments : ['Income Certificate', 'Aadhaar Card', 'Marksheet'],
      renewalConditions: b.renewalConditions || 'Annual promotion with minimum 75% attendance.',
      officialWebsite: b.officialWebsite || 'https://scholarships.gov.in',
      lastVerifiedDate: new Date().toISOString().slice(0, 10),
      verificationStatus: 'Verified',
    };

    const scholarship = b._id
      ? await repo('scholarships').updateById(b._id, payload)
      : await repo('scholarships').create(payload);

    await repo('scholarship_eligibility_rules').upsert(
      { scholarshipId: scholarship._id },
      {
        allowedQualifications: Array.isArray(b.allowedQualifications) ? b.allowedQualifications : ['12th', 'Undergraduate', 'Graduate', 'Postgraduate'],
        minPercentage: b.minPercentage !== undefined && b.minPercentage !== '' ? Number(b.minPercentage) : null,
        maxAnnualIncome: b.maxAnnualIncome !== undefined && b.maxAnnualIncome !== '' ? Number(b.maxAnnualIncome) : 500000,
        allowedCategories: Array.isArray(b.allowedCategories) ? b.allowedCategories : [],
        allowedStates: Array.isArray(b.allowedStates) ? b.allowedStates : [],
        requiresDomicile: Boolean(b.requiresDomicile),
        allowedCourses: Array.isArray(b.allowedCourses) ? b.allowedCourses : [],
      }
    );

    await logAdminAction(req, b._id ? 'UPDATE_SCHOLARSHIP' : 'CREATE_SCHOLARSHIP', 'scholarships', scholarship._id, `Verified scheme ${name}`);
    return res.status(b._id ? 200 : 201).json({ scholarship });
  } catch {
    return res.status(500).json({ error: 'Unable to save scholarship.' });
  }
}

export async function adminDeleteScholarship(req: AuthenticatedRequest, res: Response) {
  await repo('scholarships').deleteById(req.params.id);
  await repo('scholarship_eligibility_rules').deleteMany({ scholarshipId: req.params.id });
  await logAdminAction(req, 'DELETE_SCHOLARSHIP', 'scholarships', req.params.id, 'Removed scholarship record');
  return res.json({ deleted: true });
}

// ---- Admin Question Bank & Mock Tests ----
export async function adminListQuestions(req: AuthenticatedRequest, res: Response) {
  const filter: Record<string, any> = {};
  if (req.query.sourceType && req.query.sourceType !== 'All') filter.sourceType = String(req.query.sourceType);
  if (req.query.verificationStatus && req.query.verificationStatus !== 'All') filter.verificationStatus = String(req.query.verificationStatus);
  const questions = await repo('question_bank').find(filter, { sort: { createdAt: -1 }, limit: 100 });
  return res.json({ questions });
}

export async function adminCreateQuestion(req: AuthenticatedRequest, res: Response) {
  const b = req.body;
  if (!b.question || !Array.isArray(b.options) || b.options.length !== 4) {
    return res.status(400).json({ error: 'Question text and exactly 4 options are required.' });
  }
  const saved = await repo('question_bank').create({
    examId: b.examId || undefined,
    examName: b.examName || 'General',
    subject: b.subject || 'General Studies',
    topic: b.topic || 'Core Concepts',
    question: b.question,
    options: b.options,
    correctIndex: Number(b.correctIndex || 0),
    explanation: b.explanation || 'Verified answer explanation.',
    difficulty: ['Easy', 'Medium', 'Hard'].includes(b.difficulty) ? b.difficulty : 'Medium',
    sourceType: ['pyq', 'admin_verified', 'ai_generated'].includes(b.sourceType) ? b.sourceType : 'admin_verified',
    year: b.sourceType === 'pyq' && b.year ? Number(b.year) : null,
    verificationStatus: 'Verified',
  });
  await logAdminAction(req, 'CREATE_QUESTION', 'question_bank', saved._id, `Added ${saved.sourceType} question on ${saved.topic}`);
  return res.status(201).json({ question: saved });
}

export async function adminReviewQuestion(req: AuthenticatedRequest, res: Response) {
  const { status } = req.body;
  if (!['Verified', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Verified or Rejected.' });
  }
  const updated = await repo('question_bank').updateById(req.params.id, { verificationStatus: status });
  if (!updated) return res.status(404).json({ error: 'Question not found.' });
  await logAdminAction(req, `QUESTION_${status.toUpperCase()}`, 'question_bank', req.params.id, `Marked question as ${status}`);
  return res.json({ question: updated });
}

// ---- Admin Official Notification Publishing ----
export async function adminPublishNotification(req: AuthenticatedRequest, res: Response) {
  const b = req.body;
  if (!b.title || !b.portal || !b.summary) {
    return res.status(400).json({ error: 'Title, portal, and summary are required.' });
  }
  if (!isSafeHttpUrl(b.officialSourceUrl)) {
    return res.status(400).json({ error: 'Invalid official source URL.' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const examNotif = await repo('exam_notifications').create({
    examId: b.examId || undefined,
    title: b.title,
    portal: b.portal,
    category: b.category || 'Exam Alert',
    type: b.type || 'New Notification',
    officialSourceUrl: b.officialSourceUrl || 'https://upsc.gov.in',
    publicationDate: b.publicationDate || today,
    lastCheckedDate: today,
    applicationDeadline: b.applicationDeadline || '',
    verificationStatus: 'Verified',
    summary: b.summary,
    updateHistory: [{ date: today, note: `Verified & published by ${req.user!.email}` }],
  });

  await repo('notifications').create({
    userId: null,
    title: b.title,
    message: b.summary,
    category: b.category || 'Exam Alert',
    portalName: b.portal,
    officialSourceUrl: b.officialSourceUrl || '',
    publicationDate: b.publicationDate || today,
    lastCheckedDate: today,
    deadlineDate: b.applicationDeadline || '',
    verificationStatus: 'Verified',
    isRead: false,
  });

  await logAdminAction(req, 'PUBLISH_NOTIFICATION', 'exam_notifications', examNotif._id, `Published verified notice: ${b.title}`);
  return res.status(201).json({ notification: examNotif });
}
