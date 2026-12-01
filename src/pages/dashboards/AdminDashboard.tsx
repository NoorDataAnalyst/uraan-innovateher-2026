import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileText,
  HandHeart,
  LayoutDashboard,
  Megaphone,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardShell, type SidebarItem } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import type {
  AdminAction,
  AggregateImpactStats,
  ApplicationStatus,
  AssistanceApplication,
  Campaign,
  Course,
  Opportunity,
  Organization,
  PlatformSettings,
  Pledge,
  SupportResource,
  UserPublic,
} from '../../types/uraan';

interface AdminWorkspaceData {
  users: UserPublic[];
  applications: AssistanceApplication[];
  pledges: Pledge[];
  campaigns: Campaign[];
  organizations: Organization[];
  courses: Course[];
  opportunities: Opportunity[];
  supportResources: SupportResource[];
  adminActions: AdminAction[];
  platformSettings: PlatformSettings;
  impactStats: AggregateImpactStats;
}

export function AdminDashboard({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<AdminWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewApp, setReviewApp] = useState<AssistanceApplication | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await apiFetch<AdminWorkspaceData>('/api/admin/workspace');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const items: SidebarItem[] = [
    { label: 'Platform Overview', to: '/dashboard/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Beneficiary Management', to: '/dashboard/admin/beneficiaries', icon: <Users className="w-4 h-4" /> },
    { label: 'Assistance Applications', to: '/dashboard/admin/applications', icon: <FileCheck2 className="w-4 h-4" /> },
    { label: 'Donor Management', to: '/dashboard/admin/donors', icon: <HandHeart className="w-4 h-4" /> },
    { label: 'NGO Verification', to: '/dashboard/admin/ngos', icon: <Building2 className="w-4 h-4" /> },
    { label: 'Campaign Management', to: '/dashboard/admin/campaigns', icon: <Megaphone className="w-4 h-4" /> },
    { label: 'Course Management', to: '/dashboard/admin/courses', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Opportunities', to: '/dashboard/admin/opportunities', icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Support Resources', to: '/dashboard/admin/resources', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Reports & Analytics', to: '/dashboard/admin/analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Content Management', to: '/dashboard/admin/content', icon: <FileText className="w-4 h-4" /> },
    { label: 'Platform Settings', to: '/dashboard/admin/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <DashboardShell roleTitle="Admin Console" items={items} onOpenAssistant={onOpenAssistant}>
      {loading || !data ? (
        <div className="p-8 bg-white rounded-xl border border-[#E5DCE7] text-sm">Loading administrator console...</div>
      ) : (
        <Routes>
          <Route index element={<AdminOverview data={data} />} />
          <Route
            path="beneficiaries"
            element={
              <AdminUserTable
                title="Beneficiary Management"
                users={data.users.filter((u) => u.role === 'beneficiary')}
                onUpdate={async (id, body) => {
                  await apiFetch(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="applications"
            element={
              <AdminApplicationsView
                applications={data.applications}
                onSelect={setReviewApp}
              />
            }
          />
          <Route
            path="donors"
            element={
              <AdminDonorsView
                donors={data.users.filter((u) => u.role === 'donor')}
                pledges={data.pledges}
              />
            }
          />
          <Route
            path="ngos"
            element={
              <AdminNgoVerificationView
                organizations={data.organizations}
                onVerify={async (id, verificationStatus, verificationNotes) => {
                  await apiFetch(`/api/admin/organizations/${id}/verify`, {
                    method: 'PATCH',
                    body: JSON.stringify({ verificationStatus, verificationNotes }),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="campaigns"
            element={
              <AdminCampaignManager
                campaigns={data.campaigns}
                onCreate={async (payload) => {
                  await apiFetch('/api/admin/campaigns', { method: 'POST', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="courses"
            element={
              <AdminCourseManager
                courses={data.courses}
                onCreate={async (payload) => {
                  await apiFetch('/api/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
                onTogglePublish={async (id, published) => {
                  await apiFetch(`/api/admin/courses/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ published }),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="opportunities"
            element={
              <AdminOpportunityManager
                opportunities={data.opportunities}
                onCreate={async (payload) => {
                  await apiFetch('/api/admin/opportunities', { method: 'POST', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
                onStatusChange={async (id, verificationStatus) => {
                  await apiFetch(`/api/admin/opportunities/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ verificationStatus }),
                  });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="resources"
            element={
              <AdminResourceManager
                resources={data.supportResources}
                onCreate={async (payload) => {
                  await apiFetch('/api/admin/support-resources', { method: 'POST', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
                onUpdateStatus={async (id, verificationStatus) => {
                  await apiFetch(`/api/admin/support-resources/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ verificationStatus }),
                  });
                  await loadWorkspace();
                }}
                onDelete={async (id) => {
                  await apiFetch(`/api/admin/support-resources/${id}`, { method: 'DELETE' });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route path="analytics" element={<AdminAnalyticsView data={data} />} />
          <Route
            path="content"
            element={
              <AdminContentView
                settings={data.platformSettings}
                onSave={async (payload) => {
                  await apiFetch('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
              />
            }
          />
          <Route
            path="settings"
            element={
              <AdminSettingsAndAuditView
                settings={data.platformSettings}
                actions={data.adminActions}
                users={data.users}
                onSaveSettings={async (payload) => {
                  await apiFetch('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) });
                  await loadWorkspace();
                }}
                onUpdateUserRole={async (id, body) => {
                  await apiFetch(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
                  await loadWorkspace();
                }}
              />
            }
          />
        </Routes>
      )}

      {reviewApp && (
        <ApplicationReviewModal
          app={reviewApp}
          onClose={() => setReviewApp(null)}
          onSubmit={async (payload) => {
            await apiFetch(`/api/admin/applications/${reviewApp.id}`, {
              method: 'PATCH',
              body: JSON.stringify(payload),
            });
            setReviewApp(null);
            await loadWorkspace();
          }}
        />
      )}
    </DashboardShell>
  );
}

function AdminOverview({ data }: { data: AdminWorkspaceData }) {
  const s = data.impactStats;
  const pendingNgos = data.organizations.filter((o) => o.verificationStatus === 'Pending').length;
  const pendingApps = data.applications.filter(
    (a) => a.status === 'Submitted' || a.status === 'Under Review'
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs text-[#79577F]">
          {s.isDemoDataset ? 'Demo Evaluation Dataset Active' : 'Production Dataset'}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#45243D] mt-1">
          Platform Administration Overview
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Registered Beneficiaries</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {s.totalBeneficiaries}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Applications Pending Review</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {pendingApps}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">NGOs Awaiting Verification</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {pendingNgos}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Simulated Pledges</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            PKR {s.totalSimulatedPledgedPKR.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#45243D]">
          Empowerment Funnel (Aggregated · Small-group safe)
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s.journeyBreakdown}>
              <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#45243D" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function AdminUserTable({
  title,
  users,
  onUpdate,
}: {
  title: string;
  users: UserPublic[];
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">{title}</h1>
      <div className="bg-white rounded-xl border border-[#E5DCE7] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF7F2] border-b border-[#E5DCE7] text-xs text-[#79577F]">
            <tr>
              <th className="px-4 py-3 font-medium">Display Name</th>
              <th className="px-4 py-3 font-medium">General City</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Deletion Flag</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DCE7]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-[#45243D]">{u.displayName}</td>
                <td className="px-4 py-3 text-xs text-[#34313A]/80">{u.generalLocation || '—'}</td>
                <td className="px-4 py-3 text-xs">{u.accountStatus}</td>
                <td className="px-4 py-3 text-xs">{u.deletionRequested ? 'Requested' : 'No'}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(u.id, {
                        accountStatus: u.accountStatus === 'active' ? 'suspended' : 'active',
                      })
                    }
                    className="text-xs font-medium text-[#45243D] underline"
                  >
                    {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminApplicationsView({
  applications,
  onSelect,
}: {
  applications: AssistanceApplication[];
  onSelect: (app: AssistanceApplication) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Assistance Applications</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Human-in-the-loop review queue. Every decision is logged in the audit trail.
        </p>
      </div>

      <div className="space-y-3">
        {applications.map((app) => (
          <div key={app.id} className="bg-white rounded-xl border border-[#E5DCE7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#79577F]">
                {app.preferredName} · {app.generalLocation} · Urgency: {app.urgencyLevel} · Status:{' '}
                <strong className="text-[#45243D]">{app.status}</strong>
              </div>
              <div className="text-base font-semibold text-[#45243D]">{app.assistanceType}</div>
              <p className="text-sm text-[#34313A]/80">{app.needsExplanation}</p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <div className="font-mono-tabular text-xs font-semibold text-[#45243D]">
                Requested: PKR {app.estimatedAmountPKR.toLocaleString()}
              </div>
              <button
                type="button"
                onClick={() => onSelect(app)}
                className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
              >
                Review & Decide
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ApplicationReviewModal({
  app,
  onClose,
  onSubmit,
}: {
  app: AssistanceApplication;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(app.status);
  const [approvedAmountPKR, setApprovedAmountPKR] = useState(
    String(app.approvedAmountPKR ?? app.estimatedAmountPKR)
  );
  const [distributedAmountPKR, setDistributedAmountPKR] = useState(
    String(app.distributedAmountPKR ?? 0)
  );
  const [decisionReason, setDecisionReason] = useState(app.decisionReason || '');
  const [adminMessage, setAdminMessage] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E5DCE7] max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs text-[#79577F]">{app.preferredName} · {app.generalLocation}</div>
            <h3 className="font-display text-xl font-semibold text-[#45243D] mt-1">
              Review: {app.assistanceType}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#34313A]/85 bg-[#FAF7F2] p-3.5 rounded-lg border border-[#E5DCE7]">
          {app.needsExplanation}
        </p>

        {app.appealNote && (
          <div className="p-3 rounded-lg bg-[#F1EAF3] text-xs text-[#45243D]">
            <strong>Beneficiary Appeal Note:</strong> {app.appealNote}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs bg-white"
            >
              <option value="Under Review">Under Review</option>
              <option value="Additional Information Required">Additional Info Required</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Approved (PKR)</label>
            <input
              type="number"
              value={approvedAmountPKR}
              onChange={(e) => setApprovedAmountPKR(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Disbursed (PKR)</label>
            <input
              type="number"
              value={distributedAmountPKR}
              onChange={(e) => setDistributedAmountPKR(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-mono-tabular"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Decision Explanation (Visible to Applicant)</label>
          <input
            type="text"
            value={decisionReason}
            onChange={(e) => setDecisionReason(e.target.value)}
            placeholder="Clear, respectful reason for decision..."
            className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Send Discreet Message (Optional)</label>
          <textarea
            rows={2}
            value={adminMessage}
            onChange={(e) => setAdminMessage(e.target.value)}
            placeholder="Message saved inside beneficiary's application thread..."
            className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onSubmit({
              status,
              approvedAmountPKR: Number(approvedAmountPKR || 0),
              distributedAmountPKR: Number(distributedAmountPKR || 0),
              decisionReason,
              adminMessage,
            })
          }
          className="w-full py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
        >
          Save Decision & Notify Applicant Discreetly
        </button>
      </div>
    </div>
  );
}

function AdminDonorsView({ donors, pledges }: { donors: UserPublic[]; pledges: Pledge[] }) {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Donor Management</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Registered Donors</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">{donors.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Total Simulated Pledges</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            PKR {pledges.reduce((a, p) => a + p.amountPKR, 0).toLocaleString()}
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#E5DCE7] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF7F2] border-b border-[#E5DCE7] text-xs text-[#79577F]">
            <tr>
              <th className="px-4 py-3 font-medium">Donor</th>
              <th className="px-4 py-3 font-medium">Campaign</th>
              <th className="px-4 py-3 font-medium text-right">Simulated Amount (PKR)</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DCE7]">
            {pledges.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-[#45243D]">{p.donorDisplayName}</td>
                <td className="px-4 py-3 text-xs">{p.campaignTitle}</td>
                <td className="px-4 py-3 text-right font-mono-tabular">{p.amountPKR.toLocaleString()}</td>
                <td className="px-4 py-3 text-xs text-[#34313A]/70">{p.createdAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminNgoVerificationView({
  organizations,
  onVerify,
}: {
  organizations: Organization[];
  onVerify: (id: string, status: Organization['verificationStatus'], notes: string) => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">NGO Verification Queue</h1>
      <div className="space-y-4">
        {organizations.map((org) => (
          <div key={org.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#79577F]">
                  {org.registrationType} · {org.city} · Status: <strong>{org.verificationStatus}</strong>
                </div>
                <h2 className="text-lg font-semibold text-[#45243D] mt-1">{org.name}</h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onVerify(org.id, 'Verified', 'Verified by Uraan administrator.')}
                  className="px-3.5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => onVerify(org.id, 'Rejected', 'Additional documentation required.')}
                  className="px-3.5 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => onVerify(org.id, 'Suspended', 'Suspended by administrator.')}
                  className="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                >
                  Suspend
                </button>
              </div>
            </div>
            <p className="text-sm text-[#34313A]/85">{org.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminCampaignManager({
  campaigns,
  onCreate,
}: {
  campaigns: Campaign[];
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Vocational Equipment');
  const [goalPKR, setGoalPKR] = useState('250000');
  const [description, setDescription] = useState('');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Campaign Management</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onCreate({ title, category, goalPKR: Number(goalPKR), description });
          setTitle('');
          setDescription('');
        }}
        className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3"
      >
        <div className="text-sm font-semibold text-[#45243D]">Create New Campaign</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign Title"
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="number"
            required
            value={goalPKR}
            onChange={(e) => setGoalPKR(e.target.value)}
            placeholder="Goal PKR"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm font-mono-tabular"
          />
        </div>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Campaign purpose..."
          className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <button type="submit" className="px-5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium">
          Create Campaign
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-[#E5DCE7] p-5 space-y-2">
            <div className="text-xs text-[#79577F]">{c.category} · {c.status}</div>
            <div className="font-semibold text-[#45243D]">{c.title}</div>
            <div className="font-mono-tabular text-xs text-[#34313A]">
              Pledged: PKR {c.pledgedPKR.toLocaleString()} / Goal: PKR {c.goalPKR.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminCourseManager({
  courses,
  onCreate,
  onTogglePublish,
}: {
  courses: Course[];
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onTogglePublish: (id: string, published: boolean) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Digital Skills' | 'Vocational Skills' | 'Entrepreneurship'>('Digital Skills');
  const [description, setDescription] = useState('');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Course Management</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onCreate({ title, category, description });
          setTitle('');
          setDescription('');
        }}
        className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3"
      >
        <div className="text-sm font-semibold text-[#45243D]">Add New Course</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Course Title"
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm bg-white"
          >
            <option>Digital Skills</option>
            <option>Vocational Skills</option>
            <option>Entrepreneurship</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Course overview & core lesson..."
          className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <button type="submit" className="px-5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium">
          Publish Course
        </button>
      </form>

      <div className="space-y-3">
        {courses.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-[#E5DCE7] p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#79577F]">{c.category} · {c.estimatedDuration}</div>
              <div className="font-semibold text-[#45243D] text-sm">{c.title}</div>
            </div>
            <button
              type="button"
              onClick={() => onTogglePublish(c.id, !c.published)}
              className="px-3 py-1.5 rounded-lg border border-[#E5DCE7] text-xs font-medium"
            >
              {c.published ? 'Published (Hide)' : 'Hidden (Publish)'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminOpportunityManager({
  opportunities,
  onCreate,
  onStatusChange,
}: {
  opportunities: Opportunity[];
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onStatusChange: (id: string, status: Opportunity['verificationStatus']) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [employer, setEmployer] = useState('');
  const [location, setLocation] = useState('Remote');
  const [description, setDescription] = useState('');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Job & Opportunity Management</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onCreate({ title, employer, location, description, isDemoData: false });
          setTitle('');
          setEmployer('');
          setDescription('');
        }}
        className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3"
      >
        <div className="text-sm font-semibold text-[#45243D]">Add Verified Opportunity</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Opportunity Title"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="text"
            required
            value={employer}
            onChange={(e) => setEmployer(e.target.value)}
            placeholder="Employer / Partner"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description and safe application instructions..."
          className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <button type="submit" className="px-5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium">
          Add Approved Listing
        </button>
      </form>

      <div className="space-y-3">
        {opportunities.map((o) => (
          <div key={o.id} className="bg-white rounded-xl border border-[#E5DCE7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#79577F]">
                {o.employer} · {o.verificationStatus} · Reports: {o.reportedCount}
              </div>
              <div className="font-semibold text-[#45243D] text-sm">{o.title}</div>
            </div>
            <select
              value={o.verificationStatus}
              onChange={(e) => onStatusChange(o.id, e.target.value as Opportunity['verificationStatus'])}
              className="px-3 py-1.5 rounded-lg border border-[#E5DCE7] text-xs bg-white"
            >
              <option value="Demo Listing">Demo Listing</option>
              <option value="Admin Approved">Admin Approved</option>
              <option value="Flagged for Review">Flagged for Review</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminResourceManager({
  resources,
  onCreate,
  onUpdateStatus,
  onDelete,
}: {
  resources: SupportResource[];
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateStatus: (id: string, status: SupportResource['verificationStatus']) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [generalLocation, setGeneralLocation] = useState('');
  const [contactDetails, setContactDetails] = useState('');
  const [description, setDescription] = useState('');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Support Resource Management</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onCreate({ name, generalLocation, contactDetails, description, verificationStatus: 'Verified Partner' });
          setName('');
          setGeneralLocation('');
          setContactDetails('');
          setDescription('');
        }}
        className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3"
      >
        <div className="text-sm font-semibold text-[#45243D]">Add Verified Support Resource</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Organization / Helpline Name"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="text"
            required
            value={generalLocation}
            onChange={(e) => setGeneralLocation(e.target.value)}
            placeholder="Location"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="text"
            required
            value={contactDetails}
            onChange={(e) => setContactDetails(e.target.value)}
            placeholder="Verified Contact"
            className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Services offered..."
          className="w-full px-3 py-2 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <button type="submit" className="px-5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium">
          Add Resource
        </button>
      </form>

      <div className="space-y-3">
        {resources.map((r) => (
          <div key={r.id} className="bg-white rounded-xl border border-[#E5DCE7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#79577F]">{r.category} · {r.verificationStatus}</div>
              <div className="font-semibold text-[#45243D] text-sm">{r.name}</div>
              <div className="text-xs text-[#34313A]/75">{r.contactDetails}</div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={r.verificationStatus}
                onChange={(e) => onUpdateStatus(r.id, e.target.value as SupportResource['verificationStatus'])}
                className="px-2.5 py-1.5 rounded-lg border border-[#E5DCE7] text-xs bg-white"
              >
                <option value="Verified Official Helpline">Verified Official Helpline</option>
                <option value="Verified Partner">Verified Partner</option>
                <option value="Illustrative Sample (Demo Data)">Illustrative Sample</option>
                <option value="Suspended">Suspended</option>
              </select>
              <button
                type="button"
                onClick={() => onDelete(r.id)}
                className="text-xs text-red-700 underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminAnalyticsView({ data }: { data: AdminWorkspaceData }) {
  const s = data.impactStats;
  const flaggedOpps = data.opportunities.filter((o) => o.reportedCount > 0 || o.verificationStatus === 'Flagged for Review');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Reports & Impact Analytics</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Aggregated outcomes only ({s.isDemoDataset ? 'Demo Dataset' : 'Live'}). Small-group city
          cells are omitted to prevent individual identification.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Enrolled Learners</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">{s.enrolledLearners}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Courses Completed</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">{s.coursesCompleted}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Applications Approved</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">{s.applicationsApproved}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Income Milestones</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">{s.voluntaryIncomeMilestonesReported}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#45243D]">Enrollments by Skill Category</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s.categoryBreakdown}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#79577F" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#45243D]">Flagged / Reported Listings</h2>
        {flaggedOpps.length === 0 ? (
          <p className="text-sm text-[#34313A]/75">No flagged opportunity reports right now.</p>
        ) : (
          flaggedOpps.map((o) => (
            <div key={o.id} className="text-sm flex justify-between border-b border-[#E5DCE7] pb-2">
              <span>{o.title} ({o.employer})</span>
              <span className="font-mono-tabular text-xs text-red-700">Reports: {o.reportedCount}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AdminContentView({
  settings,
  onSave,
}: {
  settings: PlatformSettings;
  onSave: (payload: Partial<PlatformSettings>) => Promise<void>;
}) {
  const [banner, setBanner] = useState(settings.announcementBanner);
  const [scamNotice, setScamNotice] = useState(settings.scamGuidanceNotice);
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Content Management</h1>
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Platform Announcement Banner</label>
          <textarea
            rows={2}
            value={banner}
            onChange={(e) => setBanner(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Scam Awareness Guidance</label>
          <textarea
            rows={3}
            value={scamNotice}
            onChange={(e) => setScamNotice(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await onSave({ announcementBanner: banner, scamGuidanceNotice: scamNotice });
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            }}
            className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
          >
            Save Content
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs text-[#45243D]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminSettingsAndAuditView({
  settings,
  actions,
  users,
  onSaveSettings,
  onUpdateUserRole,
}: {
  settings: PlatformSettings;
  actions: AdminAction[];
  users: UserPublic[];
  onSaveSettings: (payload: Partial<PlatformSettings>) => Promise<void>;
  onUpdateUserRole: (id: string, body: Record<string, unknown>) => Promise<void>;
}) {
  const [aiEnabled, setAiEnabled] = useState(settings.aiAssistantEnabled);
  const [demoEnabled, setDemoEnabled] = useState(settings.demoModeEnabled);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Platform Settings & Audit Log</h1>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div className="text-sm font-semibold text-[#45243D]">AI & Environment Controls</div>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={aiEnabled}
            onChange={(e) => setAiEnabled(e.target.checked)}
            className="accent-[#45243D]"
          />
          <span>Enable Uraan Assistant & AI Empowerment Engine</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={demoEnabled}
            onChange={(e) => setDemoEnabled(e.target.checked)}
            className="accent-[#45243D]"
          />
          <span>Demo Mode Enabled (One-click role exploration & simulated pledges)</span>
        </label>
        <button
          type="button"
          onClick={() => onSaveSettings({ aiAssistantEnabled: aiEnabled, demoModeEnabled: demoEnabled })}
          className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
        >
          Apply Platform Settings
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
        <div className="text-sm font-semibold text-[#45243D]">User Role Directory</div>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#E5DCE7]">
              <span>
                <strong>{u.displayName}</strong> ({u.email})
              </span>
              <select
                value={u.role}
                onChange={(e) => onUpdateUserRole(u.id, { role: e.target.value })}
                className="px-2 py-1 rounded border border-[#E5DCE7] bg-white"
              >
                <option value="beneficiary">beneficiary</option>
                <option value="donor">donor</option>
                <option value="ngo">ngo</option>
                <option value="admin">admin</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
        <div className="text-sm font-semibold text-[#45243D]">Administrative Audit Log</div>
        <div className="space-y-2">
          {actions.map((act) => (
            <div key={act.id} className="text-xs p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] flex justify-between gap-4">
              <div>
                <span className="font-mono-tabular font-semibold text-[#45243D]">{act.actionType}</span> ·{' '}
                <span>{act.summary}</span>
              </div>
              <span className="text-[#34313A]/65 whitespace-nowrap">{act.createdAt.slice(0, 16).replace('T', ' ')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
