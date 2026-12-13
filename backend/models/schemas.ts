import mongoose, { Schema } from 'mongoose';

// 1. users
const UserSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
    onboardingCompleted: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: 'users' }
);

// 2. student_profiles
const StudentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    dob: { type: String, required: true }, // YYYY-MM-DD
    state: { type: String, required: true, index: true },
    district: { type: String, default: '' },
    domicile: { type: String, required: true },
    qualification: {
      type: String,
      enum: ['10th', '12th', 'Diploma', 'Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate'],
      required: true,
    },
    course: { type: String, default: '' },
    graduationYear: { type: Number },
    academicPercentage: { type: Number, min: 0, max: 100 },
    category: {
      type: String,
      enum: ['General', 'OBC-NCL', 'SC', 'ST', 'EWS'],
      default: 'General',
    },
    isPwBD: { type: Boolean, default: false },
    annualFamilyIncome: { type: Number, min: 0, default: 0 },
    institutionName: { type: String, default: '' },
    preferredExamCategory: { type: String, default: 'UPSC', index: true },
    preferredLanguage: { type: String, default: 'English' },
    dailyStudyHours: { type: Number, min: 1, max: 16, default: 4 },
    targetExamId: { type: Schema.Types.ObjectId, ref: 'Exam' },
    targetExamName: { type: String, default: '' },
    preparationLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  },
  { timestamps: true, collection: 'student_profiles' }
);

// 3. exams
const ExamSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: [
        'UPSC',
        'SSC',
        'Banking',
        'Railway',
        'Defence',
        'Teaching',
        'TNPSC',
        'State PSC',
        'Police',
        'Central Govt',
        'State Govt',
      ],
      required: true,
      index: true,
    },
    state: { type: String, default: 'All India', index: true },
    conductingOrg: { type: String, required: true },
    qualification: { type: String, required: true },
    ageLimitText: { type: String, required: true },
    ageRelaxationSummary: { type: String, required: true },
    selectionProcess: [{ type: String }],
    syllabusSummary: [{ subject: String, topics: [String] }],
    examPattern: { type: String, required: true },
    negativeMarking: { type: Number, default: 0 },
    applicationStartDate: { type: String, required: true },
    applicationDeadline: { type: String, required: true, index: true },
    examDate: { type: String, required: true },
    officialNotificationUrl: { type: String, required: true },
    officialApplicationUrl: { type: String, required: true },
    lastVerifiedDate: { type: String, required: true },
    verificationStatus: { type: String, enum: ['Verified', 'Pending Review'], default: 'Verified' },
    jobCategory: { type: String, default: 'Group A / B / C' },
    salaryScale: { type: String, default: '' },
  },
  { timestamps: true, collection: 'exams' }
);

// 4. exam_notifications
const ExamNotificationSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', index: true },
    title: { type: String, required: true },
    portal: { type: String, required: true, index: true },
    category: { type: String, required: true },
    type: {
      type: String,
      enum: ['New Notification', 'Application Opening', 'Deadline Alert', 'Exam Date', 'Admit Card', 'Result'],
      required: true,
    },
    officialSourceUrl: { type: String, required: true },
    publicationDate: { type: String, required: true },
    lastCheckedDate: { type: String, required: true },
    applicationDeadline: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['Verified', 'Pending Verification'], default: 'Verified' },
    summary: { type: String, required: true },
    updateHistory: [{ date: String, note: String }],
  },
  { timestamps: true, collection: 'exam_notifications' }
);

// 5. exam_eligibility_rules
const ExamEligibilityRuleSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, unique: true, index: true },
    minQualification: {
      type: String,
      enum: ['10th', '12th', 'Diploma', 'Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate'],
      required: true,
    },
    minPercentageRequired: { type: Number, default: null }, // null = not specified by official notification
    minAge: { type: Number, required: true },
    maxAgeGeneral: { type: Number, required: true },
    ageCutoffDate: { type: String, required: true }, // YYYY-MM-DD
    ageRelaxations: {
      General: { type: Number, default: 0 },
      EWS: { type: Number, default: 0 },
      'OBC-NCL': { type: Number, default: 3 },
      SC: { type: Number, default: 5 },
      ST: { type: Number, default: 5 },
      PwBD: { type: Number, default: 10 },
    },
    domicileRequired: { type: String, default: null }, // null = All India
    allowedCourses: [{ type: String }], // empty = any stream
    officialRuleNotes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'exam_eligibility_rules' }
);

