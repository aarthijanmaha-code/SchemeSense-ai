import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Model } from 'mongoose';
import { isMongoConnected } from '../config/db';
import {
  AdminAuditLogModel,
  ApplicationModel,
  DocumentModel,
  EligibilityAssessmentModel,
  ExamEligibilityRuleModel,
  ExamModel,
  ExamNotificationModel,
  MockTestModel,
  NotificationModel,
  QuestionBankModel,
  QuizAttemptModel,
  QuizResultModel,
  RevisionScheduleModel,
  SavedOpportunityModel,
  ScholarshipEligibilityRuleModel,
  ScholarshipModel,
  StudentProfileModel,
  StudyMaterialModel,
  StudyPlanModel,
  StudySessionModel,
  SubjectModel,
  SyllabusTopicModel,
  TopicMasteryModel,
  UserModel,
} from '../models/schemas';

export type CollectionName =
  | 'users'
  | 'student_profiles'
  | 'exams'
  | 'exam_notifications'
  | 'exam_eligibility_rules'
  | 'scholarships'
  | 'scholarship_eligibility_rules'
  | 'documents'
  | 'eligibility_assessments'
  | 'saved_opportunities'
  | 'applications'
  | 'study_plans'
  | 'study_sessions'
  | 'subjects'
  | 'syllabus_topics'
  | 'study_materials'
  | 'question_bank'
  | 'quiz_attempts'
  | 'quiz_results'
  | 'topic_mastery'
  | 'revision_schedule'
  | 'mock_tests'
  | 'notifications'
  | 'admin_audit_logs';

const MODEL_MAP: Record<CollectionName, Model<any>> = {
  users: UserModel,
  student_profiles: StudentProfileModel,
  exams: ExamModel,
  exam_notifications: ExamNotificationModel,
  exam_eligibility_rules: ExamEligibilityRuleModel,
  scholarships: ScholarshipModel,
  scholarship_eligibility_rules: ScholarshipEligibilityRuleModel,
  documents: DocumentModel,
  eligibility_assessments: EligibilityAssessmentModel,
  saved_opportunities: SavedOpportunityModel,
  applications: ApplicationModel,
  study_plans: StudyPlanModel,
  study_sessions: StudySessionModel,
  subjects: SubjectModel,
  syllabus_topics: SyllabusTopicModel,
  study_materials: StudyMaterialModel,
  question_bank: QuestionBankModel,
  quiz_attempts: QuizAttemptModel,
  quiz_results: QuizResultModel,
  topic_mastery: TopicMasteryModel,
  revision_schedule: RevisionScheduleModel,
  mock_tests: MockTestModel,
  notifications: NotificationModel,
  admin_audit_logs: AdminAuditLogModel,
};

const STORE_FILE = path.resolve('/tmp', 'schemesense_store.json');

type MemoryDoc = Record<string, any>;
const memoryDb: Record<string, MemoryDoc[]> = {};

function loadMemoryDb() {
  if (Object.keys(memoryDb).length > 0) return;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      for (const k of Object.keys(parsed)) {
        memoryDb[k] = parsed[k];
      }
    }
  } catch {
    // Ignore corrupt snapshot and start fresh
  }
}

function saveMemoryDb() {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(memoryDb));
  } catch {
    // Ignore disk write issues in read-only environments
  }
}

export function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function normalizeId(val: any): string {
  if (val == null) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val.toString) return val.toString();
  return String(val);
}

function matchFilter(doc: MemoryDoc, filter: Record<string, any>): boolean {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchFilter(doc, sub))) return false;
      continue;
    }
    const docVal = doc[key];
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof RegExp)) {
      if ('$in' in cond && Array.isArray(cond.$in)) {
        const normalizedTargets = cond.$in.map(normalizeId);
        if (Array.isArray(docVal)) {
          if (!docVal.some((v) => normalizedTargets.includes(normalizeId(v)))) return false;
        } else {
          if (!normalizedTargets.includes(normalizeId(docVal))) return false;
        }
      }
      if ('$ne' in cond) {
        if (normalizeId(docVal) === normalizeId(cond.$ne)) return false;
      }
      if ('$regex' in cond) {
        const re = new RegExp(cond.$regex, cond.$options || '');
        if (!re.test(String(docVal ?? ''))) return false;
      }
      if ('$gte' in cond && !(docVal >= cond.$gte)) return false;
      if ('$lte' in cond && !(docVal <= cond.$lte)) return false;
      continue;
    }
    if (cond instanceof RegExp) {
      if (!cond.test(String(docVal ?? ''))) return false;
      continue;
    }
    if (Array.isArray(docVal)) {
      if (!docVal.map(normalizeId).includes(normalizeId(cond))) return false;
    } else if (normalizeId(docVal) !== normalizeId(cond)) {
      return false;
    }
  }
  return true;
}

