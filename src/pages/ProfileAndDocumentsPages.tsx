import React, { useEffect, useState } from 'react';
import { Download, FileCheck2, Trash2, Upload } from 'lucide-react';
import { DashboardLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getAuthToken } from '../services/api';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan',
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export function ProfileManagementPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    fullName: profile?.fullName || user?.fullName || '',
    dob: profile?.dob || '2003-04-18',
    state: profile?.state || 'Tamil Nadu',
    district: profile?.district || '',
    domicile: profile?.domicile || 'Tamil Nadu',
    qualification: profile?.qualification || 'Graduate',
    course: profile?.course || '',
    graduationYear: profile?.graduationYear || 2025,
    academicPercentage: profile?.academicPercentage ?? '',
    category: profile?.category || 'General',
    isPwBD: Boolean(profile?.isPwBD),
    annualFamilyIncome: profile?.annualFamilyIncome ?? 0,
    institutionName: profile?.institutionName || '',
    preferredExamCategory: profile?.preferredExamCategory || 'UPSC',
    preferredLanguage: profile?.preferredLanguage || 'English',
    dailyStudyHours: profile?.dailyStudyHours || 4,
    targetExamId: profile?.targetExamId || '',
    preparationLevel: profile?.preparationLevel || 'Intermediate',
  });

  useEffect(() => {
    apiRequest<{ exams: any[] }>('/api/exams').then((r) => setExams(r.exams || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      setForm({
        fullName: profile.fullName || '',
        dob: profile.dob || '2003-04-18',
        state: profile.state || 'Tamil Nadu',
        district: profile.district || '',
        domicile: profile.domicile || 'Tamil Nadu',
        qualification: profile.qualification || 'Graduate',
        course: profile.course || '',
        graduationYear: profile.graduationYear || 2025,
        academicPercentage: profile.academicPercentage ?? '',
        category: profile.category || 'General',
        isPwBD: Boolean(profile.isPwBD),
        annualFamilyIncome: profile.annualFamilyIncome ?? 0,
        institutionName: profile.institutionName || '',
        preferredExamCategory: profile.preferredExamCategory || 'UPSC',
        preferredLanguage: profile.preferredLanguage || 'English',
        dailyStudyHours: profile.dailyStudyHours || 4,
        targetExamId: profile.targetExamId || '',
        preparationLevel: profile.preparationLevel || 'Intermediate',
      });
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await apiRequest('/api/profile', { method: 'PUT', body: JSON.stringify(form) });
      await refreshProfile();
      setMessage('Profile updated. Exam & scholarship eligibility recalculated automatically.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Student Profile" breadcrumb="Account / Profile Management">
      <div className="max-w-4xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        {message && (
          <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {message}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                required
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Domicile State</label>
              <select
                value={form.domicile}
                onChange={(e) => setForm({ ...form, domicile: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Education Qualification</label>
              <select
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['10th', '12th', 'Diploma', 'Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate'].map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course / Specialization</label>
              <input
                type="text"
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Graduation Year</label>
              <input
                type="number"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic Marks (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={form.academicPercentage}
                onChange={(e) => setForm({ ...form, academicPercentage: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Community / Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['General', 'OBC-NCL', 'SC', 'ST', 'EWS'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Annual Family Income (INR)</label>
              <input
                type="number"
                min={0}
                value={form.annualFamilyIncome}
                onChange={(e) => setForm({ ...form, annualFamilyIncome: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Institution</label>
              <input
                type="text"
                value={form.institutionName}
                onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Government Exam</label>
              <select
                value={form.targetExamId}
                onChange={(e) => setForm({ ...form, targetExamId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Daily Study Hours</label>
              <input
                type="number"
                min={1}
                max={16}
                value={form.dailyStudyHours}
                onChange={(e) => setForm({ ...form, dailyStudyHours: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Preparation Level</label>
              <select
                value={form.preparationLevel}
                onChange={(e) => setForm({ ...form, preparationLevel: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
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
            Person with Benchmark Disability (PwBD)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
          >
            {saving ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function DocumentUploadPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('Income Certificate');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadDocs = () => {
    apiRequest<{ documents: any[] }>('/api/documents').then((r) => setDocuments(r.documents || [])).catch(() => {});
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Select a PDF, JPG, or PNG file.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', title || file.name);
      fd.append('docType', docType);
      fd.append('file', file);
      await apiRequest('/api/documents', { method: 'POST', body: fd, isFormData: true });
      setTitle('');
      setFile(null);
      loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: any) => {
    const token = getAuthToken();
    const res = await fetch(`/api/documents/${doc._id}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.originalName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/documents/${id}`, { method: 'DELETE' });
    loadDocs();
  };

  return (
    <DashboardLayout title="Document Vault" breadcrumb="Account / Document Upload">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-950 mb-1">Upload Certificate</h2>
          <p className="text-xs text-slate-500 mb-5">Accepted formats: PDF, JPG, PNG (max 5 MB).</p>

          {error && <div className="mb-4 p-3 rounded-lg bg-rose-50 text-xs text-rose-700">{error}</div>}

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Document Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. FY 2026 Income Certificate"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {[
                  'Identity (Aadhaar/PAN)',
                  'Income Certificate',
                  'Community/Caste Certificate',
                  'Domicile Certificate',
                  'Academic Marksheet',
                  'Bonafide Certificate',
                  'Other',
                ].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select File</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Document'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-950 mb-4">Stored Certificates</h2>
          {documents.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No documents uploaded yet. Upload your Aadhaar, marksheets, income, or caste certificates to prepare applications quickly.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.map((doc) => (
                <div key={doc._id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileCheck2 className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{doc.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {doc.docType} · {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.verifiedStatus}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleDownload(doc)}
                      className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(doc._id)}
                      className="p-2 rounded-md border border-slate-200 text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