// 6. scholarships
const ScholarshipSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    provider: { type: String, required: true },
    type: {
      type: String,
      enum: ['Central Government', 'State Government', 'Merit-Based', 'Need-Based', 'Category-Specific', 'College Scheme'],
      required: true,
      index: true,
    },
    state: { type: String, default: 'All India', index: true },
    eligibilitySummary: { type: String, required: true },
    incomeLimitText: { type: String, required: true },
    academicRequirementText: { type: String, required: true },
    courseRequirements: { type: String, required: true },
    benefitAmount: { type: String, required: true },
    applicationDeadline: { type: String, required: true, index: true },
    requiredDocuments: [{ type: String }],
    renewalConditions: { type: String, required: true },
    officialWebsite: { type: String, required: true },
    lastVerifiedDate: { type: String, required: true },
    verificationStatus: { type: String, enum: ['Verified', 'Pending Review'], default: 'Verified' },
  },
  { timestamps: true, collection: 'scholarships' }
);

// 7. scholarship_eligibility_rules
const ScholarshipEligibilityRuleSchema = new Schema(
  {
    scholarshipId: { type: Schema.Types.ObjectId, ref: 'Scholarship', required: true, unique: true, index: true },
    allowedQualifications: [{ type: String }],
    minPercentage: { type: Number, default: null },
    maxAnnualIncome: { type: Number, default: null }, // INR
    allowedCategories: [{ type: String }], // empty = all categories
    allowedStates: [{ type: String }], // empty = All India
    requiresDomicile: { type: Boolean, default: false },
    allowedCourses: [{ type: String }],
    officialRuleNotes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'scholarship_eligibility_rules' }
);

// 8. documents
const DocumentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    docType: {
      type: String,
      enum: ['Identity (Aadhaar/PAN)', 'Income Certificate', 'Community/Caste Certificate', 'Domicile Certificate', 'Academic Marksheet', 'Bonafide Certificate', 'Other'],
      required: true,
    },
    originalName: { type: String, required: true },
    storedFilename: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    verifiedStatus: { type: String, enum: ['Uploaded', 'Verified'], default: 'Uploaded' },
  },
  { timestamps: true, collection: 'documents' }
);

// 9. eligibility_assessments
const EligibilityAssessmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    opportunityType: { type: String, enum: ['exam', 'scholarship'], required: true },
    opportunityId: { type: Schema.Types.ObjectId, required: true, index: true },
    status: { type: String, enum: ['Eligible', 'Needs Verification', 'Not Eligible'], required: true },
    checks: [
      {
        criterion: String,
        result: { type: String, enum: ['passed', 'warning', 'failed'] },
        detail: String,
      },
    ],
    aiExplanation: { type: String, default: '' },
    assessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'eligibility_assessments' }
);

// 10. saved_opportunities
const SavedOpportunitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    opportunityType: { type: String, enum: ['exam', 'scholarship'], required: true },
    opportunityId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    deadline: { type: String, default: '' },
    providerOrOrg: { type: String, default: '' },
  },
  { timestamps: true, collection: 'saved_opportunities' }
);

// 11. applications
const ApplicationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    opportunityType: { type: String, enum: ['exam', 'scholarship'], required: true },
    opportunityId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    organization: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Saved', 'Preparing', 'Documents Ready', 'Submitted', 'Admit Card Issued', 'Result Awaited'],
      default: 'Preparing',
    },
    deadline: { type: String, default: '' },
    renewalDate: { type: String, default: '' },
    applicationReferenceNo: { type: String, default: '' },
    checklist: [{ item: String, completed: Boolean }],
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'applications' }
);

// 12. study_plans
const StudyPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true },
    examName: { type: String, required: true },
    dailyHours: { type: Number, required: true },
    preparationLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    aiStrategySummary: { type: String, default: '' },
    weeklySchedule: [
      {
        day: String,
        focusSubject: String,
        topics: [String],
        allocatedMinutes: Number,
        revisionMinutes: Number,
      },
    ],
    dailySlots: [
      {
        slotLabel: String,
        subject: String,
        topicTitle: String,
        topicId: String,
        durationMinutes: Number,
        completed: { type: Boolean, default: false },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'study_plans' }
);

