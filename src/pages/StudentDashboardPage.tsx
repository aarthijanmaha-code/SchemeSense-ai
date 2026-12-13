import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, Calendar, CheckCircle2, Compass } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { EligibilityLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function StudentDashboardPage() {
  const { user, profile } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [studyPlan, setStudyPlan] = useState<any | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ exams: any[] }>('/api/exams'),
      apiRequest<{ scholarships: any[] }>('/api/scholarships'),
      apiRequest<any>('/api/analytics'),
      apiRequest<any>('/api/study-plan'),
      apiRequest<{ notifications: any[] }>('/api/notifications'),
    ])
      .then(([ex, sc, an, sp, nt]) => {
        setExams(ex.exams || []);
        setScholarships(sc.scholarships || []);
        setAnalytics(an);
        setStudyPlan(sp);
        setNotifications((nt.notifications || []).slice(0, 4));
      })
      .finally(() => setLoading(false));
  }, []);

  const eligibleExams = exams.filter((e) => e.eligibility?.status === 'Eligible');
  const eligibleScholarships = scholarships.filter((s) => s.eligibility?.status === 'Eligible');

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.fullName?.split(' ')[0] || 'Student'}`}
      breadcrumb="Student Workspace / Overview"
      action={
        <Link
          to="/daily-learning"
          className="px-4 py-2 bg-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap"
        >
          Start Today's Study
        </Link>
      }
    >
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Eligible Exams</p>
              <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
                {eligibleExams.length} <span className="text-sm font-normal text-slate-500">/ {exams.length}</span>
              </p>
              <Link to="/exams" className="text-xs font-medium text-indigo-600 hover:underline mt-2 inline-block">
                Explore Exam Finder
              </Link>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Matched Scholarships</p>
              <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
                {eligibleScholarships.length} <span className="text-sm font-normal text-slate-500">/ {scholarships.length}</span>
              </p>
              <Link to="/scholarships" className="text-xs font-medium text-indigo-600 hover:underline mt-2 inline-block">
                View Scholarships
              </Link>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Daily Study Streak</p>
              <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
                {analytics?.summary?.streakDays || 0} days
              </p>
              <p className="text-xs text-slate-500 mt-2 tabular-nums">
                {analytics?.summary?.totalStudyHours || 0} hrs logged total
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
              <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
                {analytics?.summary?.avgQuizScore || 0}%
              </p>
              <Link to="/analytics" className="text-xs font-medium text-indigo-600 hover:underline mt-2 inline-block">
                Performance Analytics
              </Link>
            </div>
          </div>

          {/* Primary Action & Today's Schedule */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-950">Today's Study Schedule</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Target: {profile?.targetExamName || studyPlan?.plan?.examName || 'Select your target exam'}
                  </p>
                </div>
                <Link
                  to="/study-planner"
                  className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap"
                >
                  Customize Plan
                </Link>
              </div>

              {studyPlan?.plan?.dailySlots?.length ? (
                <div className="divide-y divide-slate-100">
                  {studyPlan.plan.dailySlots.map((slot: any, idx: number) => (
                    <div key={idx} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">
                          {slot.slotLabel} · {slot.subject} · {slot.durationMinutes} mins
                        </p>
                        <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{slot.topicTitle}</p>
                      </div>
                      {slot.completed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Studied
                        </span>
                      ) : (
                        <Link
                          to="/daily-learning"
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 rounded-md hover:bg-indigo-100 whitespace-nowrap shrink-0"
                        >
                          Study Now
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600 mb-3">No active study plan yet.</p>
                  <Link
                    to="/study-planner"
                    className="inline-flex px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
                  >
                    Generate AI Study Plan
                  </Link>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  Syllabus Progress: <strong className="tabular-nums">{studyPlan?.progressPercent || 0}%</strong>
                </span>
                <Link
                  to="/daily-quiz"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Attempt Daily Quiz <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Official Notifications */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-indigo-600" />
                  Official Alerts
                </h2>
                <Link to="/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View All
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div key={n._id} className="py-3">
                    <p className="text-xs text-slate-500">
                      {n.portalName} · {n.publicationDate}
                    </p>
                    <p className="text-sm font-medium text-slate-900 mt-0.5 line-clamp-2">{n.title}</p>
                    {n.deadlineDate && (
                      <p className="text-xs text-amber-700 mt-1 tabular-nums">Deadline: {n.deadlineDate}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Matched Exams & Scholarships */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-indigo-600" />
                  Recommended Exams
                </h2>
                <Link to="/exams" className="text-xs font-semibold text-indigo-600 hover:underline">
                  All Exams
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {exams.slice(0, 4).map((exam) => (
                  <Link
                    key={exam._id}
                    to={`/exams/${exam._id}`}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {exam.category} · Deadline {exam.applicationDeadline}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{exam.name}</p>
                    </div>
                    <EligibilityLabel status={exam.eligibility?.status} />
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  Scholarship Matches
                </h2>
                <Link to="/scholarships" className="text-xs font-semibold text-indigo-600 hover:underline">
                  All Scholarships
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {scholarships.slice(0, 4).map((sch) => (
                  <Link
                    key={sch._id}
                    to={`/scholarships/${sch._id}`}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {sch.type} · Deadline {sch.applicationDeadline}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{sch.name}</p>
                    </div>
                    <EligibilityLabel status={sch.eligibility?.status} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
