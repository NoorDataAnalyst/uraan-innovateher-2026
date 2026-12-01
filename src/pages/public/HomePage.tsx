import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Compass,
  HandHeart,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AggregateImpactStats, Course } from '../../types/uraan';

function SafeEditorialImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F1EAF3] text-[#45243D] p-8 text-center ${className}`}
      >
        <Sparkles className="w-8 h-8 mb-3 text-[#79577F]" />
        <div className="font-display text-lg font-semibold">{fallbackTitle}</div>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomePage({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const [stats, setStats] = useState<AggregateImpactStats | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((data) => {
        setStats(data.impactStats || null);
        setCourses((data.courses || []).slice(0, 4));
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* 2. Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium text-[#79577F] tracking-wide">
              Confidential Digital Empowerment · Pakistan
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.12] tracking-tight text-[#45243D]">
              From Survival to Self-Reliance, on your own terms.
            </h1>
            <p className="text-base sm:text-lg text-[#34313A]/85 max-w-xl leading-relaxed">
              Uraan equips women facing financial dependency or difficult household circumstances with
              bilingual skills training, AI-personalized learning plans, safe livelihood pathways, and
              verified support resources—without pressure or public exposure.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151] transition-colors whitespace-nowrap"
              >
                <span>Start Confidentially</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-[#E5DCE7] text-[#45243D] text-sm font-medium hover:bg-[#F1EAF3] transition-colors whitespace-nowrap"
              >
                <span>Explore Demo Roles</span>
              </Link>
            </div>
            <div className="pt-2 text-xs text-[#34313A]/70 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>No CNIC or home address required</span>
              <span aria-hidden="true">·</span>
              <span>Urdu & English lessons</span>
              <span aria-hidden="true">·</span>
              <Link to="/support-resources/emergency" className="underline text-[#45243D] font-medium">
                Emergency Helplines (1043 / 1099)
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E5DCE7] bg-white">
              <SafeEditorialImage
                src="/src/assets/images/hero_uraan_empowerment_1796110587629.jpg"
                alt="Pakistani woman entrepreneur working calmly at a sunlit studio desk"
                fallbackTitle="Uraan Empowerment Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column overview strip below hero split */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 border-t border-b border-[#E5DCE7] py-6">
          <div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#45243D]">
              {stats?.activeLearningPrograms ?? 10}
            </div>
            <div className="text-xs sm:text-sm text-[#34313A]/75 mt-1">
              Bilingual Skill Courses · Free Access
            </div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#45243D]">
              {stats?.opportunitiesPublished ?? 10}
            </div>
            <div className="text-xs sm:text-sm text-[#34313A]/75 mt-1">
              Income & Work Pathways · Demo Data
            </div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#45243D]">
              {stats?.verifiedOrganizations ?? 2}
            </div>
            <div className="text-xs sm:text-sm text-[#34313A]/75 mt-1">
              Verified Partner NGOs · Screened
            </div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#45243D]">
              4 Roles
            </div>
            <div className="text-xs sm:text-sm text-[#34313A]/75 mt-1">
              Beneficiary · Donor · NGO · Admin
            </div>
          </div>
        </div>
      </section>

      {/* 3. Clear Mission Statement */}
      <section className="bg-white border-y border-[#E5DCE7] py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <div className="text-xs font-medium text-[#79577F]">Our Mission & Core Philosophy</div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#45243D] mx-auto max-w-3xl">
            Dignity, personal agency, and informed choice come before everything else.
          </h2>
          <p className="text-base sm:text-lg text-[#34313A]/85 max-w-3xl mx-auto leading-relaxed">
            Uraan never pressures a woman to leave her household, disclose abuse, or take a predetermined
            path. Whether you are seeking remote skills, a small home-based business, confidential
            financial assistance, or verified legal guidance, you remain in complete control of your pace.
          </p>
        </div>
      </section>

      {/* 4. How Uraan Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-[#79577F]">Step-by-Step Pathway</div>
            <h2 className="font-display text-3xl font-semibold text-[#45243D]">How Uraan Works</h2>
          </div>
          <Link
            to="/how-it-works"
            className="text-sm font-medium text-[#45243D] hover:underline whitespace-nowrap"
          >
            Read full guide →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: '01. Safe Onboarding',
              title: 'Create a private space',
              body: 'Register with a discreet display name and general city only. No CNIC, exact address, or photographs requested.',
            },
            {
              num: '02. Needs Guide',
              title: 'Share what fits your routine',
              body: 'Tell us your existing skills, daily free hours, and device access. Skip any sensitive question at any step.',
            },
            {
              num: '03. AI Empowerment Plan',
              title: 'Receive a realistic roadmap',
              body: 'Gemini generates a tailored English and Urdu learning and home-enterprise plan anchored in real Uraan courses.',
            },
            {
              num: '04. Skills & Livelihood',
              title: 'Learn, apply, and grow safely',
              body: 'Complete beginner lessons, explore scam-screened opportunities, or submit human-reviewed assistance requests.',
            },
          ].map((step) => (
            <div key={step.num} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
              <div className="text-xs font-semibold text-[#79577F]">{step.num}</div>
              <h3 className="text-lg font-semibold text-[#45243D]">{step.title}</h3>
              <p className="text-sm text-[#34313A]/80 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Five Core Service Areas (Asymmetric Bento Grid) */}
      <section className="bg-[#F1EAF3]/60 border-y border-[#E5DCE7] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl space-y-2 mb-10">
            <div className="text-xs font-medium text-[#79577F]">Five Core Pillars</div>
            <h2 className="font-display text-3xl font-semibold text-[#45243D]">
              Connected support designed around real household constraints
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-xl border border-[#E5DCE7] p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#79577F]">
                  <Compass className="w-4 h-4" />
                  <span>01. AI-Personalized Empowerment Engine</span>
                </div>
                <h3 className="text-xl font-semibold text-[#45243D]">
                  Practical pathways built for your hours, device, and existing talents
                </h3>
                <p className="text-sm text-[#34313A]/80 max-w-2xl leading-relaxed">
                  Whether you have a smartphone for two hours a day or prior tailoring experience, Uraan
                  translates your circumstances into clear beginner steps in English and Urdu—without
                  inventing fake grants or promising unrealistic outcomes.
                </p>
              </div>
              <div>
                <Link to="/register" className="text-sm font-medium text-[#45243D] hover:underline">
                  Complete your Needs Assessment →
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#79577F]">
                  <HandHeart className="w-4 h-4" />
                  <span>02. Confidential Financial Bridge</span>
                </div>
                <h3 className="text-xl font-semibold text-[#45243D]">Human-reviewed assistance</h3>
                <p className="text-sm text-[#34313A]/80 leading-relaxed">
                  Apply privately for equipment kits, connectivity, or urgent bridge aid. Donors fund
                  campaigns without ever seeing beneficiary identities.
                </p>
              </div>
              <Link to="/assistance" className="text-sm font-medium text-[#45243D] hover:underline">
                View assistance campaigns →
              </Link>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#79577F]">
                  <BookOpen className="w-4 h-4" />
                  <span>03. Learn to Earn Academy</span>
                </div>
                <h3 className="text-xl font-semibold text-[#45243D]">Digital, craft & business skills</h3>
                <p className="text-sm text-[#34313A]/80 leading-relaxed">
                  10+ mobile-friendly courses in Excel, Canva, tailoring, embroidery, home baking, and
                  WhatsApp selling with Urdu lesson support.
                </p>
              </div>
              <Link to="/learn-to-earn" className="text-sm font-medium text-[#45243D] hover:underline">
                Browse all courses →
              </Link>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#79577F]">
                  <Briefcase className="w-4 h-4" />
                  <span>04. Livelihood Marketplace</span>
                </div>
                <h3 className="text-xl font-semibold text-[#45243D]">Remote & home-based work</h3>
                <p className="text-sm text-[#34313A]/80 leading-relaxed">
                  Explore work-from-home, freelancing, and craft partnerships paired with scam-awareness
                  protection and zero job fees.
                </p>
              </div>
              <Link to="/opportunities" className="text-sm font-medium text-[#45243D] hover:underline">
                Find opportunities →
              </Link>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DCE7] p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#79577F]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>05. Verified Support Directory</span>
                </div>
                <h3 className="text-xl font-semibold text-[#45243D]">Legal, protection & care</h3>
                <p className="text-sm text-[#34313A]/80 leading-relaxed">
                  Access official Pakistan emergency helplines (1043, 1099, 15) and administrator-verified
                  support organizations.
                </p>
              </div>
              <Link to="/support-resources" className="text-sm font-medium text-[#45243D] hover:underline">
                Explore support directory →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Learn to Earn Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden border border-[#E5DCE7] aspect-[4/3] bg-white">
              <SafeEditorialImage
                src="/src/assets/images/learn_digital_skills_1796110587120.jpg"
                alt="Woman learning digital skills on a laptop"
                fallbackTitle="Digital Skills"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl overflow-hidden border border-[#E5DCE7] aspect-[4/3] bg-white">
              <SafeEditorialImage
                src="/src/assets/images/vocational_craft_studio_1796110587122.jpg"
                alt="Pakistani hand embroidery threads and tailoring shears"
                fallbackTitle="Vocational Craft"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs font-medium text-[#79577F]">Learn to Earn · English & اردو</div>
            <h2 className="font-display text-3xl font-semibold text-[#45243D]">
              Practical lessons designed for beginners, playable from any smartphone
            </h2>
            <p className="text-sm sm:text-base text-[#34313A]/85 leading-relaxed">
              Every course pairs clear English instruction with Urdu explanations, practical exercises,
              short quizzes, and an Uraan platform completion certificate.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  to="/learn-to-earn"
                  className="p-4 rounded-xl bg-white border border-[#E5DCE7] hover:border-[#79577F] transition-colors space-y-1"
                >
                  <div className="text-xs text-[#79577F]">
                    {course.category} · {course.difficulty}
                  </div>
                  <div className="text-sm font-semibold text-[#45243D]">{course.title}</div>
                  <div className="text-xs text-[#34313A]/70">{course.estimatedDuration}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. AI Empowerment Section */}
      <section className="bg-[#45243D] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-medium text-[#F1EAF3]/80">Uraan Assistant & Empowerment Engine</div>
            <h2 className="font-display text-3xl font-semibold text-white">
              Respectful AI guidance in simple English and Urdu
            </h2>
            <p className="text-sm sm:text-base text-[#F1EAF3]/90 leading-relaxed max-w-2xl">
              Ask Uraan Assistant how freelancing works, how to price homemade products, or how to write
              an introductory message. Strict ethical guardrails ensure AI never makes legal, medical,
              or assistance-eligibility decisions on your behalf.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="px-6 py-3 rounded-lg bg-white text-[#45243D] text-sm font-semibold hover:bg-[#F1EAF3] transition-colors whitespace-nowrap"
            >
              Open Uraan Assistant
            </button>
            <Link
              to="/login"
              className="px-6 py-3 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Try AI Plan Demo
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Support & Partnership Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E5DCE7] bg-white min-h-[280px]">
            <SafeEditorialImage
              src="/src/assets/images/community_mentorship_circle_1796110586858.jpg"
              alt="Pakistani women collaborating around a learning table"
              fallbackTitle="Community & NGO Partners"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <div className="text-xs font-medium text-[#79577F]">Partners & Community Accountability</div>
            <h2 className="font-display text-3xl font-semibold text-[#45243D]">
              Verified NGOs, isolated donor support, and transparent oversight
            </h2>
            <p className="text-sm sm:text-base text-[#34313A]/85 leading-relaxed">
              Partner organizations must pass administrator verification before appearing publicly. Donors
              support aggregated assistance campaigns through a simulated pledge workflow without ever
              viewing beneficiary identities, applications, or private circumstances.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/partners"
                className="px-5 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm font-medium text-[#45243D] hover:bg-[#F1EAF3]"
              >
                View Verified Partners
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-lg bg-[#A9B8A2]/30 text-sm font-medium text-[#34313A] hover:bg-[#A9B8A2]/50"
              >
                Register an Organization or Donor
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Final Call to Action */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-2xl bg-white border border-[#E5DCE7] p-8 sm:p-12 text-center space-y-5">
          <h2 className="font-display text-3xl font-semibold text-[#45243D]">
            Explore every role in the Uraan platform
          </h2>
          <p className="text-sm sm:text-base text-[#34313A]/80 max-w-2xl mx-auto">
            Create your own confidential account or test the complete Beneficiary, Donor, NGO, and
            Administrator dashboards using our instant Demo Mode access.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              to="/login"
              className="px-6 py-3 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151]"
            >
              Launch Demo Access
            </Link>
            <Link
              to="/privacy-safety"
              className="px-6 py-3 rounded-lg border border-[#E5DCE7] text-[#45243D] text-sm font-medium hover:bg-[#FAF7F2]"
            >
              Read Privacy & Safety Policy
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