// 13. study_sessions
const StudySessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    examId: { type: Schema.Types.ObjectId, ref: 'Exam' },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
    subjectName: { type: String, required: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic' },
    topicTitle: { type: String, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    dateStr: { type: String, required: true, index: true }, // YYYY-MM-DD
    completed: { type: Boolean, default: true },
    quizUnlocked: { type: Boolean, default: true },
    quizCompleted: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'study_sessions' }
);

// 14. subjects
const SubjectSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    weightagePercent: { type: Number, default: 20 },
    description: { type: String, default: '' },
  },
  { timestamps: true, collection: 'subjects' }
);

// 15. syllabus_topics
const SyllabusTopicSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    subjectName: { type: String, required: true },
    title: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    estimatedMinutes: { type: Number, default: 45 },
    orderIndex: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'syllabus_topics' }
);

// 16. study_materials
const StudyMaterialSchema = new Schema(
  {
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic', required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    keyPoints: [{ type: String }],
    formulasOrFacts: [{ type: String }],
    sourceType: { type: String, enum: ['Verified Notes', 'AI Summary'], default: 'Verified Notes' },
  },
  { timestamps: true, collection: 'study_materials' }
);

// 17. question_bank
const QuestionBankSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', index: true },
    examName: { type: String, default: 'General' },
    subject: { type: String, required: true, index: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic', index: true },
    topic: { type: String, required: true, index: true },
    question: { type: String, required: true },
    options: {
      type: [String],
      validate: [(val: string[]) => val.length === 4, 'Exactly 4 options required'],
      required: true,
    },
    correctIndex: { type: Number, min: 0, max: 3, required: true },
    explanation: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    sourceType: {
      type: String,
      enum: ['pyq', 'admin_verified', 'ai_generated'],
      required: true,
      index: true,
    },
    year: { type: Number, default: null }, // Set for PYQs
    verificationStatus: {
      type: String,
      enum: ['Verified', 'Pending Review', 'Rejected'],
      default: 'Verified',
      index: true,
    },
  },
  { timestamps: true, collection: 'question_bank' }
);

// 18. quiz_attempts
const QuizAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quizType: { type: String, enum: ['daily', 'topic', 'subject', 'revision', 'pyq', 'mock'], required: true },
    title: { type: String, required: true },
    examName: { type: String, default: '' },
    subject: { type: String, default: '' },
    topic: { type: String, default: '' },
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic' },
    mockTestId: { type: Schema.Types.ObjectId, ref: 'MockTest' },
    questionIds: [{ type: Schema.Types.ObjectId, ref: 'QuestionBank' }],
    answers: [{ questionId: String, selectedIndex: Number, markedForReview: Boolean }],
    timeLimitSeconds: { type: Number, default: 600 },
    timeSpentSeconds: { type: Number, default: 0 },
    negativeMarking: { type: Number, default: 0 },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  },
  { timestamps: true, collection: 'quiz_attempts' }
);

// 19. quiz_results
const QuizResultSchema = new Schema(
  {
    attemptId: { type: Schema.Types.ObjectId, ref: 'QuizAttempt', required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quizType: { type: String, required: true },
    title: { type: String, required: true },
    subject: { type: String, default: '' },
    topic: { type: String, default: '' },
    totalQuestions: { type: Number, required: true },
    correctCount: { type: Number, required: true },
    wrongCount: { type: Number, required: true },
    unansweredCount: { type: Number, default: 0 },
    rawScore: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    percentage: { type: Number, required: true },
    performanceBand: {
      type: String,
      enum: ['Needs Revision', 'Practice More', 'Good Progress'],
      required: true,
    },
    questionBreakdown: [
      {
        questionId: String,
        question: String,
        options: [String],
        selectedIndex: Number,
        correctIndex: Number,
        isCorrect: Boolean,
        explanation: String,
        sourceType: String,
        subject: String,
        topic: String,
      },
    ],
    aiImprovementNote: { type: String, default: '' },
  },
  { timestamps: true, collection: 'quiz_results' }
);

// 20. topic_mastery
const TopicMasterySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic', index: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    attemptsCount: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    masteryPercent: { type: Number, default: 0 },
    classification: {
      type: String,
      enum: ['Needs Revision', 'Practice More', 'Good Progress'],
      default: 'Practice More',
    },
    lastPracticedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'topic_mastery' }
);

