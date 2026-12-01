import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  HandHeart,
  Inbox,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { DashboardShell, type SidebarItem } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import type { Organization, OrganizationProgram } from '../../types/uraan';

export function NgoDashboard({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const { apiFetch } = useAuth();
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await apiFetch<{ organization: Organization | null }>('/api/ngo/workspace');
      setOrg(res.organization);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const items: SidebarItem[] = [
    { label: 'Organization Overview', to: '/dashboard/ngo', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Organization Profile', to: '/dashboard/ngo/profile', icon: <Building2 className="w-4 h-4" /> },
    { label: 'Verification Status', to: '/dashboard/ngo/verification', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Assistance Programs', to: '/dashboard/ngo/assistance', icon: <HandHeart className="w-4 h-4" /> },
    { label: 'Training Programs', to: '/dashboard/ngo/training', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Service Listings', to: '/dashboard/ngo/services', icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: 'Referral Management', to: '/dashboard/ngo/referrals', icon: <Inbox className="w-4 h-4" /> },
  ];

  return (
    <DashboardShell roleTitle="NGO Partner" items={items} onOpenAssistant={onOpenAssistant}>
      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-[#E5DCE7] text-sm">Loading organization...</div>
      ) : !org ? (
        <div className="p-8 bg-white rounded-xl border border-[#E5DCE7] text-sm">No organization linked.</div>
      ) : (
        <Routes>
          <Route index element={<NgoOverview org={org} />} />
          <Route
            path="profile"
            element={
              <NgoProfileEditor
                org={org}
                onSave={async (payload) => {
                  const res = await apiFetch<{ organization: Organization }>('/api/ngo/organization', {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                  });
                  setOrg(res.organization);
                }}
              />
            }
          />
          <Route path="verification" element={<NgoVerificationView org={org} />} />
          <Route
            path="assistance"
            element={
              <NgoProgramManager
                org={org}
                programType="Assistance"
                title="Assistance Programs"
                onAdd={async (payload) => {
                  const res = await apiFetch<{ organization: Organization }>('/api/ngo/programs', {
                    method: 'POST',
                    body: JSON.stringify({ ...payload, type: 'Assistance' }),
                  });
                  setOrg(res.organization);
                }}
                onToggle={async (progId, availability) => {
                  const res = await apiFetch<{ organization: Organization }>(`/api/ngo/programs/${progId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ availability }),
                  });
                  setOrg(res.organization);
                }}
              />
            }
          />
          <Route
            path="training"
            element={
              <NgoProgramManager
                org={org}
                programType="Training"
                title="Training Programs"
                onAdd={async (payload) => {
                  const res = await apiFetch<{ organization: Organization }>('/api/ngo/programs', {
                    method: 'POST',
                    body: JSON.stringify({ ...payload, type: 'Training' }),
                  });
                  setOrg(res.organization);
                }}
                onToggle={async (progId, availability) => {
                  const res = await apiFetch<{ organization: Organization }>(`/api/ngo/programs/${progId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ availability }),
                  });
                  setOrg(res.organization);
                }}
              />
            }
          />
          <Route
            path="services"
            element={
              <NgoProgramManager
                org={org}
                programType="Service"
                title="Service Listings"
                onAdd={async (payload) => {
                  const res = await apiFetch<{ organization: Organization }>('/api/ngo/programs', {
                    method: 'POST',
                    body: JSON.stringify({ ...payload, type: 'Service' }),
                  });
                  setOrg(res.organization);
                }}
                onToggle={async (progId, availability) => {
                  const res = await apiFetch<{ organization: Organization }>(`/api/ngo/programs/${progId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ availability }),
                  });
                  setOrg(res.organization);
                }}
              />
            }
          />
          <Route
            path="referrals"
            element={
              <NgoReferralsView
                org={org}
                onUpdate={async (refId, status, notes) => {
                  const res = await apiFetch<{ organization: Organization }>(`/api/ngo/referrals/${refId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status, notes }),
                  });
                  setOrg(res.organization);
                }}
              />
            }
          />
        </Routes>
      )}
    </DashboardShell>
  );
}