function serializeDoc(doc: any): any {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    return { ...obj, _id: normalizeId(obj._id) };
  }
  return { ...doc, _id: normalizeId(doc._id) };
}

export class Repo {
  private name: CollectionName;
  private model: Model<any>;

  constructor(name: CollectionName) {
    this.name = name;
    this.model = MODEL_MAP[name];
    loadMemoryDb();
    if (!memoryDb[name]) memoryDb[name] = [];
  }

  async find(filter: Record<string, any> = {}, options: { sort?: Record<string, 1 | -1>; limit?: number } = {}): Promise<any[]> {
    if (isMongoConnected()) {
      let q = this.model.find(filter);
      if (options.sort) q = q.sort(options.sort);
      if (options.limit) q = q.limit(options.limit);
      const rows = await q.lean();
      return rows.map(serializeDoc);
    }
    loadMemoryDb();
    let list = (memoryDb[this.name] || []).filter((d) => matchFilter(d, filter));
    if (options.sort) {
      const entries = Object.entries(options.sort);
      list = [...list].sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k] ?? '';
          const bv = b[k] ?? '';
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
    }
    if (options.limit && options.limit > 0) {
      list = list.slice(0, options.limit);
    }
    return list.map((d) => ({ ...d }));
  }

  async findOne(filter: Record<string, any>): Promise<any | null> {
    if (isMongoConnected()) {
      const row = await this.model.findOne(filter).lean();
      return serializeDoc(row);
    }
    loadMemoryDb();
    const found = (memoryDb[this.name] || []).find((d) => matchFilter(d, filter));
    return found ? { ...found } : null;
  }

  async findById(id: string): Promise<any | null> {
    if (!id) return null;
    if (isMongoConnected()) {
      try {
        const row = await this.model.findById(id).lean();
        return serializeDoc(row);
      } catch {
        return null;
      }
    }
    loadMemoryDb();
    const found = (memoryDb[this.name] || []).find((d) => normalizeId(d._id) === normalizeId(id));
    return found ? { ...found } : null;
  }

  async create(data: Record<string, any>): Promise<any> {
    if (isMongoConnected()) {
      const created = await this.model.create(data);
      return serializeDoc(created);
    }
    loadMemoryDb();
    const now = new Date().toISOString();
    const doc = {
      ...data,
      _id: data._id ? normalizeId(data._id) : generateObjectId(),
      createdAt: data.createdAt || now,
      updatedAt: data.updatedAt || now,
    };
    memoryDb[this.name] = memoryDb[this.name] || [];
    memoryDb[this.name].push(doc);
    saveMemoryDb();
    return { ...doc };
  }

  async updateById(id: string, update: Record<string, any>): Promise<any | null> {
    if (isMongoConnected()) {
      const updated = await this.model.findByIdAndUpdate(id, update, { new: true }).lean();
      return serializeDoc(updated);
    }
    loadMemoryDb();
    const list = memoryDb[this.name] || [];
    const idx = list.findIndex((d) => normalizeId(d._id) === normalizeId(id));
    if (idx === -1) return null;
    const setPayload = update.$set ? update.$set : update;
    list[idx] = {
      ...list[idx],
      ...setPayload,
      updatedAt: new Date().toISOString(),
    };
    saveMemoryDb();
    return { ...list[idx] };
  }

  async upsert(filter: Record<string, any>, update: Record<string, any>): Promise<any> {
    if (isMongoConnected()) {
      const res = await this.model
        .findOneAndUpdate(filter, { $set: update }, { upsert: true, new: true, setDefaultsOnInsert: true })
        .lean();
      return serializeDoc(res);
    }
    const existing = await this.findOne(filter);
    if (existing) {
      return this.updateById(existing._id, update);
    }
    return this.create({ ...filter, ...update });
  }

  async deleteById(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await this.model.findByIdAndDelete(id);
      return Boolean(res);
    }
    loadMemoryDb();
    const list = memoryDb[this.name] || [];
    const before = list.length;
    memoryDb[this.name] = list.filter((d) => normalizeId(d._id) !== normalizeId(id));
    saveMemoryDb();
    return memoryDb[this.name].length < before;
  }

  async deleteMany(filter: Record<string, any>): Promise<number> {
    if (isMongoConnected()) {
      const res = await this.model.deleteMany(filter);
      return res.deletedCount || 0;
    }
    loadMemoryDb();
    const list = memoryDb[this.name] || [];
    const kept = list.filter((d) => !matchFilter(d, filter));
    const removed = list.length - kept.length;
    memoryDb[this.name] = kept;
    saveMemoryDb();
    return removed;
  }

  async count(filter: Record<string, any> = {}): Promise<number> {
    if (isMongoConnected()) {
      return this.model.countDocuments(filter);
    }
    loadMemoryDb();
    return (memoryDb[this.name] || []).filter((d) => matchFilter(d, filter)).length;
  }
}

export function repo(name: CollectionName): Repo {
  return new Repo(name);
}
