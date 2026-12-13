import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan',
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    dob: profile?.dob || '2003-06-15',
    state: profile?.state || 'Tamil Nadu',
    district: profile?.district || '',
    domicile: profile?.domicile || 'Tamil Nadu',
    qualification: profile?.qualification || 'Graduate',
    course: profile?.course || '',
    graduationYear: profile?.graduationYear || 2025,
    academicPercentage: profile?.academicPercentage ?? '',
    category: profile?.category || 'General',
    isPwBD: Boolean(profile?.isPwBD),
    annualFamilyIncome: profile?.annualFamilyIncome ?? 350000,
    institutionName: profile?.institutionName || '',
    preferredExamCategory: profile?.preferredExamCategory || 'UPSC',
    preferredLanguage: profile?.preferredLanguage || 'English',
    dailyStudyHours: profile?.dailyStudyHours || 4,
    targetExamId: profile?.targetExamId || '',
    preparationLevel: profile?.preparationLevel || 'Beginner',
  });

  useEffect(() => {
    apiRequest<{ exams: any[] }>('/api/exams')
      .then((res) => {
        setExams(res.exams || []);
        if (!form.targetExamId && res.exams?.length > 0) {
          setForm((prev) => ({ ...prev, targetExamId: res.exams[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-8">
        <h1 className="font-display text-2xl font-bold text-slate-950">Complete Your Student Profile</h1>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          We use these details strictly for deterministic exam age/qualification checks, scholarship income matching, and your personalized study plan.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                required
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value, domicile: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="e.g. Chennai"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Domicile State</label>
              <select
                value={form.domicile}
                onChange={(e) => setForm({ ...form, domicile: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Highest Qualification</label>
              <select
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['10th', '12th', 'Diploma', 'Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate'].map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Course / Stream</label>
              <input
                type="text"
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                placeholder="e.g. B.E. CSE / B.Sc. / B.A."
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Academic Marks % (Optional)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={form.academicPercentage}
                onChange={(e) => setForm({ ...form, academicPercentage: e.target.value })}
                placeholder="Used only if scheme specifies"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['General', 'OBC-NCL', 'SC', 'ST', 'EWS'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Annual Family Income (INR)</label>
              <input
                type="number"
                min={0}
                value={form.annualFamilyIncome}
                onChange={(e) => setForm({ ...form, annualFamilyIncome: Number(e.target.value) })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Institution Name</label>
              <input
                type="text"
                value={form.institutionName}
                onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                placeholder="College or University"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target Government Exam</label>
              <select
                value={form.targetExamId}
                onChange={(e) => setForm({ ...form, targetExamId: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Daily Study Hours</label>
              <input
                type="number"
                min={1}
                max={16}
                value={form.dailyStudyHours}
                onChange={(e) => setForm({ ...form, dailyStudyHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Study Language</label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['English', 'Hindi', 'Tamil', 'Marathi', 'Telugu', 'Bengali'].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isPwBD}
              onChange={(e) => setForm({ ...form, isPwBD: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600"
            />
            Person with Benchmark Disability (PwBD — applies official age relaxation)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving Profile...' : 'Save & Go to Student Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
