import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  AdminContentReviewPage,
  AdminDashboardPage,
  AdminExamManagementPage,
  AdminQuestionManagementPage,
  AdminScholarshipManagementPage,
} from './pages/AdminPages';
import {
  ApplicationTrackerPage,
  NotificationsPage,
  PerformanceAnalyticsPage,
} from './pages/AnalyticsNotificationsApplicationsPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DailyLearningPage } from './pages/DailyLearningPage';
import { ExamComparisonPage, ExamDetailsPage, ExamFinderPage } from './pages/ExamPages';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { MockTestsPage, PreviousYearQuestionsPage, RevisionCalendarPage } from './pages/PracticeAndRevisionPages';
import { DocumentUploadPage, ProfileManagementPage } from './pages/ProfileAndDocumentsPages';
import { DailyQuizPage, QuizResultsPage } from './pages/QuizPages';
import { ScholarshipComparisonPage, ScholarshipDetailsPage, ScholarshipFinderPage } from './pages/ScholarshipPages';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudyPlannerPage } from './pages/StudyPlannerPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/exams" element={<ExamFinderPage />} />
          <Route path="/exams/compare" element={<ExamComparisonPage />} />
          <Route path="/exams/:id" element={<ExamDetailsPage />} />
          <Route path="/scholarships" element={<ScholarshipFinderPage />} />
          <Route path="/scholarships/compare" element={<ScholarshipComparisonPage />} />
          <Route path="/scholarships/:id" element={<ScholarshipDetailsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Student Protected Pages */}
          <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><StudentDashboardPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfileManagementPage /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><DocumentUploadPage /></ProtectedRoute>} />
          <Route path="/study-planner" element={<ProtectedRoute><StudyPlannerPage /></ProtectedRoute>} />
          <Route path="/daily-learning" element={<ProtectedRoute><DailyLearningPage /></ProtectedRoute>} />
          <Route path="/daily-quiz" element={<ProtectedRoute><DailyQuizPage /></ProtectedRoute>} />
          <Route path="/quiz-results/:attemptId" element={<ProtectedRoute><QuizResultsPage /></ProtectedRoute>} />
          <Route path="/pyqs" element={<ProtectedRoute><PreviousYearQuestionsPage /></ProtectedRoute>} />
          <Route path="/mock-tests" element={<ProtectedRoute><MockTestsPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><PerformanceAnalyticsPage /></ProtectedRoute>} />
          <Route path="/revision-calendar" element={<ProtectedRoute><RevisionCalendarPage /></ProtectedRoute>} />
          <Route path="/applications" element={<ProtectedRoute><ApplicationTrackerPage /></ProtectedRoute>} />

          {/* Admin Protected Pages */}
          <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
          <Route path="/admin/exams" element={<AdminRoute><AdminExamManagementPage /></AdminRoute>} />
          <Route path="/admin/scholarships" element={<AdminRoute><AdminScholarshipManagementPage /></AdminRoute>} />
          <Route path="/admin/questions" element={<AdminRoute><AdminQuestionManagementPage /></AdminRoute>} />
          <Route path="/admin/review" element={<AdminRoute><AdminContentReviewPage /></AdminRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
