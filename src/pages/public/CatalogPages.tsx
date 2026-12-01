import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  Campaign,
  Course,
  Opportunity,
  Organization,
  SupportResource,
} from '../../types/uraan';
import { getDashboardHomeForRole, useAuth } from '../../context/AuthContext';

export function PublicCoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showUrdu, setShowUrdu] = useState(false);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) => setCourses(d.courses || []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(
    () => (category === 'All' ? courses : courses.filter((c) => c.category === category)),
    [courses, category]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#79577F]">Learn to Earn · Bilingual Curriculum</div>
          <h1 className="font-display text-4xl font-semibold text-[#45243D]">
            Free Skills Development Courses
          </h1>
          <p className="text-sm sm:text-base text-[#34313A]/80">
            Mobile-friendly digital, vocational, and entrepreneurship courses in simple English and Urdu.
            Earn Uraan platform completion certificates as you finish lessons and quizzes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUrdu(!showUrdu)}
          className="px-4 py-2 rounded-lg border border-[#E5DCE7] bg-white text-xs font-medium text-[#45243D] hover:bg-[#F1EAF3] self-start md:self-auto"
        >
          {showUrdu ? 'Show English Titles' : 'اردو عنوانات دیکھیں'}
        </button>
      </div>

      {/* Category segmented filter */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F1EAF3] rounded-lg w-fit">
        {['All', 'Digital Skills', 'Vocational Skills', 'Entrepreneurship'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-[#45243D] shadow-xs'
                : 'text-[#34313A]/75 hover:text-[#45243D]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((course) => (
          <div
            key={course.id}
            className="bg-white rounded-xl border border-[#E5DCE7] p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-2.5">
              <div className="text-xs text-[#79577F]">
                {course.category} · {course.difficulty} · {course.estimatedDuration}
              </div>
              <h2 className={`text-lg font-semibold text-[#45243D] ${showUrdu ? 'font-urdu text-xl' : ''}`}>
                {showUrdu ? course.titleUr : course.title}
              </h2>
              <p className={`text-sm text-[#34313A]/80 leading-relaxed ${showUrdu ? 'font-urdu' : ''}`}>
                {showUrdu ? course.descriptionUr : course.description}
              </p>
            </div>

            <div className="pt-4 border-t border-[#E5DCE7] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedCourse(course)}
                className="text-xs font-semibold text-[#45243D] hover:underline"
              >
                Preview Lesson & Syllabus
              </button>
              <Link
                to={user ? `${getDashboardHomeForRole(user.role)}/learn` : '/register'}
                className="px-3.5 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151] whitespace-nowrap"
              >
                {user ? 'Open in Dashboard' : 'Enroll Free'}
              </Link>
            </div>
          </div>
        ))}
      </div>

      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DCE7] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#79577F]">
                  {selectedCourse.category} · {selectedCourse.estimatedDuration}
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#45243D] mt-1">
                  {selectedCourse.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="p-1.5 rounded-lg hover:bg-[#F1EAF3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#45243D]">Learning Objectives</div>
              <ul className="list-disc pl-5 text-sm text-[#34313A]/85 space-y-1">
                {selectedCourse.learningObjectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>

            {selectedCourse.modules[0]?.lessons[0] && (
              <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E5DCE7] space-y-3">
                <div className="text-xs font-semibold text-[#79577F]">
                  Sample Lesson: {selectedCourse.modules[0].lessons[0].title}
                </div>
                <p className="text-sm text-[#34313A] leading-relaxed">
                  {selectedCourse.modules[0].lessons[0].contentEn}
                </p>
                <p className="font-urdu text-sm text-[#45243D] pt-2 border-t border-[#E5DCE7]">
                  {selectedCourse.modules[0].lessons[0].contentUr}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-[#34313A]/70">
                Includes Uraan platform completion certificate (non-accredited).
              </div>
              <Link
                to={user ? `${getDashboardHomeForRole(user.role)}/learn` : '/login'}
                className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium"
              >
                {user ? 'Go to Course Player' : 'Sign In to Enroll'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PublicOpportunitiesPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) => setOpportunities(d.opportunities || []))
      .catch(() => {});
  }, []);

  const locations = useMemo(
    () => ['All', ...Array.from(new Set(opportunities.map((o) => o.location)))],
    [opportunities]
  );

  const filtered = useMemo(() => {
    return opportunities.filter((o) => {
      const matchesCat = category === 'All' || o.category === category;
      const matchesLoc = locationFilter === 'All' || o.location === locationFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return matchesCat && matchesLoc && matchesQuery;
    });
  }, [opportunities, category, locationFilter, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 max-w-3xl">
        <div className="text-xs font-medium text-[#79577F]">Livelihood Marketplace · Always Free</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">
          Employment & Income Opportunities
        </h1>
        <p className="text-sm sm:text-base text-[#34313A]/80">
          Remote jobs, home-based craft collectives, freelancing pathways, and small-business models.
          Sample listings below are clearly marked as <strong>DEMO DATA</strong>.
        </p>
      </div>

      {/* Scam Awareness Banner */}
      <div className="bg-[#F1EAF3] rounded-xl border border-[#E5DCE7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#45243D] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#34313A]/90">
            <strong className="text-[#45243D]">Scam Awareness Protection:</strong> Never pay
            registration fees, security deposits, or share CNIC photos to access a job. Uraan never
            charges beneficiaries to view or apply for listings.
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-[#79577F] absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by role or skill (e.g., sewing, Excel, Canva)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm"
        >
          {[
            'All',
            'Remote Jobs',
            'Freelancing',
            'Part-Time Jobs',
            'Work From Home',
            'Internships',
            'Vocational Work',
            'Small Business',
          ].map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm"
        >
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc === 'All' ? 'All Locations' : loc}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((opp) => (
          <div key={opp.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs text-[#79577F]">
                {opp.category} · {opp.workType} · {opp.location}
                {opp.isDemoData ? ' · DEMO DATA' : ''}
              </div>
              <h2 className="text-lg font-semibold text-[#45243D]">{opp.title}</h2>
              <div className="text-xs font-medium text-[#34313A]/75">
                {opp.employer} · {opp.verificationStatus}
              </div>
            </div>
            <p className="text-sm text-[#34313A]/85 leading-relaxed">{opp.description}</p>
            <div className="text-xs text-[#34313A]/75">
              Skills: {opp.requiredSkills.join(' · ')} · {opp.compensationInfo}
            </div>
            <div className="pt-3 border-t border-[#E5DCE7] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedOpp(opp)}
                className="text-xs font-semibold text-[#45243D] hover:underline"
              >
                View Application Instructions
              </button>
              <Link
                to={user ? `${getDashboardHomeForRole(user.role)}/opportunities` : '/login'}
                className="text-xs font-medium text-[#79577F] hover:text-[#45243D]"
              >
                {user ? 'Save in Workspace →' : 'Sign in to Save →'}
              </Link>
            </div>
          </div>
        ))}
      </div>

      {selectedOpp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DCE7] max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#79577F]">
                  {selectedOpp.verificationStatus} {selectedOpp.isDemoData ? '· DEMO DATA' : ''}
                </div>
                <h3 className="font-display text-xl font-semibold text-[#45243D] mt-1">
                  {selectedOpp.title}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedOpp(null)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#34313A]/85">{selectedOpp.description}</p>
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DCE7] text-sm space-y-1">
              <div className="font-semibold text-[#45243D] text-xs">How to Apply</div>
              <p className="text-[#34313A]/85">{selectedOpp.applicationInstructions}</p>
            </div>
            <div className="text-xs text-[#34313A]/70">
              Compensation info: {selectedOpp.compensationInfo}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PublicAssistancePage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) => setCampaigns(d.campaigns || []))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <div className="text-xs font-medium text-[#79577F]">Confidential Assistance & Donor Isolation</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">
          Financial Assistance Campaigns
        </h1>
        <p className="text-sm sm:text-base text-[#34313A]/85 leading-relaxed">
          Women apply privately for toolkits, connectivity, or short-term household stability grants,
          reviewed by human administrators. Donors support aggregated campaigns through a{' '}
          <strong>simulated demo pledge workflow</strong> without collecting payment cards or exposing
          any beneficiary identity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {campaigns.map((camp) => {
          const pct = Math.min(100, Math.round((camp.pledgedPKR / camp.goalPKR) * 100));
          return (
            <div key={camp.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
              <div className="space-y-1">
                <div className="text-xs text-[#79577F]">
                  {camp.category} · {camp.isDemoData ? 'Simulated Demo Campaign' : 'Active'}
                </div>
                <h2 className="text-lg font-semibold text-[#45243D]">{camp.title}</h2>
              </div>
              <p className="text-sm text-[#34313A]/80">{camp.description}</p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono-tabular text-[#34313A]">
                  <span>Pledged (Simulated): PKR {camp.pledgedPKR.toLocaleString()}</span>
                  <span>Goal: PKR {camp.goalPKR.toLocaleString()} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-[#F1EAF3] overflow-hidden">
                  <div className="h-full bg-[#45243D]" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium"
                >
                  Apply Privately (Beneficiary)
                </Link>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg border border-[#E5DCE7] text-[#45243D] text-xs font-medium"
                >
                  Make Simulated Pledge (Donor)
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SupportResourcesPage() {
  const [resources, setResources] = useState<SupportResource[]>([]);
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) => setResources(d.supportResources || []))
      .catch(() => {});
  }, []);

  const categories = [
    'All',
    "Women's Protection",
    'Legal Aid',
    'Domestic Violence Support',
    'Emergency Assistance',
    'Shelters',
    'Psychological Counselling',
    'Healthcare',
    'Vocational Training',
    'Childcare Assistance',
  ];

  const filtered = resources.filter((r) => {
    const matchesCat = category === 'All' || r.category === category;
    const matchesLoc =
      !location.trim() || r.generalLocation.toLowerCase().includes(location.trim().toLowerCase());
    return matchesCat && matchesLoc;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-medium text-[#79577F]">Support Directory</div>
          <h1 className="font-display text-4xl font-semibold text-[#45243D]">
            Verified Helplines & Support Resources
          </h1>
          <p className="text-sm sm:text-base text-[#34313A]/80">
            Official Pakistan public helplines are clearly labeled separately from illustrative sample
            entries used for demo evaluation.
          </p>
        </div>
        <Link
          to="/support-resources/emergency"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-semibold whitespace-nowrap self-start"
        >
          <PhoneCall className="w-4 h-4" />
          <span>Emergency Helplines Page</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Support Categories' : c}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Filter by city or province (e.g., Punjab, Karachi)..."
          className="md:col-span-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((res) => (
          <div key={res.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
            <div className="text-xs font-medium text-[#79577F]">
              {res.category} · {res.verificationStatus}
            </div>
            <h2 className="text-lg font-semibold text-[#45243D]">{res.name}</h2>
            <p className="text-sm text-[#34313A]/85 leading-relaxed">{res.description}</p>
            <div className="text-xs text-[#34313A]/75">
              Location: {res.generalLocation} · Availability: {res.availabilityInfo}
            </div>
            <div className="pt-3 border-t border-[#E5DCE7] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#45243D]">{res.contactDetails}</span>
              {res.officialWebsite && (
                <a
                  href={res.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#79577F] hover:text-[#45243D] underline"
                >
                  <span>Official Site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmergencyResourcesPage() {
  const [resources, setResources] = useState<SupportResource[]>([]);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) =>
        setResources((d.supportResources || []).filter((r: SupportResource) => r.isEmergency))
      )
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white rounded-2xl border border-[#E5DCE7] p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#45243D]">
          <ShieldAlert className="w-4 h-4" />
          <span>Immediate Safety & Human Support</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#45243D]">
          Verified Emergency Helplines in Pakistan
        </h1>
        <p className="text-sm sm:text-base text-[#34313A]/85 leading-relaxed">
          If you or your children are in immediate danger, please prioritize your physical safety
          first and contact trained human emergency services. Uraan is a digital platform and does not
          dispatch emergency responders directly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {resources.map((item) => (
          <div key={item.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
            <div className="text-xs font-medium text-[#79577F]">
              {item.verificationStatus} · {item.generalLocation}
            </div>
            <h2 className="text-lg font-semibold text-[#45243D]">{item.name}</h2>
            <p className="text-sm text-[#34313A]/80">{item.description}</p>
            <div className="pt-2 text-base font-mono-tabular font-semibold text-[#45243D]">
              {item.contactDetails}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#F1EAF3] rounded-xl border border-[#E5DCE7] p-6 text-sm text-[#34313A] space-y-2">
        <div className="font-semibold text-[#45243D]">Discreet Device Safety Note</div>
        <p>
          You can press the <strong>Quick Exit</strong> button or tap <kbd className="px-1.5 py-0.5 bg-white rounded text-xs">Esc</kbd> twice
          at any time to leave Uraan immediately. Remember to clear your browser history if using a
          shared phone or computer.
        </p>
      </div>
    </div>
  );
}

export function PartnersPage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((d) => setOrgs(d.verifiedOrganizations || []))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#79577F]">Admin-Screened Organizations</div>
          <h1 className="font-display text-4xl font-semibold text-[#45243D]">
            Verified NGO & Partner Organizations
          </h1>
          <p className="text-sm sm:text-base text-[#34313A]/80">
            Only organizations verified by a Uraan administrator appear on this page. Organizations
            pending verification remain hidden from public listings.
          </p>
        </div>
        <Link
          to="/register"
          className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium self-start"
        >
          Register an Organization
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {orgs.map((org) => (
          <div key={org.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
            <div className="space-y-1">
              <div className="text-xs text-[#79577F]">
                Verified Partner · {org.city} {org.isDemoData ? '· Demo Entry' : ''}
              </div>
              <h2 className="text-xl font-semibold text-[#45243D]">{org.name}</h2>
            </div>
            <p className="text-sm text-[#34313A]/85 leading-relaxed">{org.description}</p>
            <div className="text-xs text-[#34313A]/75">
              Focus Areas: {org.focusAreas.join(' · ')}
            </div>
            {org.programs.length > 0 && (
              <div className="pt-3 border-t border-[#E5DCE7] space-y-2">
                <div className="text-xs font-semibold text-[#45243D]">Published Programs</div>
                {org.programs.map((p) => (
                  <div key={p.id} className="text-xs text-[#34313A]/85 flex justify-between gap-2">
                    <span>
                      {p.title} ({p.type})
                    </span>
                    <span className="font-medium text-[#79577F]">{p.availability}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
