import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import { getExamDetailsWithEligibility, listExamsWithEligibility } from '../services/examService';
import { getScholarshipDetailsWithMatching, listScholarshipsWithMatching } from '../services/scholarshipService';
import { repo } from '../utils/store';

export async function listExams(req: AuthenticatedRequest, res: Response) {
  const exams = await listExamsWithEligibility(req.user?.id || null, {
    search: String(req.query.search || ''),
    category: String(req.query.category || 'All'),
    state: String(req.query.state || 'All'),
  });
  return res.json({ exams });
}

export async function getExamDetails(req: AuthenticatedRequest, res: Response) {
  const includeAi = req.query.explain === 'true';
  const details = await getExamDetailsWithEligibility(req.params.id, req.user?.id || null, includeAi);
  if (!details) return res.status(404).json({ error: 'Exam not found.' });
  return res.json(details);
}

export async function compareExams(req: AuthenticatedRequest, res: Response) {
  const ids: string[] = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 4) : [];
  if (ids.length < 2) {
    return res.status(400).json({ error: 'Select at least 2 exams to compare.' });
  }
  const results = [];
  for (const id of ids) {
    const item = await getExamDetailsWithEligibility(id, req.user?.id || null, false);
    if (item) results.push(item);
  }
  return res.json({ comparisons: results });
}

export async function listScholarships(req: AuthenticatedRequest, res: Response) {
  const scholarships = await listScholarshipsWithMatching(req.user?.id || null, {
    search: String(req.query.search || ''),
    type: String(req.query.type || 'All'),
    state: String(req.query.state || 'All'),
  });
  return res.json({ scholarships });
}

export async function getScholarshipDetails(req: AuthenticatedRequest, res: Response) {
  const includeAi = req.query.explain === 'true';
  const details = await getScholarshipDetailsWithMatching(req.params.id, req.user?.id || null, includeAi);
  if (!details) return res.status(404).json({ error: 'Scholarship not found.' });
  return res.json(details);
}

export async function compareScholarships(req: AuthenticatedRequest, res: Response) {
  const ids: string[] = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 4) : [];
  if (ids.length < 2) {
    return res.status(400).json({ error: 'Select at least 2 scholarships to compare.' });
  }
  const results = [];
  for (const id of ids) {
    const item = await getScholarshipDetailsWithMatching(id, req.user?.id || null, false);
    if (item) results.push(item);
  }
  return res.json({ comparisons: results });
}

export async function listSavedOpportunities(req: AuthenticatedRequest, res: Response) {
  const saved = await repo('saved_opportunities').find({ userId: req.user!.id }, { sort: { createdAt: -1 } });
  return res.json({ saved });
}

export async function toggleSaveOpportunity(req: AuthenticatedRequest, res: Response) {
  const { opportunityType, opportunityId, title, deadline, providerOrOrg } = req.body;
  if (!['exam', 'scholarship'].includes(opportunityType) || !opportunityId) {
    return res.status(400).json({ error: 'Invalid opportunity details.' });
  }
  const existing = await repo('saved_opportunities').findOne({
    userId: req.user!.id,
    opportunityType,
    opportunityId,
  });
  if (existing) {
    await repo('saved_opportunities').deleteById(existing._id);
    return res.json({ saved: false });
  }
  const created = await repo('saved_opportunities').create({
    userId: req.user!.id,
    opportunityType,
    opportunityId,
    title: title || 'Opportunity',
    deadline: deadline || '',
    providerOrOrg: providerOrOrg || '',
  });
  return res.status(201).json({ saved: true, item: created });
}

export async function listApplications(req: AuthenticatedRequest, res: Response) {
  const applications = await repo('applications').find({ userId: req.user!.id }, { sort: { deadline: 1, createdAt: -1 } });
  return res.json({ applications });
}

export async function createOrUpdateApplication(req: AuthenticatedRequest, res: Response) {
  const userId = req.user!.id;
  const { id, opportunityType, opportunityId, title, organization, status, deadline, renewalDate, applicationReferenceNo, checklist, notes } = req.body;

  if (id) {
    const existing = await repo('applications').findById(id);
    if (!existing || String(existing.userId) !== String(userId)) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    const updated = await repo('applications').updateById(id, {
      status: status || existing.status,
      renewalDate: renewalDate !== undefined ? renewalDate : existing.renewalDate,
      applicationReferenceNo: applicationReferenceNo !== undefined ? applicationReferenceNo : existing.applicationReferenceNo,
      checklist: Array.isArray(checklist) ? checklist : existing.checklist,
      notes: notes !== undefined ? notes : existing.notes,
    });
    return res.json({ application: updated });
  }

  if (!['exam', 'scholarship'].includes(opportunityType) || !opportunityId || !title) {
    return res.status(400).json({ error: 'Missing required application fields.' });
  }

  const existingForOpp = await repo('applications').findOne({ userId, opportunityType, opportunityId });
  if (existingForOpp) {
    return res.json({ application: existingForOpp });
  }

  const created = await repo('applications').create({
    userId,
    opportunityType,
    opportunityId,
    title,
    organization: organization || '',
    status: status || 'Preparing',
    deadline: deadline || '',
    renewalDate: renewalDate || '',
    applicationReferenceNo: applicationReferenceNo || '',
    checklist: Array.isArray(checklist)
      ? checklist
      : [
          { item: 'Verify official eligibility & notification', completed: true },
          { item: 'Prepare required identity & category certificates', completed: false },
          { item: 'Submit online form & save acknowledgement', completed: false },
        ],
    notes: notes || '',
  });
  return res.status(201).json({ application: created });
}

export async function deleteApplication(req: AuthenticatedRequest, res: Response) {
  const existing = await repo('applications').findById(req.params.id);
  if (!existing || String(existing.userId) !== String(req.user!.id)) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  await repo('applications').deleteById(existing._id);
  return res.json({ deleted: true });
}