// 21. revision_schedule
const RevisionScheduleSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'SyllabusTopic', index: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    intervalDay: { type: Number, enum: [1, 2, 4, 7, 15, 30], required: true },
    dueDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    status: { type: String, enum: ['Pending', 'Completed', 'Overdue'], default: 'Pending' },
    priority: { type: String, enum: ['High', 'Normal'], default: 'Normal' },
    completedAt: { type: Date },
  },
  { timestamps: true, collection: 'revision_schedule' }
);

// 22. mock_tests
const MockTestSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    examName: { type: String, required: true },
    title: { type: String, required: true },
    testType: { type: String, enum: ['Full-Length', 'Sectional'], required: true },
    subject: { type: String, default: 'All Sections' },
    durationMinutes: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    negativeMarking: { type: Number, default: 0.25 },
    questionIds: [{ type: Schema.Types.ObjectId, ref: 'QuestionBank' }],
    instructions: { type: String, default: '' },
  },
  { timestamps: true, collection: 'mock_tests' }
);

// 23. notifications
const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true }, // null = global official broadcast
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ['Exam Alert', 'Scholarship Alert', 'Deadline', 'Revision Reminder', 'Study Plan', 'System'],
      default: 'Exam Alert',
    },
    portalName: { type: String, default: 'SchemeSense Official Tracker' },
    officialSourceUrl: { type: String, default: '' },
    publicationDate: { type: String, default: '' },
    lastCheckedDate: { type: String, default: '' },
    deadlineDate: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['Verified', 'Pending Verification'], default: 'Verified' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'notifications' }
);

// 24. admin_audit_logs
const AdminAuditLogSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true },
    targetCollection: { type: String, required: true },
    targetId: { type: String, default: '' },
    details: { type: String, default: '' },
  },
  { timestamps: true, collection: 'admin_audit_logs' }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const StudentProfileModel = mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema);
export const ExamModel = mongoose.models.Exam || mongoose.model('Exam', ExamSchema);
export const ExamNotificationModel = mongoose.models.ExamNotification || mongoose.model('ExamNotification', ExamNotificationSchema);
export const ExamEligibilityRuleModel = mongoose.models.ExamEligibilityRule || mongoose.model('ExamEligibilityRule', ExamEligibilityRuleSchema);
export const ScholarshipModel = mongoose.models.Scholarship || mongoose.model('Scholarship', ScholarshipSchema);
export const ScholarshipEligibilityRuleModel = mongoose.models.ScholarshipEligibilityRule || mongoose.model('ScholarshipEligibilityRule', ScholarshipEligibilityRuleSchema);
export const DocumentModel = mongoose.models.Document || mongoose.model('Document', DocumentSchema);
export const EligibilityAssessmentModel = mongoose.models.EligibilityAssessment || mongoose.model('EligibilityAssessment', EligibilityAssessmentSchema);
export const SavedOpportunityModel = mongoose.models.SavedOpportunity || mongoose.model('SavedOpportunity', SavedOpportunitySchema);
export const ApplicationModel = mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
export const StudyPlanModel = mongoose.models.StudyPlan || mongoose.model('StudyPlan', StudyPlanSchema);
export const StudySessionModel = mongoose.models.StudySession || mongoose.model('StudySession', StudySessionSchema);
export const SubjectModel = mongoose.models.Subject || mongoose.model('Subject', SubjectSchema);
export const SyllabusTopicModel = mongoose.models.SyllabusTopic || mongoose.model('SyllabusTopic', SyllabusTopicSchema);
export const StudyMaterialModel = mongoose.models.StudyMaterial || mongoose.model('StudyMaterial', StudyMaterialSchema);
export const QuestionBankModel = mongoose.models.QuestionBank || mongoose.model('QuestionBank', QuestionBankSchema);
export const QuizAttemptModel = mongoose.models.QuizAttempt || mongoose.model('QuizAttempt', QuizAttemptSchema);
export const QuizResultModel = mongoose.models.QuizResult || mongoose.model('QuizResult', QuizResultSchema);
export const TopicMasteryModel = mongoose.models.TopicMastery || mongoose.model('TopicMastery', TopicMasterySchema);
export const RevisionScheduleModel = mongoose.models.RevisionSchedule || mongoose.model('RevisionSchedule', RevisionScheduleSchema);
export const MockTestModel = mongoose.models.MockTest || mongoose.model('MockTest', MockTestSchema);
export const NotificationModel = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const AdminAuditLogModel = mongoose.models.AdminAuditLog || mongoose.model('AdminAuditLog', AdminAuditLogSchema);
