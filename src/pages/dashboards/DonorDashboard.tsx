import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  HandHeart,
  History,
  LayoutDashboard,
  Lock,
  Settings,
  X,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardShell, type SidebarItem } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import type { AggregateImpactStats, Campaign, Pledge } from '../../types/uraan';

interface DonorWorkspaceData {
  campaigns: Campaign[];
  myPledges: Pledge[];
  impactStats: AggregateImpactStats;
}

export function DonorDashboard({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const { user, apiFetch, setUser } = useAuth();
  const [data, setData] = useState<DonorWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pledgeTarget, setPledgeTarget] = useState<Campaign | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await apiFetch<DonorWorkspaceData>('/api/donor/workspace');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const items: SidebarItem[] = [
    { label: 'Overview', to: '/dashboard/donor', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Assistance Campaigns', to: '/dashboard/donor/campaigns', icon: <HandHeart className="w-4 h-4" /> },
    { label: 'My Pledges', to: '/dashboard/donor/pledges', icon: <History className="w-4 h-4" /> },
    { label: 'Impact Dashboard', to: '/dashboard/donor/impact', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Profile & Settings', to: '/dashboard/donor/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const totalMine = data?.myPledges.reduce((a, p) => a + p.amountPKR, 0) || 0;

  return (
    <DashboardShell roleTitle="Donor Portal" items={items} onOpenAssistant={onOpenAssistant}>
      {loading || !data ? (
        <div className="p-8 bg-white rounded-xl border border-[#E5DCE7] text-sm text-[#34313A]/75">
          Loading donor portal...
        </div>
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                <div>
                  <div className="text-xs text-[#79577F]">Aggregated & Privacy-Isolated Funding</div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#45243D] mt-1">
                    Welcome, {user?.displayName}
                  </h1>
                </div>

                <div className="p-5 rounded-xl bg-[#F1EAF3] border border-[#E5DCE7] flex items-start gap-3 text-xs sm:text-sm text-[#34313A]">
                  <Lock className="w-4 h-4 text-[#45243D] shrink-0 mt-0.5" />
                  <div>
                    <strong>Beneficiary Privacy Protection:</strong> Donors view aggregated campaign
                    goals only. Beneficiary names, locations, private applications, and personal
                    circumstances are never accessible. All pledges in this MVP are simulated demo
                    records (no real money or card details collected).
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">My Simulated Pledges</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      PKR {totalMine.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Active Campaigns</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.campaigns.filter((c) => c.status === 'Active').length}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Learners Supported (Aggregated)</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.impactStats.enrolledLearners}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-[#45243D]">Featured Assistance Campaigns</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {data.campaigns.slice(0, 4).map((camp) => (
                      <CampaignCard key={camp.id} camp={camp} onPledge={() => setPledgeTarget(camp)} />
                    ))}
                  </div>
                </div>
              </div>
            }
          />
          <Route
            path="campaigns"
            element={
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#45243D]">Assistance Campaigns</h1>
                  <p className="text-sm text-[#34313A]/80 mt-1">
                    Support women’s skills kits, connectivity, and stability bridges through simulated demo pledges.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {data.campaigns.map((camp) => (
                    <CampaignCard key={camp.id} camp={camp} onPledge={() => setPledgeTarget(camp)} />
                  ))}
                </div>
              </div>
            }
          />
          <Route
            path="pledges"
            element={
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#45243D]">My Pledge History</h1>
                  <p className="text-sm text-[#34313A]/80 mt-1">
                    Simulated pledge records only. No real funds have been charged or transferred.
                  </p>
                </div>
                {data.myPledges.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center text-sm text-[#34313A]/75">
                    No simulated pledges recorded yet.
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-[#E5DCE7] overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#FAF7F2] border-b border-[#E5DCE7] text-xs text-[#79577F]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Campaign</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                          <th className="px-4 py-3 font-medium text-right">Amount (PKR)</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DCE7]">
                        {data.myPledges.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-3 font-medium text-[#45243D]">{p.campaignTitle}</td>
                            <td className="px-4 py-3 text-xs text-[#34313A]/75">{p.createdAt.slice(0, 10)}</td>
                            <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                              {p.amountPKR.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#79577F]">{p.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            }
          />
          <Route
            path="impact"
            element={
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#45243D]">Aggregated Impact Summary</h1>
                  <p className="text-sm text-[#34313A]/80 mt-1">
                    Anonymized platform-level outcomes ({data.impactStats.isDemoDataset ? 'Demo Dataset' : 'Live'}).
                  </p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Women Enrolled</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.impactStats.enrolledLearners}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Courses Completed</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.impactStats.coursesCompleted}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Grants Approved</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.impactStats.applicationsApproved}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
                    <div className="text-xs text-[#34313A]/70">Income Milestones</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
                      {data.impactStats.voluntaryIncomeMilestonesReported}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#45243D]">Course Enrollment by Category</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.impactStats.categoryBreakdown}>
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#79577F" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            }
          />
          <Route
            path="settings"
            element={
              <DonorSettingsView
                displayName={user?.displayName || ''}
                location={user?.generalLocation || ''}
                onSave={async (payload) => {
                  const res = await apiFetch<{ user: NonNullable<typeof user> }>('/api/auth/settings', {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                  setUser(res.user);
                }}
              />
            }
          />
        </Routes>
      )}

      {pledgeTarget && (
        <SimulatedPledgeModal
          campaign={pledgeTarget}
          onClose={() => setPledgeTarget(null)}
          onSubmit={async (amountPKR, note) => {
            await apiFetch('/api/donor/pledges', {
              method: 'POST',
              body: JSON.stringify({ campaignId: pledgeTarget.id, amountPKR, note }),
            });
            setPledgeTarget(null);
            await loadWorkspace();
          }}
        />
      )}
    </DashboardShell>
  );
}

function CampaignCard({ camp, onPledge }: { camp: Campaign; onPledge: () => void }) {
  const pct = Math.min(100, Math.round((camp.pledgedPKR / camp.goalPKR) * 100));
  return (
    <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4 flex flex-col justify-between">
      <div className="space-y-2">
        <div className="text-xs text-[#79577F]">
          {camp.category} · Target {camp.beneficiariesTarget} women · Simulated Demo
        </div>
        <h3 className="text-base font-semibold text-[#45243D]">{camp.title}</h3>
        <p className="text-sm text-[#34313A]/80">{camp.description}</p>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span>Pledged: PKR {camp.pledgedPKR.toLocaleString()}</span>
            <span>Goal: PKR {camp.goalPKR.toLocaleString()} ({pct}%)</span>
          </div>
          <div className="h-2 rounded-full bg-[#F1EAF3] overflow-hidden">
            <div className="h-full bg-[#45243D]" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={onPledge}
          className="w-full py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
        >
          Make Simulated Pledge
        </button>
      </div>
    </div>
  );
}

function SimulatedPledgeModal({
  campaign,
  onClose,
  onSubmit,
}: {
  campaign: Campaign;
  onClose: () => void;
  onSubmit: (amountPKR: number, note: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState('10000');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    try {
      await onSubmit(Number(amount), note);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to record pledge.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#E5DCE7] max-w-md w-full p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#79577F]">Simulated Demo Pledge (No Card Required)</div>
            <h3 className="font-display text-xl font-semibold text-[#45243D] mt-1">{campaign.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] text-xs text-[#34313A]/85">
          This records a simulated pledge for hackathon demonstration. No payment card information is
          collected and no real bank transfer takes place.
        </div>

        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Pledge Amount (PKR)</label>
          <input
            type="number"
            min={500}
            max={5000000}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm font-mono-tabular"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Optional Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Encouragement note for campaign report"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>

        {err && <div className="text-xs text-red-700">{err}</div>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
        >
          {submitting ? 'Recording...' : 'Confirm Simulated Pledge'}
        </button>
      </form>
    </div>
  );
}

function DonorSettingsView({
  displayName,
  location,
  onSave,
}: {
  displayName: string;
  location: string;
  onSave: (p: { displayName: string; generalLocation: string }) => Promise<void>;
}) {
  const [name, setName] = useState(displayName);
  const [loc, setLoc] = useState(location);
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Donor Profile & Settings</h1>
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">City / Region</label>
          <input
            type="text"
            value={loc}
            onChange={(e) => setLoc(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await onSave({ displayName: name, generalLocation: loc });
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            }}
            className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
          >
            Save Changes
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
