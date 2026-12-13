import { Router } from 'express';
import jwt from 'jsonwebtoken';
import {
  claimFirstAdmin,
  demoStudentLogin,
  getAdminBootstrapStatus,
  getMe,
  loginAdmin,
  loginStudent,
  registerStudent,
} from '../controllers/authController';
import {
  adminCreateOrUpdateExam,
  adminCreateOrUpdateScholarship,
  adminCreateQuestion,
  adminDeleteExam,
  adminDeleteScholarship,
  adminListQuestions,
  adminPublishNotification,
  adminReviewQuestion,
  getAdminOverview,
} from '../controllers/adminController';
import {
  aiAssistStudyMaterial,
  completeRevision,
  explainQuestionAnswer,
  generateStudyPlan,
  getActiveStudyPlan,
  getAnalytics,
  getDailyLearningWorkspace,
  getQuizHistory,
  getQuizResult,
  listMockTests,
  listNotifications,
  listPYQs,
  listRevisions,
  markNotificationRead,
  recordStudySession,
  startDailyQuiz,
  startMockTest,
  submitQuizAttempt,
  toggleStudyPlanSlot,
} from '../controllers/learningController';
import {
  compareExams,
  compareScholarships,
  createOrUpdateApplication,
  deleteApplication,
  getExamDetails,
  getScholarshipDetails,
  listApplications,
  listExams,
  listSavedOpportunities,
  listScholarships,
  toggleSaveOpportunity,
} from '../controllers/opportunityController';
import {
  deleteDocument,
  downloadDocument,
  getProfile,
  listDocuments,
  uploadDocument,
  upsertProfile,
} from '../controllers/profileController';
import { getJwtSecret, requireAdmin, requireAuth, type AuthenticatedRequest, type AuthUser } from '../middleware/auth';
import { aiLimiter, authLimiter } from '../middleware/rateLimit';
import { secureUpload } from '../middleware/upload';

const router = Router();

function optionalAuth(req: AuthenticatedRequest, _res: any, next: any) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7).trim(), getJwtSecret()) as AuthUser;
    } catch {
      // Proceed unauthenticated
    }
  }
  next();
}

// Health
router.get('/health', (_req, res) => res.json({ ok: true, service: 'SchemeSense AI API' }));

// Authentication
router.post('/auth/register', authLimiter, registerStudent);
router.post('/auth/login', authLimiter, loginStudent);
router.post('/auth/demo-student', authLimiter, demoStudentLogin);
router.get('/auth/admin-status', getAdminBootstrapStatus);
router.post('/auth/admin-claim', authLimiter, claimFirstAdmin);
router.post('/auth/admin-login', authLimiter, loginAdmin);
router.get('/auth/me', requireAuth, getMe);

// Student Profile & Documents
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, upsertProfile);
router.get('/documents', requireAuth, listDocuments);
router.post('/documents', requireAuth, secureUpload.single('file'), uploadDocument);
router.get('/documents/:id/download', requireAuth, downloadDocument);
router.delete('/documents/:id', requireAuth, deleteDocument);

// Government Exams & Scholarships (optional auth attaches personalized eligibility)
router.get('/exams', optionalAuth, listExams);
router.get('/exams/:id', optionalAuth, getExamDetails);
router.post('/exams/compare', optionalAuth, compareExams);

router.get('/scholarships', optionalAuth, listScholarships);
router.get('/scholarships/:id', optionalAuth, getScholarshipDetails);
router.post('/scholarships/compare', optionalAuth, compareScholarships);

// Saved Opportunities & Application Tracker
router.get('/opportunities/saved', requireAuth, listSavedOpportunities);
router.post('/opportunities/save', requireAuth, toggleSaveOpportunity);
router.get('/applications', requireAuth, listApplications);
router.post('/applications', requireAuth, createOrUpdateApplication);
router.delete('/applications/:id', requireAuth, deleteApplication);

// Personalized Study Planner
router.get('/study-plan', requireAuth, getActiveStudyPlan);
router.post('/study-plan/generate', requireAuth, aiLimiter, generateStudyPlan);
router.patch('/study-plan/slot', requireAuth, toggleStudyPlanSlot);

// Daily Learning & Study Sessions
router.get('/daily-learning', requireAuth, getDailyLearningWorkspace);
router.post('/daily-learning/session', requireAuth, recordStudySession);
router.post('/daily-learning/ai-assist', requireAuth, aiLimiter, aiAssistStudyMaterial);

// Daily Quizzes & Results
router.post('/quizzes/start', requireAuth, aiLimiter, startDailyQuiz);
router.post('/quizzes/submit', requireAuth, submitQuizAttempt);
router.get('/quizzes/history', requireAuth, getQuizHistory);
router.get('/quizzes/results/:attemptId', requireAuth, getQuizResult);
router.post('/quizzes/explain-answer', requireAuth, aiLimiter, explainQuestionAnswer);

// PYQs & Mock Tests
router.get('/pyqs', requireAuth, listPYQs);
router.get('/mock-tests', requireAuth, listMockTests);
router.post('/mock-tests/:id/start', requireAuth, startMockTest);

// Spaced Revision Calendar
router.get('/revisions', requireAuth, listRevisions);
router.patch('/revisions/:id/complete', requireAuth, completeRevision);

// Performance Analytics
router.get('/analytics', requireAuth, getAnalytics);

// Official & User Notifications
router.get('/notifications', optionalAuth, listNotifications);
router.patch('/notifications/:id/read', requireAuth, markNotificationRead);

// Admin Portal (Strict Role Protection)
router.get('/admin/overview', requireAuth, requireAdmin, getAdminOverview);
router.post('/admin/exams', requireAuth, requireAdmin, adminCreateOrUpdateExam);
router.delete('/admin/exams/:id', requireAuth, requireAdmin, adminDeleteExam);
router.post('/admin/scholarships', requireAuth, requireAdmin, adminCreateOrUpdateScholarship);
router.delete('/admin/scholarships/:id', requireAuth, requireAdmin, adminDeleteScholarship);
router.get('/admin/questions', requireAuth, requireAdmin, adminListQuestions);
router.post('/admin/questions', requireAuth, requireAdmin, adminCreateQuestion);
router.patch('/admin/questions/:id/review', requireAuth, requireAdmin, adminReviewQuestion);
router.post('/admin/notifications', requireAuth, requireAdmin, adminPublishNotification);

export default router;
