import { ArrowRight, BookOpen, CheckCircle2, Compass, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
            SchemeSense AI
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link to="/exams" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Exams
            </Link>
            <Link to="/scholarships" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Scholarships
            </Link>
            <Link to="/login" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Daily Study
            </Link>
            <Link to="/notifications" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Notifications
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/register'}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Workspace' : 'Get Started'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-14 lg:py-20 w-full">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-indigo-700 mb-3">
              Central & State Government Exams · Verified Scholarships · Daily Adaptive Study
            </p>
            <h1
              className="font-display font-bold text-slate-950 tracking-tight leading-[1.1] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
            >
              Find the exams and scholarships you qualify for, then master them daily.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
              SchemeSense AI pairs deterministic Indian government eligibility rules with structured study schedules, daily topic-linked quizzes, spaced revision, and official notification tracking.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-950 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap"
              >
                Create Student Profile
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Sign In / Demo Student
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_schemesense_study_1797145945861.jpg"
                alt="Indian university reading hall and student preparation workspace"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Key Proof Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-14 pt-10 border-t border-slate-200">
          <div>
            <p className="font-display text-2xl font-bold text-slate-950 tabular-nums">11+ Categories</p>
            <p className="text-sm text-slate-600 mt-1">UPSC, SSC, IBPS, RRB, Defence, Teaching & State PSCs</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-950 tabular-nums">100% Rule-Checked</p>
            <p className="text-sm text-slate-600 mt-1">Deterministic age relaxation & income ceilings with AI clarity</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-950 tabular-nums">Daily Study Loop</p>
            <p className="text-sm text-slate-600 mt-1">Topic notes unlocked straight into adaptive practice quizzes</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-slate-950 tabular-nums">1–30 Day Spaced</p>
            <p className="text-sm text-slate-600 mt-1">Automated revision intervals calibrated to quiz mastery</p>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Grid */}
      <section className="bg-slate-50 border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Built for the full student preparation lifecycle
            </h2>
            <p className="text-slate-600 mt-2">
              Every module shares a single verified profile so eligibility, study schedules, and revision stay synchronized.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-7 grid sm:grid-cols-2 gap-6 items-center">
              <div>
                <p className="text-xs font-semibold text-indigo-700 mb-2">01. Eligibility & Discovery</p>
                <h3 className="font-display text-xl font-bold text-slate-950 mb-3">
                  Verified Exam & Scholarship Matching
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Evaluate age cut-off dates, category relaxations, family annual income limits, domicile rules, and academic percentages deterministically—then read plain-language breakdowns powered by Gemini.
                </p>
                <div className="flex flex-wrap gap-4 text-sm font-medium text-indigo-700">
                  <Link to="/exams" className="hover:underline">Browse Exams</Link>
                  <Link to="/scholarships" className="hover:underline">Explore Scholarships</Link>
                </div>
              </div>
              <div className="rounded-lg overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                <img
                  src="/src/assets/images/feature_exam_prep_1797145947773.jpg"
                  alt="Structured study syllabus and handwritten notes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-700 mb-2">02. Daily Study-to-Quiz</p>
                <h3 className="font-display text-xl font-bold text-slate-950 mb-3">
                  Learn Today. Quiz Immediately.
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Select a subject and syllabus topic from today’s plan, review concise notes, log your study minutes, and unlock a tailored quiz strictly covering what you studied today.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-slate-100 space-y-2.5 text-sm text-slate-700">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  <span>Gemini topic summaries & notes</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Weak-topic detection below 40%</span>
                </div>
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-indigo-600" />
                  <span>Separated PYQs & AI practice</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-700" />
                  <span>Verified official notice tracker</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p className="font-medium text-slate-800">SchemeSense AI — Government Exam, Scholarship & Learning Platform</p>
          <div className="flex items-center gap-6">
            <Link to="/exams" className="hover:text-slate-900">Exams</Link>
            <Link to="/scholarships" className="hover:text-slate-900">Scholarships</Link>
            <Link to="/notifications" className="hover:text-slate-900">Official Alerts</Link>
            <Link to="/login" className="hover:text-slate-900">Portal Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
