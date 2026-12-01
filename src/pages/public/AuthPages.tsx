import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, HandHeart, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { getDashboardHomeForRole, useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/uraan';

export function LoginPage() {
  const { login, demoLogin, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(email, password);
      navigate(getDashboardHomeForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDemo = async (role: UserRole) => {
    setError(null);
    try {
      const user = await demoLogin(role);
      navigate(getDashboardHomeForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login unavailable.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Standard Sign In */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5DCE7] p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#79577F]">Confidential Access</div>
            <h1 className="font-display text-3xl font-semibold text-[#45243D]">Sign In to Uraan</h1>
            <p className="text-sm text-[#34313A]/75">
              Enter your registered email and password, or explore all four roles in Demo Mode.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
              />
            </div>

            {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151] disabled:opacity-50"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E5DCE7] text-sm text-[#34313A]/80 flex items-center justify-between">
            <span>New to Uraan?</span>
            <Link to="/register" className="font-semibold text-[#45243D] hover:underline">
              Create Safe Account →
            </Link>
          </div>
        </div>

        {/* Convenient 1-Click Role Demo Access */}
        <div className="lg:col-span-6 bg-[#F1EAF3] rounded-2xl border border-[#E5DCE7] p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#79577F]">Hackathon & Reviewer Access</div>
            <h2 className="font-display text-2xl font-semibold text-[#45243D]">
              Instant Demo Role Explorer
            </h2>
            <p className="text-xs sm:text-sm text-[#34313A]/85 leading-relaxed">
              Sign in with a fictional demo account to test every dashboard flow. All data shown in
              demo mode is synthetic and isolated from real individuals.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                role: 'beneficiary' as UserRole,
                title: 'Beneficiary / Woman User (Ayesha K.)',
                desc: 'Needs assessment, Gemini empowerment plan, Urdu/English courses, applications & progress.',
                icon: <UserCheck className="w-4 h-4" />,
              },
              {
                role: 'donor' as UserRole,
                title: 'Donor (Tariq Mahmood)',
                desc: 'Browse campaigns, make simulated pledges (no card data), view anonymized impact.',
                icon: <HandHeart className="w-4 h-4" />,
              },
              {
                role: 'ngo' as UserRole,
                title: 'NGO Partner (Roshni Craft Collective)',
                desc: 'Manage verification status, assistance/training programs, and authorized referrals.',
                icon: <Building2 className="w-4 h-4" />,
              },
              {
                role: 'admin' as UserRole,
                title: 'Platform Administrator',
                desc: 'Review applications, verify NGOs, manage courses/opportunities, view audit logs & analytics.',
                icon: <ShieldCheck className="w-4 h-4" />,
              },
            ].map((item) => (
              <button
                key={item.role}
                type="button"
                disabled={loading}
                onClick={() => handleDemo(item.role)}
                className="w-full text-left p-4 rounded-xl bg-white border border-[#E5DCE7] hover:border-[#45243D] transition-colors flex items-start gap-3"
              >
                <span className="p-2 rounded-lg bg-[#F1EAF3] text-[#45243D] shrink-0">{item.icon}</span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#45243D]">{item.title}</div>
                  <div className="text-xs text-[#34313A]/75">{item.desc}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="text-xs text-[#34313A]/75 flex items-center gap-2 pt-1">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Demo credentials are never embedded in production admin deployments.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'beneficiary' | 'donor' | 'ngo'>('beneficiary');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [generalLocation, setGeneralLocation] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationCity, setOrganizationCity] = useState('');
  const [registrationType, setRegistrationType] = useState('Non-Profit / Welfare Trust');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await register({
        displayName,
        email,
        password,
        role,
        language,
        generalLocation,
        ageConfirmed,
        privacyConsent,
        organizationName,
        organizationCity,
        registrationType,
      });
      if (user.role === 'beneficiary') {
        navigate('/dashboard/beneficiary/assessment');
      } else {
        navigate(getDashboardHomeForRole(user.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-[#E5DCE7] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#79577F]">Safe Registration · Minimal Data</div>
          <h1 className="font-display text-3xl font-semibold text-[#45243D]">
            Create Your Uraan Account
          </h1>
          <p className="text-sm text-[#34313A]/80">
            You may use a discreet display name or initials. We never ask for CNIC numbers, exact home
            addresses, children’s names, or photographs.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-[#F1EAF3] rounded-lg">
          {[
            { id: 'beneficiary' as const, label: 'Woman User' },
            { id: 'donor' as const, label: 'Donor' },
            { id: 'ngo' as const, label: 'NGO Partner' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              className={`py-2 px-3 rounded-md text-xs font-medium transition-colors ${
                role === r.id ? 'bg-white text-[#45243D] shadow-xs' : 'text-[#34313A]/75'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#45243D] mb-1.5">
              {role === 'beneficiary' ? 'Preferred or Discreet Display Name' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={role === 'beneficiary' ? 'e.g., Ayesha K. or Amina' : 'Your name'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">
                Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a private password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">Preferred Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'ur')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="ur">Urdu (اردو)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#45243D] mb-1.5">
                General City / Region (Optional)
              </label>
              <input
                type="text"
                value={generalLocation}
                onChange={(e) => setGeneralLocation(e.target.value)}
                placeholder="e.g., Lahore, Karachi, Multan"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm"
              />
            </div>
          </div>

          {role === 'ngo' && (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DCE7] space-y-3">
              <div className="text-xs font-semibold text-[#45243D]">
                Organization Verification Details (Reviewed by Admin before public listing)
              </div>
              <input
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Organization Official Name"
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5DCE7] bg-white text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={organizationCity}
                  onChange={(e) => setOrganizationCity(e.target.value)}
                  placeholder="Primary City"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5DCE7] bg-white text-sm"
                />
                <input
                  type="text"
                  value={registrationType}
                  onChange={(e) => setRegistrationType(e.target.value)}
                  placeholder="Registration Type (e.g., Section 42)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5DCE7] bg-white text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-2 text-sm text-[#34313A]/85">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
                className="mt-1 accent-[#45243D]"
              />
              <span>I confirm that I am 18 years of age or older.</span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-1 accent-[#45243D]"
              />
              <span>
                I consent to the{' '}
                <Link to="/privacy-safety" className="underline font-medium text-[#45243D]">
                  Privacy & Safety Policy
                </Link>{' '}
                and understand how Uraan minimizes personal data.
              </span>
            </label>
          </div>

          {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151] disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