function NgoOverview({ org }: { org: Organization }) {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs text-[#79577F]">
          Verification: <strong>{org.verificationStatus}</strong> · {org.city}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#45243D] mt-1">
          {org.name}
        </h1>
      </div>

      {org.verificationStatus !== 'Verified' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
          Your organization is currently <strong>{org.verificationStatus}</strong>. Unapproved
          organizations remain hidden from the public Verified Partners directory until an administrator
          completes review.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Verification Status</div>
          <div className="text-lg font-semibold text-[#45243D] mt-1">{org.verificationStatus}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Published Programs</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {org.programs.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-5">
          <div className="text-xs text-[#34313A]/70">Authorized Referrals</div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#45243D] mt-1">
            {org.referrals.length}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2">
        <h2 className="text-base font-semibold text-[#45243D]">Mission & Focus Areas</h2>
        <p className="text-sm text-[#34313A]/85">{org.description}</p>
        <div className="text-xs text-[#79577F] pt-1">{org.focusAreas.join(' · ')}</div>
      </div>
    </div>
  );
}

function NgoProfileEditor({
  org,
  onSave,
}: {
  org: Organization;
  onSave: (p: Partial<Organization>) => Promise<void>;
}) {
  const [name, setName] = useState(org.name);
  const [city, setCity] = useState(org.city);
  const [registrationType, setRegistrationType] = useState(org.registrationType);
  const [description, setDescription] = useState(org.description);
  const [contactEmail, setContactEmail] = useState(org.contactEmail);
  const [contactPhone, setContactPhone] = useState(org.contactPhone);
  const [website, setWebsite] = useState(org.website || '');
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Organization Profile</h1>
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Organization Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Registration Type</label>
            <input
              type="text"
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Contact Email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#45243D] mb-1">Contact Phone / Desk</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#45243D] mb-1">Official Website (Optional)</label>
          <input
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={async () => {
              await onSave({ name, city, registrationType, description, contactEmail, contactPhone, website });
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            }}
            className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
          >
            Update Profile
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

function NgoVerificationView({ org }: { org: Organization }) {
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="font-display text-2xl font-semibold text-[#45243D]">Verification Status</h1>
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
        <div className="text-xs text-[#79577F]">Current Status</div>
        <div className="text-xl font-semibold text-[#45243D]">{org.verificationStatus}</div>
        <p className="text-sm text-[#34313A]/80">
          {org.verificationNotes || 'Administrator verification ensures only legitimate, safe support organizations appear publicly.'}
        </p>
      </div>
    </div>
  );
}

function NgoProgramManager({
  org,
  programType,
  title,
  onAdd,
  onToggle,
}: {
  org: Organization;
  programType: 'Assistance' | 'Training' | 'Service';
  title: string;
  onAdd: (p: { title: string; description: string; generalLocation: string }) => Promise<void>;
  onToggle: (progId: string, availability: OrganizationProgram['availability']) => Promise<void>;
}) {
  const [progTitle, setProgTitle] = useState('');
  const [description, setDescription] = useState('');
  const [generalLocation, setGeneralLocation] = useState(org.city);

  const filtered = org.programs.filter((p) => p.type === programType);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">{title}</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Publish and update program availability. Public visibility requires Verified organization status.
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!progTitle.trim() || !description.trim()) return;
          await onAdd({ title: progTitle, description, generalLocation });
          setProgTitle('');
          setDescription('');
        }}
        className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4"
      >
        <div className="text-sm font-semibold text-[#45243D]">Add New {programType} Listing</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={progTitle}
            onChange={(e) => setProgTitle(e.target.value)}
            placeholder="Program Title"
            className="px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
          <input
            type="text"
            value={generalLocation}
            onChange={(e) => setGeneralLocation(e.target.value)}
            placeholder="General City / Online"
            className="px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
          />
        </div>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe eligibility, schedule, and how women benefit..."
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
        >
          Add Listing
        </button>
      </form>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 text-sm text-[#34313A]/75">
            No {programType.toLowerCase()} listings added yet.
          </div>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#E5DCE7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-[#79577F]">{p.generalLocation} · Updated {p.updatedAt.slice(0, 10)}</div>
                <div className="text-base font-semibold text-[#45243D]">{p.title}</div>
                <p className="text-sm text-[#34313A]/80">{p.description}</p>
              </div>
              <select
                value={p.availability}
                onChange={(e) => onToggle(p.id, e.target.value as OrganizationProgram['availability'])}
                className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium bg-white shrink-0"
              >
                <option value="Open">Open</option>
                <option value="Waitlist">Waitlist</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function NgoReferralsView({
  org,
  onUpdate,
}: {
  org: Organization;
  onUpdate: (refId: string, status: 'Pending' | 'Accepted' | 'In Progress' | 'Completed', notes: string) => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Authorized Referrals</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Referrals use anonymized reference codes until a beneficiary directly initiates contact.
        </p>
      </div>

      {org.referrals.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center text-sm text-[#34313A]/75">
          No authorized referrals assigned yet.
        </div>
      ) : (
        <div className="space-y-4">
          {org.referrals.map((r) => (
            <div key={r.id} className="bg-white rounded-xl border border-[#E5DCE7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono-tabular text-xs text-[#79577F]">
                  {r.referenceCode} · {r.serviceCategory} · {r.generalCity} · {r.urgency}
                </div>
                <p className="text-sm text-[#34313A]">{r.notes}</p>
              </div>
              <select
                value={r.status}
                onChange={(e) =>
                  onUpdate(
                    r.id,
                    e.target.value as 'Pending' | 'Accepted' | 'In Progress' | 'Completed',
                    r.notes
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium bg-white shrink-0"
              >
                <option value="Pending">Pending</option>
                <option value="Accepted">Accepted</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
