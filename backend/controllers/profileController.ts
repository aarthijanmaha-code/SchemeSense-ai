import fs from 'fs';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import { resolveSafeUploadPath } from '../middleware/upload';
import { repo } from '../utils/store';
import { requireString } from '../validators/index';

export async function getProfile(req: AuthenticatedRequest, res: Response) {
  const profile = await repo('student_profiles').findOne({ userId: req.user!.id });
  return res.json({ profile });
}

export async function upsertProfile(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const body = req.body;

    const fullName = requireString(body.fullName, 2, 100) || req.user!.fullName;
    const dob = requireString(body.dob, 8, 20);
    const state = requireString(body.state, 2, 80);
    const domicile = requireString(body.domicile, 2, 80) || state;
    const qualification = requireString(body.qualification, 2, 50);

    if (!dob || !state || !qualification) {
      return res.status(400).json({ error: 'Date of birth, state, and educational qualification are required.' });
    }

    let targetExamName = body.targetExamName || '';
    if (body.targetExamId) {
      const ex = await repo('exams').findById(body.targetExamId);
      if (ex) targetExamName = ex.name;
    }

    const payload = {
      userId,
      fullName,
      email: req.user!.email,
      dob,
      state,
      district: String(body.district || '').trim(),
      domicile,
      qualification,
      course: String(body.course || '').trim(),
      graduationYear: body.graduationYear ? Number(body.graduationYear) : undefined,
      academicPercentage:
        body.academicPercentage !== undefined && body.academicPercentage !== '' && body.academicPercentage !== null
          ? Number(body.academicPercentage)
          : undefined,
      category: ['General', 'OBC-NCL', 'SC', 'ST', 'EWS'].includes(body.category) ? body.category : 'General',
      isPwBD: Boolean(body.isPwBD),
      annualFamilyIncome: Number(body.annualFamilyIncome || 0),
      institutionName: String(body.institutionName || '').trim(),
      preferredExamCategory: String(body.preferredExamCategory || 'UPSC'),
      preferredLanguage: String(body.preferredLanguage || 'English'),
      dailyStudyHours: Math.min(16, Math.max(1, Number(body.dailyStudyHours || 4))),
      targetExamId: body.targetExamId || undefined,
      targetExamName,
      preparationLevel: ['Beginner', 'Intermediate', 'Advanced'].includes(body.preparationLevel)
        ? body.preparationLevel
        : 'Beginner',
    };

    const profile = await repo('student_profiles').upsert({ userId }, payload);
    await repo('users').updateById(userId, { fullName, onboardingCompleted: true });

    return res.json({ profile, onboardingCompleted: true });
  } catch {
    return res.status(500).json({ error: 'Unable to save student profile.' });
  }
}

export async function listDocuments(req: AuthenticatedRequest, res: Response) {
  const documents = await repo('documents').find({ userId: req.user!.id }, { sort: { createdAt: -1 } });
  return res.json({ documents });
}

export async function uploadDocument(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a PDF, JPG, or PNG file to upload.' });
    }
    const title = requireString(req.body.title, 2, 120) || req.file.originalname;
    const docType = requireString(req.body.docType, 2, 80) || 'Other';

    const doc = await repo('documents').create({
      userId: req.user!.id,
      title,
      docType,
      originalName: req.file.originalname,
      storedFilename: req.file.filename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      verifiedStatus: 'Uploaded',
    });

    return res.status(201).json({ document: doc });
  } catch {
    return res.status(500).json({ error: 'Document upload failed.' });
  }
}

export async function downloadDocument(req: AuthenticatedRequest, res: Response) {
  const doc = await repo('documents').findById(req.params.id);
  if (!doc || String(doc.userId) !== String(req.user!.id)) {
    return res.status(404).json({ error: 'Document not found.' });
  }
  const safePath = resolveSafeUploadPath(doc.storedFilename);
  if (!safePath || !fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'File no longer exists on server.' });
  }
  return res.download(safePath, doc.originalName);
}

export async function deleteDocument(req: AuthenticatedRequest, res: Response) {
  const doc = await repo('documents').findById(req.params.id);
  if (!doc || String(doc.userId) !== String(req.user!.id)) {
    return res.status(404).json({ error: 'Document not found.' });
  }
  const safePath = resolveSafeUploadPath(doc.storedFilename);
  if (safePath && fs.existsSync(safePath)) {
    try {
      fs.unlinkSync(safePath);
    } catch {
      // Ignore cleanup warning
    }
  }
  await repo('documents').deleteById(doc._id);
  return res.json({ deleted: true });
}
