import React, { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileText,
  HandHeart,
  LayoutDashboard,
  RefreshCw,
  Settings,
  ShieldCheck,
  TrendingUp,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, type SidebarItem } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import type {
  AppNotification,
  AssistanceApplication,
  BeneficiaryProfile,
  Course,
  Enrollment,
  NeedsAssessment,
  Opportunity,
  PersonalizedPlan,
  SavedOpportunity,
  SupportResource,
} from '../../types/uraan';
import {
  BeneficiaryLearningProgressView,
  BeneficiaryLearnView,
  BeneficiaryOpportunitiesView,
  BeneficiarySupportView,
} from './BeneficiaryCoursesAndOpps';

interface WorkspaceData {
  profile: BeneficiaryProfile | null;
  assessment: NeedsAssessment | null;
  plan: PersonalizedPlan | null;
  applications: AssistanceApplication[];
  enrollments: Enrollment[];
  savedOpportunities: SavedOpportunity[];
  notifications: AppNotification[];
  courses: Course[];
  opportunities: Opportunity[];
  supportResources: SupportResource[];
}

export function BeneficiaryDashboard({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const { user, apiFetch, setUser } = useAuth();
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      setError(null);
      const res = await apiFetch<WorkspaceData>('/api/beneficiary/workspace');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const sidebarItems: SidebarItem[] = [
    { label: 'Overview', to: '/dashboard/beneficiary', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My Profile', to: '/dashboard/beneficiary/profile', icon: <User className="w-4 h-4" /> },
    { label: 'Needs Assessment', to: '/dashboard/beneficiary/assessment', icon: <ClipboardList className="w-4 h-4" /> },
    { label: 'Personalized Plan', to: '/dashboard/beneficiary/plan', icon: <Compass className="w-4 h-4" /> },
    { label: 'Financial Assistance', to: '/dashboard/beneficiary/assistance', icon: <HandHeart className="w-4 h-4" /> },
    { label: 'My Applications', to: '/dashboard/beneficiary/applications', icon: <FileText className="w-4 h-4" /> },
    { label: 'Learn to Earn', to: '/dashboard/beneficiary/learn', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Learning Progress', to: '/dashboard/beneficiary/learning-progress', icon: <Award className="w-4 h-4" /> },
    { label: 'Find Opportunities', to: '/dashboard/beneficiary/opportunities', icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Saved Opportunities', to: '/dashboard/beneficiary/saved', icon: <Bookmark className="w-4 h-4" /> },
    { label: 'Support Resources', to: '/dashboard/beneficiary/support', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Progress Tracker', to: '/dashboard/beneficiary/progress', icon: <TrendingUp className="w-4 h-4" /> },
    { label: 'Privacy Settings', to: '/dashboard/beneficiary/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <DashboardShell roleTitle="Beneficiary Space" items={sidebarItems} onOpenAssistant={onOpenAssistant}>
      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-[#E5DCE7] text-sm text-[#34313A]/75">
          Loading your private workspace...
        </div>
      ) : error || !data ? (
        <div className="p-6 bg-red-50 rounded-xl border border-red-200 text-sm text-red-800">
          {error || 'Unable to load workspace.'}
        </div>
      ) : (
        <Routes>
          <Route
            index
            element={
              <BeneficiaryOverview
                data={data}
                displayName={user?.displayName || 'Learner'}
                onMarkNotificationRead={async (id) => {
                  await apiFetch(`/api/beneficiary/notifications/${id}/read`, { method: 'PATCH' });
                  loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="profile"
            element={
              <BeneficiaryProfileView
                profile={data.profile}
                displayName={user?.displayName || ''}
                onSave={async (payload) => {
                  await apiFetch('/api/beneficiary/profile', {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="assessment"
            element={
              <NeedsAssessmentWizard
                initial={data.assessment}
                onSaveAndGenerate={async (payload, generatePlan) => {
                  await apiFetch('/api/beneficiary/assessment', {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                  });
                  if (generatePlan) {
                    await apiFetch('/api/beneficiary/plan/generate', { method: 'POST' });
                  }
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="plan"
            element={
              <PersonalizedPlanView
                plan={data.plan}
                hasAssessment={Boolean(data.assessment)}
                onGenerate={async () => {
                  await apiFetch('/api/beneficiary/plan/generate', { method: 'POST' });
                  await loadWorkspace();
                }}
                onSaveNotes={async (personalNotes) => {
                  await apiFetch('/api/beneficiary/plan/notes', {
                    method: 'PATCH',
                    body: JSON.stringify({ personalNotes }),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="assistance"
            element={
              <AssistanceApplicationFormView
                defaultLocation={data.profile?.generalLocation || user?.generalLocation || ''}
                defaultName={user?.displayName || ''}
                onCreate={async (payload) => {
                  await apiFetch('/api/beneficiary/applications', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="applications"
            element={
              <MyApplicationsView
                applications={data.applications}
                onAction={async (id, payload) => {
                  await apiFetch(`/api/beneficiary/applications/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="learn"
            element={
              <BeneficiaryLearnView
                courses={data.courses}
                enrollments={data.enrollments}
                userName={user?.displayName || 'Uraan Learner'}
                onEnroll={async (courseId) => {
                  await apiFetch('/api/beneficiary/enrollments', {
                    method: 'POST',
                    body: JSON.stringify({ courseId }),
                  });
                  await loadWorkspace();
                }}
                onCompleteLesson={async (courseId, lessonId) => {
                  await apiFetch(`/api/beneficiary/enrollments/${courseId}/complete-lesson`, {
                    method: 'POST',
                    body: JSON.stringify({ lessonId }),
                  });
                  await loadWorkspace();
                }}
                onSubmitQuiz={async (courseId, answers) => {
                  const res = await apiFetch<{ score: number; passed: boolean }>(
                    `/api/beneficiary/enrollments/${courseId}/submit-quiz`,
                    { method: 'POST', body: JSON.stringify({ answers }) }
                  );
                  await loadWorkspace();
                  return res;
                }}
              />
            }
          />
          <Route
            path="learning-progress"
            element={
              <BeneficiaryLearningProgressView
                courses={data.courses}
                enrollments={data.enrollments}
                userName={user?.displayName || 'Uraan Learner'}
              />
            }
          />
          <Route
            path="opportunities"
            element={
              <BeneficiaryOpportunitiesView
                opportunities={data.opportunities}
                savedOpportunities={data.savedOpportunities}
                onToggleSave={async (oppId, currentlySaved) => {
                  await apiFetch(`/api/beneficiary/saved-opportunities/${oppId}`, {
                    method: currentlySaved ? 'DELETE' : 'POST',
                  });
                  await loadWorkspace();
                }}
                onReport={async (oppId) => {
                  await apiFetch(`/api/beneficiary/opportunities/${oppId}/report`, { method: 'POST' });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="saved"
            element={
              <BeneficiaryOpportunitiesView
                opportunities={data.opportunities}
                savedOpportunities={data.savedOpportunities}
                onlySaved
                onToggleSave={async (oppId, currentlySaved) => {
                  await apiFetch(`/api/beneficiary/saved-opportunities/${oppId}`, {
                    method: currentlySaved ? 'DELETE' : 'POST',
                  });
                  await loadWorkspace();
                }}
                onReport={async (oppId) => {
                  await apiFetch(`/api/beneficiary/opportunities/${oppId}/report`, { method: 'POST' });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="support"
            element={<BeneficiarySupportView resources={data.supportResources} />}
          />
          <Route
            path="progress"
            element={<ProgressTrackerView data={data} />}
          />
          <Route
            path="settings"
            element={
              <PrivacySettingsView
                onUpdateUser={async (payload) => {
                  const res = await apiFetch<{ user: NonNullable<typeof user> }>('/api/auth/settings', {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                  setUser(res.user);
                }}
                onRequestDeletion={async () => {
                  const res = await apiFetch<{ user: NonNullable<typeof user> }>('/api/auth/request-deletion', {
                    method: 'POST',
                  });
                  setUser(res.user);
                  await loadWorkspace();
                }}
              />
            }
          />
        </Routes>
      )}
    </DashboardShell>
  );
}

function BeneficiaryOverview({
  data,
  displayName,
  onMarkNotificationRead,
}: {
  data: WorkspaceData;
  displayName: string;
  onMarkNotificationRead: (id: string) => Promise<void>;
}) {
  const completedCerts = data.enrollments.filter((e) => e.certificateIssuedAt).length;
  const hasIncome = Boolean(data.profile?.voluntaryIncomePKR && data.profile.voluntaryIncomePKR > 0);
  const journey = [
    { label: 'Start', done: true },
    { label: 'Assessment', done: Boolean(data.assessment) },
    { label: 'Personalized Plan', done: Boolean(data.plan) },
    { label: 'Skills Development', done: data.enrollments.length > 0 },
    { label: 'Opportunity Discovery', done: data.savedOpportunities.length > 0 },
    { label: 'Income Generation', done: hasIncome },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="text-xs text-[#79577F]">Private Empowerment Workspace</div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#45243D]">
          Welcome, {displayName}
        </h1>
      </div>

      {/* 6-Stage Empowerment Journey */}
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div className="text-xs font-semibold text-[#45243D]">Your Empowerment Journey</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {journey.map((step, i) => (
            <div
              key={step.label}
              className={`p-3 rounded-lg border text-xs space-y-1 ${
                step.done
                  ? 'bg-[#F1EAF3] border-[#79577F]/40 text-[#45243D]'
                  : 'bg-[#FAF7F2] border-[#E5DCE7] text-[#34313A]/65'
              }`}
            >
              <div className="font-mono-tabular font-semibold">0{i + 1}</div>
              <div className="font-medium">{step.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Enrolled Courses</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.enrollments.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Certificates Earned</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {completedCerts}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Saved Opportunities</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.savedOpportunities.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Applications</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.applications.length}
          </div>
        </div>
      </div>

      {/* Quick Actions & Discreet Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#45243D]">Recommended Next Steps</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <Link
              to="/dashboard/beneficiary/assessment"
              className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] hover:border-[#45243D]"
            >
              <div className="font-semibold text-[#45243D]">
                {data.assessment ? 'Update Needs Assessment' : 'Complete Needs Assessment'}
              </div>
              <div className="text-xs text-[#34313A]/75 mt-1">Personalize your AI plan</div>
            </Link>
            <Link
              to="/dashboard/beneficiary/plan"
              className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] hover:border-[#45243D]"
            >
              <div className="font-semibold text-[#45243D]">View Personalized Plan</div>
              <div className="text-xs text-[#34313A]/75 mt-1">Skills & business roadmap</div>
            </Link>
            <Link
              to="/dashboard/beneficiary/learn"
              className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] hover:border-[#45243D]"
            >
              <div className="font-semibold text-[#45243D]">Continue Learning</div>
              <div className="text-xs text-[#34313A]/75 mt-1">English & Urdu lessons</div>
            </Link>
            <Link
              to="/dashboard/beneficiary/assistance"
              className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] hover:border-[#45243D]"
            >
              <div className="font-semibold text-[#45243D]">Financial Assistance</div>
              <div className="text-xs text-[#34313A]/75 mt-1">Submit confidential request</div>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
          <div className="flex items-center gap-2 text-base font-semibold text-[#45243D]">
            <Bell className="w-4 h-4" />
            <span>Discreet Updates</span>
          </div>
          {data.notifications.length === 0 ? (
            <p className="text-xs text-[#34313A]/70">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#45243D]">{n.title}</span>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(n.id)}
                        className="text-[#79577F] underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="text-[#34313A]/80">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BeneficiaryProfileView({
  profile,
  displayName,
  onSave,
}: {
  profile: BeneficiaryProfile | null;
  displayName: string;
  onSave: (p: Partial<BeneficiaryProfile>) => Promise<void>;
}) {
  const [generalLocation, setGeneralLocation] = useState(profile?.generalLocation || '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'ur'>(profile?.preferredLanguage || 'en');
  const [goalsText, setGoalsText] = useState((profile?.preferredGoals || []).join(', '));
  const [income, setIncome] = useState(profile?.voluntaryIncomePKR ? String(profile.voluntaryIncomePKR) : '');
  const [incomeNote, setIncomeNote] = useState(profile?.incomeMilestoneNote || '');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      generalLocation,
      preferredLanguage,
      preferredGoals: goalsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      voluntaryIncomePKR: income.trim() ? Number(income) : null,
      incomeMilestoneNote: incomeNote,
    });
    setSavedMsg('Profile updated confidentially.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">My Profile</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Minimal profile for {displayName}. Never publicly visible.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">General City / Region</label>
            <input
              type="text"
              value={generalLocation}
              onChange={(e) => setGeneralLocation(e.target.value)}
              placeholder="e.g., Lahore, Punjab"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Preferred Language</label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'ur')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
            >
              <option value="en">English</option>
              <option value="ur">Urdu (اردو)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">
            Personal Learning or Livelihood Goals (comma-separated)
          </label>
          <input
            type="text"
            value={goalsText}
            onChange={(e) => setGoalsText(e.target.value)}
            placeholder="e.g., Home tailoring, Canva freelancing"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>

        <div className="pt-3 border-t border-[#E5DCE7] space-y-3">
          <div className="text-xs font-semibold text-[#45243D]">
            Voluntary Income Milestone (Optional)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="number"
              min={0}
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              placeholder="Monthly PKR (optional)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
            <input
              type="text"
              value={incomeNote}
              onChange={(e) => setIncomeNote(e.target.value)}
              placeholder="Milestone note (e.g., first 3 orders)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
        </div>

        {savedMsg && <div className="text-xs text-[#45243D] font-medium">{savedMsg}</div>}

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
        >
          Save Profile
        </button>
      </form>
    </div>
  );
}

const SKILL_OPTIONS = [
  'Teaching',
  'Sewing and embroidery',
  'Cooking and baking',
  'Graphic design',
  'Writing and content creation',
  'Digital marketing',
  'Data entry',
  'Computer skills',
  'Social media management',
  'Communication',
  'Entrepreneurship',
  'Other',
];

const SUPPORT_OPTIONS = [
  'Financial assistance',
  'Skills development',
  'Employment',
  'Home-based business',
  'Legal guidance',
  'Psychological support',
  'Shelter information',
  'Childcare resources',
  'General guidance',
];

function NeedsAssessmentWizard({
  initial,
  onSaveAndGenerate,
}: {
  initial: NeedsAssessment | null;
  onSaveAndGenerate: (payload: Record<string, unknown>, generatePlan: boolean) => Promise<void>;
}) {
  const [step, setStep] = useState(1);
  const [educationLevel, setEducationLevel] = useState(initial?.educationLevel || 'Matriculation (Grade 10)');
  const [generalLocation, setGeneralLocation] = useState(initial?.generalLocation || '');
  const [dependentChildren, setDependentChildren] = useState(initial?.dependentChildren || '');
  const [employmentStatus, setEmploymentStatus] = useState(initial?.employmentStatus || 'Not currently employed');
  const [dailyLearningHours, setDailyLearningHours] = useState(initial?.dailyLearningHours || '2–3 hours daily');

  const [hasIndependentIncome, setHasIndependentIncome] = useState(initial?.hasIndependentIncome || 'No independent income');
  const [needsImmediateFinancialAid, setNeedsImmediateFinancialAid] = useState(initial?.needsImmediateFinancialAid || 'Not urgent');
  const [hasSmartphone, setHasSmartphone] = useState(initial?.hasSmartphone || 'Yes (Android smartphone)');
  const [internetAccess, setInternetAccess] = useState(initial?.internetAccess || 'Mobile data');

  const [existingSkills, setExistingSkills] = useState<string[]>(initial?.existingSkills || []);
  const [learningInterests, setLearningInterests] = useState<string[]>(initial?.learningInterests || []);
  const [supportRequirements, setSupportRequirements] = useState<string[]>(initial?.supportRequirements || []);
  const [immediateSafetyFlag, setImmediateSafetyFlag] = useState(initial?.immediateSafetyFlag || false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setList(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const handleFinish = async (generatePlan: boolean) => {
    setSaving(true);
    setError(null);
    setDoneMsg(null);
    try {
      await onSaveAndGenerate(
        {
          educationLevel,
          generalLocation,
          dependentChildren,
          employmentStatus,
          dailyLearningHours,
          hasIndependentIncome,
          needsImmediateFinancialAid,
          hasSmartphone,
          internetAccess,
          existingSkills,
          learningInterests,
          supportRequirements,
          supportTypesHelpful: supportRequirements,
          immediateSafetyFlag,
        },
        generatePlan
      );
      setDoneMsg(
        generatePlan
          ? 'Assessment saved and your AI Personalized Empowerment Plan has been updated!'
          : 'Needs assessment saved securely.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Needs Assessment</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Step {step} of 5 · You may skip any sensitive question at any time.
        </p>
        <div className="mt-3 h-2 bg-[#F1EAF3] rounded-full overflow-hidden">
          <div className="h-full bg-[#45243D] transition-all" style={{ width: `${(step / 5) * 100}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 sm:p-8 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#45243D]">1. Personal Circumstances</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Education Level</label>
                <select
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>No formal schooling</option>
                  <option>Primary / Middle</option>
                  <option>Matriculation (Grade 10)</option>
                  <option>Intermediate (FA/FSc)</option>
                  <option>Bachelor’s Degree</option>
                  <option>Master’s or higher</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">General City / Region</label>
                <input
                  type="text"
                  value={generalLocation}
                  onChange={(e) => setGeneralLocation(e.target.value)}
                  placeholder="e.g., Lahore, Karachi, Multan"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Dependent Children (Optional)</label>
                <input
                  type="text"
                  value={dependentChildren}
                  onChange={(e) => setDependentChildren(e.target.value)}
                  placeholder="e.g., 2 (or leave blank)"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Daily Time for Learning</label>
                <select
                  value={dailyLearningHours}
                  onChange={(e) => setDailyLearningHours(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>30–60 minutes daily</option>
                  <option>1–2 hours daily</option>
                  <option>2–3 hours daily</option>
                  <option>4+ hours daily</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Current Employment Status</label>
              <select
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
              >
                <option>Not currently employed</option>
                <option>Part-time / irregular work</option>
                <option>Home-based informal work</option>
                <option>Prefer not to say</option>
              </select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#45243D]">2. Financial & Device Access</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Independent Income?</label>
                <select
                  value={hasIndependentIncome}
                  onChange={(e) => setHasIndependentIncome(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>No independent income</option>
                  <option>Limited irregular income</option>
                  <option>Yes, regular income</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Immediate Financial Assistance Needed?</label>
                <select
                  value={needsImmediateFinancialAid}
                  onChange={(e) => setNeedsImmediateFinancialAid(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>Not urgent</option>
                  <option>Yes, for learning or equipment</option>
                  <option>Yes, urgent household bridge support</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Device Access</label>
                <select
                  value={hasSmartphone}
                  onChange={(e) => setHasSmartphone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>Yes (Android smartphone)</option>
                  <option>Shared family smartphone</option>
                  <option>Smartphone + Laptop/Computer</option>
                  <option>Limited access</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Internet Access</label>
                <select
                  value={internetAccess}
                  onChange={(e) => setInternetAccess(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
                >
                  <option>Mobile data (limited)</option>
                  <option>Home Wi-Fi</option>
                  <option>Community center / occasional access</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#45243D]">3. Existing Skills (Select any that apply)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_OPTIONS.map((skill) => (
                <label
                  key={skill}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer ${
                    existingSkills.includes(skill)
                      ? 'bg-[#F1EAF3] border-[#45243D] text-[#45243D]'
                      : 'border-[#E5DCE7]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={existingSkills.includes(skill)}
                    onChange={() => toggleItem(existingSkills, setExistingSkills, skill)}
                    className="accent-[#45243D]"
                  />
                  <span>{skill}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#45243D]">4. Skills You Want to Learn</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_OPTIONS.filter((s) => s !== 'Other').map((skill) => (
                <label
                  key={skill}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer ${
                    learningInterests.includes(skill)
                      ? 'bg-[#F1EAF3] border-[#45243D] text-[#45243D]'
                      : 'border-[#E5DCE7]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={learningInterests.includes(skill)}
                    onChange={() => toggleItem(learningInterests, setLearningInterests, skill)}
                    className="accent-[#45243D]"
                  />
                  <span>{skill}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#45243D]">5. Support Preferences (Optional)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORT_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer ${
                    supportRequirements.includes(opt)
                      ? 'bg-[#F1EAF3] border-[#45243D] text-[#45243D]'
                      : 'border-[#E5DCE7]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={supportRequirements.includes(opt)}
                    onChange={() => toggleItem(supportRequirements, setSupportRequirements, opt)}
                    className="accent-[#45243D]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DCE7] space-y-2">
              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={immediateSafetyFlag}
                  onChange={(e) => setImmediateSafetyFlag(e.target.checked)}
                  className="mt-1 accent-[#45243D]"
                />
                <span>
                  Optional check: Would you like quick access to locally verified emergency protection
                  helplines?
                </span>
              </label>
              {immediateSafetyFlag && (
                <div className="text-xs text-[#45243D] pt-1">
                  Official Helplines: Punjab Women <strong>1043</strong> · Human Rights{' '}
                  <strong>1099</strong> · Police <strong>15</strong>.{' '}
                  <Link to="/support-resources/emergency" className="underline font-semibold">
                    Open Emergency Resources
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs">{error}</div>}
        {doneMsg && (
          <div className="p-3.5 rounded-lg bg-[#A9B8A2]/25 text-sm text-[#45243D] flex items-center justify-between gap-2">
            <span>{doneMsg}</span>
            <Link to="/dashboard/beneficiary/plan" className="font-semibold underline whitespace-nowrap">
              View Plan →
            </Link>
          </div>
        )}

        <div className="pt-4 border-t border-[#E5DCE7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium"
              >
                Previous
              </button>
            )}
            {step < 5 && (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="px-4 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium text-[#79577F]"
              >
                Skip This Step
              </button>
            )}
          </div>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
            >
              Continue
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleFinish(false)}
                className="px-4 py-2.5 rounded-lg border border-[#E5DCE7] text-xs font-medium text-[#45243D]"
              >
                Save Only
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleFinish(true)}
                className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151] disabled:opacity-50"
              >
                {saving ? 'Generating AI Plan...' : 'Save & Generate Gemini Plan'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PersonalizedPlanView({
  plan,
  hasAssessment,
  onGenerate,
  onSaveNotes,
}: {
  plan: PersonalizedPlan | null;
  hasAssessment: boolean;
  onGenerate: () => Promise<void>;
  onSaveNotes: (notes: string) => Promise<void>;
}) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState(plan?.personalNotes || '');
  const [noteSaved, setNoteSaved] = useState(false);

  const triggerGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await onGenerate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate plan.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#45243D]">My Personalized Plan</h1>
          <p className="text-sm text-[#34313A]/80 mt-1">
            Tailored by Gemini using only your non-identifying learning preferences and verified Uraan courses.
          </p>
        </div>

        <button
          type="button"
          disabled={generating || !hasAssessment}
          onClick={triggerGenerate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Generating with Gemini...' : plan ? 'Regenerate Plan' : 'Generate Plan'}</span>
        </button>
      </div>

      {error && <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{error}</div>}

      {!plan ? (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center space-y-4">
          <p className="text-sm text-[#34313A]/80">
            {hasAssessment
              ? 'Your Needs Assessment is ready. Click "Generate Plan" above to create your personalized roadmap.'
              : 'Complete the 5-step Needs Assessment first so we can personalize your recommendations.'}
          </p>
          {!hasAssessment && (
            <Link
              to="/dashboard/beneficiary/assessment"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
            >
              Start Needs Assessment
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
            <div className="text-xs text-[#79577F]">
              Estimated Duration: {plan.estimatedDuration} · Generated {plan.generatedAt.slice(0, 10)}
            </div>
            <p className="text-sm sm:text-base text-[#34313A] leading-relaxed">{plan.summaryEn}</p>
            <p className="font-urdu text-base text-[#45243D] pt-3 border-t border-[#E5DCE7]">{plan.summaryUr}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#45243D]">Recommended Uraan Courses</h2>
              <div className="space-y-3">
                {plan.recommendedCourses.map((rc) => (
                  <div key={rc.courseId} className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] space-y-1">
                    <Link to="/dashboard/beneficiary/learn" className="text-sm font-semibold text-[#45243D] hover:underline">
                      {rc.title}
                    </Link>
                    <p className="text-xs text-[#34313A]/80">{rc.reason}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#45243D]">Why This Fits & Required Resources</h2>
              <ul className="list-disc pl-5 text-sm text-[#34313A]/85 space-y-1.5">
                {plan.suitabilityExplanations.map((s) => <li key={s}>{s}</li>)}
                {plan.requiredResources.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#45243D]">Home-Based Business & Work Pathways</h2>
              <ul className="list-disc pl-5 text-sm text-[#34313A]/85 space-y-1.5">
                {plan.homeBasedBusinessIdeas.map((b) => <li key={b}>{b}</li>)}
                {plan.employmentPathways.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#45243D]">Suggested Next Steps</h2>
              <ol className="list-decimal pl-5 text-sm text-[#34313A]/85 space-y-1.5">
                {plan.suggestedNextSteps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
            <label className="block text-sm font-semibold text-[#45243D]">Personal Notes & Checklist</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write private reminders for your plan..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  await onSaveNotes(notes);
                  setNoteSaved(true);
                  setTimeout(() => setNoteSaved(false), 2500);
                }}
                className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
              >
                Save Notes
              </button>
              {noteSaved && <span className="text-xs text-[#45243D]">Saved.</span>}
            </div>
          </div>

          <div className="text-xs text-[#34313A]/70 p-4 rounded-xl bg-[#F1EAF3]">
            {plan.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}

function AssistanceApplicationFormView({
  defaultLocation,
  defaultName,
  onCreate,
}: {
  defaultLocation: string;
  defaultName: string;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [preferredName, setPreferredName] = useState(defaultName);
  const [generalLocation, setGeneralLocation] = useState(defaultLocation);
  const [assistanceType, setAssistanceType] = useState('Small Business / Equipment Toolkit');
  const [needsExplanation, setNeedsExplanation] = useState('');
  const [dependentsCount, setDependentsCount] = useState('');
  const [urgencyLevel, setUrgencyLevel] = useState<'Standard' | 'Urgent' | 'Critical'>('Standard');
  const [estimatedAmountPKR, setEstimatedAmountPKR] = useState('15000');
  const [preferredContactMethod, setPreferredContactMethod] = useState('In-app discreet messages only');
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitForm = async (asDraft: boolean) => {
    setError(null);
    setDone(null);
    try {
      await onCreate({
        preferredName,
        generalLocation,
        assistanceType,
        needsExplanation,
        dependentsCount,
        urgencyLevel,
        estimatedAmountPKR: Number(estimatedAmountPKR || 0),
        preferredContactMethod,
        asDraft,
      });
      setNeedsExplanation('');
      setDone(asDraft ? 'Application saved as Draft in My Applications.' : 'Application submitted confidentially for human administrator review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Apply for Financial Assistance</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Applications are strictly private and reviewed by Uraan administrators—never visible to donors or the public.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Preferred Name</label>
            <input
              type="text"
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">General City / District</label>
            <input
              type="text"
              value={generalLocation}
              onChange={(e) => setGeneralLocation(e.target.value)}
              placeholder="e.g., Lahore, Multan"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Type of Assistance</label>
            <select
              value={assistanceType}
              onChange={(e) => setAssistanceType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
            >
              <option>Small Business / Equipment Toolkit</option>
              <option>Learning & Mobile Data Bundle</option>
              <option>Emergency Household Bridge</option>
              <option>Childcare Support Voucher</option>
              <option>Vocational Course Materials</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Estimated Amount (PKR)</label>
            <input
              type="number"
              min={500}
              value={estimatedAmountPKR}
              onChange={(e) => setEstimatedAmountPKR(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm font-mono-tabular"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Dependents (Optional)</label>
            <input
              type="text"
              value={dependentsCount}
              onChange={(e) => setDependentsCount(e.target.value)}
              placeholder="e.g., 2"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Urgency Level</label>
            <select
              value={urgencyLevel}
              onChange={(e) => setUrgencyLevel(e.target.value as 'Standard' | 'Urgent' | 'Critical')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
            >
              <option value="Standard">Standard</option>
              <option value="Urgent">Urgent</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Contact Method</label>
            <select
              value={preferredContactMethod}
              onChange={(e) => setPreferredContactMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
            >
              <option>In-app discreet messages only</option>
              <option>Verified partner desk pickup</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Short Explanation of Needs</label>
          <textarea
            rows={4}
            value={needsExplanation}
            onChange={(e) => setNeedsExplanation(e.target.value)}
            placeholder="Briefly explain what tools, materials, or bridge support would help you most..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>

        {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs">{error}</div>}
        {done && (
          <div className="p-3.5 rounded-lg bg-[#A9B8A2]/25 text-xs text-[#45243D] flex items-center justify-between">
            <span>{done}</span>
            <Link to="/dashboard/beneficiary/applications" className="underline font-semibold">
              Track Status →
            </Link>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => submitForm(true)}
            className="px-4 py-2.5 rounded-lg border border-[#E5DCE7] text-xs font-medium text-[#45243D]"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => submitForm(false)}
            className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
          >
            Submit Application
          </button>
        </div>
      </div>
    </div>
  );
}

function MyApplicationsView({
  applications,
  onAction,
}: {
  applications: AssistanceApplication[];
  onAction: (id: string, payload: Record<string, unknown>) => Promise<void>;
}) {
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [appealText, setAppealText] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#45243D]">My Applications</h1>
          <p className="text-sm text-[#34313A]/80 mt-1">
            Private status tracker, administrator messages, and reconsideration appeals.
          </p>
        </div>
        <Link
          to="/dashboard/beneficiary/assistance"
          className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
        >
          New Request
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center text-sm text-[#34313A]/75">
          No assistance applications yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#79577F]">
                    Status: <strong className="text-[#45243D]">{app.status}</strong> · Urgency: {app.urgencyLevel}
                  </div>
                  <h2 className="text-lg font-semibold text-[#45243D] mt-0.5">{app.assistanceType}</h2>
                </div>
                <div className="text-right font-mono-tabular text-xs text-[#34313A]">
                  <div>Requested: PKR {app.estimatedAmountPKR.toLocaleString()}</div>
                  {app.approvedAmountPKR !== undefined && (
                    <div className="font-semibold text-[#45243D]">
                      Approved: PKR {app.approvedAmountPKR.toLocaleString()}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-sm text-[#34313A]/85">{app.needsExplanation}</p>

              {app.decisionReason && (
                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] text-xs text-[#34313A]">
                  <strong>Decision Note:</strong> {app.decisionReason}
                </div>
              )}

              {app.adminMessages.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E5DCE7]">
                  <div className="text-xs font-semibold text-[#45243D]">Messages</div>
                  {app.adminMessages.map((m) => (
                    <div key={m.id} className="p-3 rounded-lg bg-[#F1EAF3] text-xs text-[#34313A]">
                      <strong>{m.senderLabel}:</strong> {m.text}
                    </div>
                  ))}
                </div>
              )}

              {app.status === 'Additional Information Required' && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyText[app.id] || ''}
                    onChange={(e) => setReplyText((p) => ({ ...p, [app.id]: e.target.value }))}
                    placeholder="Reply with requested clarification..."
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await onAction(app.id, { action: 'reply', messageText: replyText[app.id] });
                      setReplyText((p) => ({ ...p, [app.id]: '' }));
                    }}
                    className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
                  >
                    Send Reply
                  </button>
                </div>
              )}

              {app.status === 'Rejected' && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={appealText[app.id] || ''}
                    onChange={(e) => setAppealText((p) => ({ ...p, [app.id]: e.target.value }))}
                    placeholder="Submit an appeal or reconsideration note..."
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await onAction(app.id, { action: 'appeal', appealNote: appealText[app.id] });
                      setAppealText((p) => ({ ...p, [app.id]: '' }));
                    }}
                    className="px-4 py-2 rounded-lg bg-[#79577F] text-white text-xs font-medium"
                  >
                    Request Review
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                {app.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => onAction(app.id, { action: 'submit' })}
                    className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
                  >
                    Submit Draft Now
                  </button>
                )}
                {app.status !== 'Withdrawn' && app.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => onAction(app.id, { action: 'withdraw' })}
                    className="text-xs text-[#34313A]/70 hover:text-red-700 underline"
                  >
                    Withdraw Application
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProgressTrackerView({ data }: { data: WorkspaceData }) {
  const chartData = data.enrollments.map((e) => {
    const c = data.courses.find((course) => course.id === e.courseId);
    const total = c?.modules.reduce((acc, m) => acc + m.lessons.length, 0) || 1;
    const pct = Math.min(100, Math.round((e.completedLessonIds.length / total) * 100));
    return {
      name: (c?.title || 'Course').slice(0, 18),
      progress: pct,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Progress Tracker</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Visual summary of your learning milestones and voluntary income progress.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Profile & Assessment</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.assessment ? '100%' : '50%'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Voluntary Monthly Income</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.profile?.voluntaryIncomePKR
              ? `PKR ${data.profile.voluntaryIncomePKR.toLocaleString()}`
              : 'Not reported'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Certificates Earned</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {data.enrollments.filter((e) => e.certificateIssuedAt).length}
          </div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#45243D]">Course Completion (%)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#34313A' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#34313A' }} />
                <Tooltip />
                <Bar dataKey="progress" fill="#45243D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function PrivacySettingsView({
  onUpdateUser,
  onRequestDeletion,
}: {
  onUpdateUser: (payload: Record<string, unknown>) => Promise<void>;
  onRequestDeletion: () => Promise<void>;
}) {
  const { user, logout } = useAuth();
  const [discreetTabTitle, setDiscreetTabTitle] = useState(Boolean(user?.discreetTabTitle));
  const [inAppUpdates, setInAppUpdates] = useState(Boolean(user?.notificationPrefs?.inAppUpdates ?? true));
  const [opportunityAlerts, setOpportunityAlerts] = useState(Boolean(user?.notificationPrefs?.opportunityAlerts ?? true));
  const [saved, setSaved] = useState(false);

  const saveSettings = async () => {
    await onUpdateUser({
      discreetTabTitle,
      notificationPrefs: {
        ...user?.notificationPrefs,
        inAppUpdates,
        opportunityAlerts,
        discreetTitlesOnly: true,
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Account & Privacy Settings</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Control discreet browser display, notification preferences, and account deletion requests.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <label className="flex items-start gap-3 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={discreetTabTitle}
            onChange={(e) => setDiscreetTabTitle(e.target.checked)}
            className="mt-1 accent-[#45243D]"
          />
          <div>
            <div className="font-semibold text-[#45243D]">Use Discreet Browser Tab Title</div>
            <div className="text-xs text-[#34313A]/75">
              Changes the browser tab title to "Daily Notes & Study" while signed in.
            </div>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={inAppUpdates}
            onChange={(e) => setInAppUpdates(e.target.checked)}
            className="mt-1 accent-[#45243D]"
          />
          <div>
            <div className="font-semibold text-[#45243D]">Discreet In-App Status Updates</div>
            <div className="text-xs text-[#34313A]/75">
              Notifications never mention sensitive terms, abuse, or shelter details.
            </div>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={opportunityAlerts}
            onChange={(e) => setOpportunityAlerts(e.target.checked)}
            className="mt-1 accent-[#45243D]"
          />
          <div>
            <div className="font-semibold text-[#45243D]">New Opportunity Alerts</div>
            <div className="text-xs text-[#34313A]/75">Show newly verified work opportunities in your workspace.</div>
          </div>
        </label>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={saveSettings}
            className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
          >
            Save Privacy Settings
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs text-[#45243D] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#45243D]">Session & Account Deletion</h2>
        <p className="text-xs text-[#34313A]/80 leading-relaxed">
          Note: Quick Exit navigates immediately away, but cannot erase browser history or device
          monitoring tools. You may log out or request account removal below.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium"
          >
            Log Out Now
          </button>
          <button
            type="button"
            disabled={Boolean(user?.deletionRequested)}
            onClick={onRequestDeletion}
            className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-medium disabled:opacity-50"
          >
            {user?.deletionRequested ? 'Account Deletion Requested' : 'Request Account Deletion'}
          </button>
        </div>
      </div>
    </div>
  );
}
