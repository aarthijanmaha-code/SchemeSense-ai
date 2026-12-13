import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Compass,
  FileText,
  FolderUp,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV = [
  { group: 'Overview', items: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Application Tracker', to: '/applications', icon: CheckSquare },
  ]},
  { group: 'Discovery', items: [
    { label: 'Exam Finder', to: '/exams', icon: Compass },
    { label: 'Exam Comparison', to: '/exams/compare', icon: SlidersHorizontal },
    { label: 'Scholarship Finder', to: '/scholarships', icon: Award },
    { label: 'Scholarship Compare', to: '/scholarships/compare', icon: SlidersHorizontal },
  ]},
  { group: 'Daily Study & Tests', items: [
    { label: 'Study Planner', to: '/study-planner', icon: CalendarClock },
    { label: 'Daily Learning', to: '/daily-learning', icon: BookOpen },
    { label: 'Daily Quiz', to: '/daily-quiz', icon: ClipboardCheck },
    { label: 'Previous-Year Qs', to: '/pyqs', icon: FileText },
    { label: 'Mock Tests', to: '/mock-tests', icon: GraduationCap },
    { label: 'Revision Calendar', to: '/revision-calendar', icon: CalendarClock },
    { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  ]},
  { group: 'Account', items: [
    { label: 'Profile Settings', to: '/profile', icon: User },
    { label: 'Document Vault', to: '/documents', icon: FolderUp },
  ]},
];

const ADMIN_NAV = [
  { group: 'Administration', items: [
    { label: 'Admin Overview', to: '/admin', icon: ShieldCheck },
    { label: 'Manage Exams', to: '/admin/exams', icon: Compass },
    { label: 'Manage Scholarships', to: '/admin/scholarships', icon: Award },
    { label: 'Question Bank', to: '/admin/questions', icon: FileText },
    { label: 'Content Review', to: '/admin/review', icon: ClipboardCheck },
  ]},
];

export function DashboardLayout({
  title,
  breadcrumb,
  action,
  children,
}: {
  title: string;
  breadcrumb: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups = user?.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200 w-64">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link to={user?.role === 'admin' ? '/admin' : '/dashboard'} className="font-display text-lg font-bold text-white tracking-tight whitespace-nowrap">
          SchemeSense AI
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((grp) => (
          <div key={grp.group}>
            <div className="px-3 mb-2 text-[11px] font-medium text-slate-400 tracking-wide">
              {grp.group}
            </div>
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/src/assets/images/avatar_student_profile_1797145947756.jpg"
            alt={user?.fullName || 'User'}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover bg-slate-800 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">{action}</div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
