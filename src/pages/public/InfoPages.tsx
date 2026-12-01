import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldAlert } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3">
        <div className="text-xs font-medium text-[#79577F]">About Uraan</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">
          Supporting women from financial vulnerability to independent livelihoods
        </h1>
        <p className="text-base text-[#34313A]/85 leading-relaxed">
          Across Pakistan, many women remain trapped in difficult or abusive environments simply because
          they lack personal income, marketable skills, safe childcare, or trustworthy local guidance.
          Uraan bridges that gap gently, confidentially, and practically.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2.5">
          <h2 className="font-display text-xl font-semibold text-[#45243D]">Agency & Dignity First</h2>
          <p className="text-sm text-[#34313A]/80 leading-relaxed">
            Uraan never instructs a woman to leave her household, report a family member, or disclose
            abuse to learn a skill. Financial independence creates options—and every woman decides her own timing.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2.5">
          <h2 className="font-display text-xl font-semibold text-[#45243D]">Human Oversight Always</h2>
          <p className="text-sm text-[#34313A]/80 leading-relaxed">
            Artificial intelligence recommends learning paths and answers beginner questions, but real
            human administrators review financial assistance requests, verify NGOs, and process appeals.
          </p>
        </div>
      </div>

      <div className="bg-[#F1EAF3] rounded-xl border border-[#E5DCE7] p-6 sm:p-8 space-y-3">
        <h3 className="text-lg font-semibold text-[#45243D]">Demo Mode Transparency</h3>
        <p className="text-sm text-[#34313A]/85 leading-relaxed">
          This MVP includes clearly labeled sample beneficiary profiles, simulated donor pledges (with
          zero real card collection), and illustrative NGO entries so reviewers can test all 4 roles
          without compromising any real person’s privacy.
        </p>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Safe, minimal-data registration',
      desc: 'Use a discreet display name and general city only. We never ask for CNIC numbers, exact home addresses, or children’s names.',
    },
    {
      num: '02',
      title: 'Flexible needs assessment',
      desc: 'Answer simple questions about your education, existing skills, smartphone/internet access, and available hours. Skip any sensitive section.',
    },
    {
      num: '03',
      title: 'AI-powered personalized empowerment plan',
      desc: 'Gemini combines your goals with verified Uraan courses to suggest realistic home-based businesses, digital tracks, and next steps in English and Urdu.',
    },
    {
      num: '04',
      title: 'Learn to Earn & earn completion certificates',
      desc: 'Study bite-sized bilingual lessons, complete practical exercises and short quizzes, and download Uraan platform certificates.',
    },
    {
      num: '05',
      title: 'Discover opportunities & confidential assistance',
      desc: 'Save flexible work listings, report suspicious ads, apply privately for financial bridge aid, or connect with verified NGO partners.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <div className="text-xs font-medium text-[#79577F]">Platform Journey</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">How Uraan Works</h1>
        <p className="text-base text-[#34313A]/85">
          Every stage is designed to work on a basic Android phone as smoothly as on a desktop computer.
        </p>
      </div>

      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.num} className="bg-white rounded-xl border border-[#E5DCE7] p-6 flex gap-5 items-start">
            <div className="font-mono-tabular text-lg font-semibold text-[#79577F] shrink-0">{s.num}</div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[#45243D]">{s.title}</h2>
              <p className="text-sm text-[#34313A]/80 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2">
        <Link
          to="/register"
          className="inline-flex px-6 py-3 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151]"
        >
          Begin Your Safe Registration
        </Link>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('Partnership / NGO Inquiry');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setStatus(data.confirmation);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        <div className="text-xs font-medium text-[#79577F]">Contact Uraan</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">Reach Out Safely</h1>
        <p className="text-sm sm:text-base text-[#34313A]/80">
          For general inquiries, NGO partnership questions, or feedback. Please avoid sharing private
          home addresses or emergency disclosures in this general form—use our{' '}
          <Link to="/support-resources/emergency" className="underline font-medium text-[#45243D]">
            Emergency Resources page
          </Link>{' '}
          for urgent help.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#E5DCE7] p-6 sm:p-8 space-y-5">
        <div>
          <label className="block text-sm font-medium text-[#45243D] mb-1.5">Preferred Name (Optional)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How we may address you"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#45243D] mb-1.5">Topic</label>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm bg-white focus:outline-none focus:border-[#45243D]"
          >
            <option>Partnership / NGO Inquiry</option>
            <option>Donor & Campaign Question</option>
            <option>Platform Feedback</option>
            <option>Report Technical Issue</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#45243D] mb-1.5">Message</label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
          />
        </div>

        {error && <div className="p-3 rounded-lg bg-red-50 text-red-800 text-xs">{error}</div>}
        {status && (
          <div className="p-3.5 rounded-lg bg-[#A9B8A2]/25 text-[#34313A] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#45243D] shrink-0" />
            <span>{status}</span>
          </div>
        )}

        <button
          type="submit"
          className="px-6 py-2.5 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151]"
        >
          Send Inquiry
        </button>
      </form>
    </div>
  );
}

export function PrivacySafetyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <div className="text-xs font-medium text-[#79577F]">Safety Architecture</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">Privacy & Safety Policy</h1>
        <p className="text-base text-[#34313A]/85">
          Honest transparency about how Uraan protects beneficiary dignity—and what browser tools cannot do.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#45243D] shrink-0 mt-0.5" />
          <div className="space-y-2 text-sm text-[#34313A]/85 leading-relaxed">
            <h2 className="text-lg font-semibold text-[#45243D]">Important Limits of Quick Exit & Digital Privacy</h2>
            <p>
              Clicking <strong>Quick Exit</strong> (or pressing <kbd className="px-1.5 py-0.5 bg-[#F1EAF3] rounded text-xs">Esc</kbd> twice)
              clears your active in-memory session and immediately replaces the current page with a neutral weather site.
              However, <strong>no web application can erase your browser history, downloaded files, Wi-Fi router logs, or spyware/parental monitoring software installed on a shared device.</strong>
            </p>
            <p>
              If you share a device, consider using private/incognito browsing and turning on the{' '}
              <strong>Discreet Tab Title</strong> setting inside Account & Privacy Settings.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#34313A]/85 leading-relaxed">
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2">
          <h3 className="font-semibold text-[#45243D]">1. Data Minimization</h3>
          <p>
            We never request CNIC numbers, exact street addresses, children’s full names, or photos.
            Beneficiaries can register with a discreet alias.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2">
          <h3 className="font-semibold text-[#45243D]">2. Donor & Public Isolation</h3>
          <p>
            Donors only see aggregated funding goals and anonymized impact totals. There is no public
            beneficiary directory, and donors can never view or contact individual applicants.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2">
          <h3 className="font-semibold text-[#45243D]">3. Minimal AI Context</h3>
          <p>
            When generating empowerment plans with Gemini, only non-identifying learning context (skills,
            device type, hours) is sent—never names, emails, or private application text.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2">
          <h3 className="font-semibold text-[#45243D]">4. Discreet Notifications</h3>
          <p>
            In-app updates use neutral phrasing and never mention abuse, shelters, or legal assistance.
            No external SMS or emails are sent unless explicitly opted in and configured.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-2">
        <div className="text-xs font-medium text-[#79577F]">Platform Terms</div>
        <h1 className="font-display text-4xl font-semibold text-[#45243D]">Terms and Conditions</h1>
      </div>
      <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 sm:p-8 space-y-4 text-sm text-[#34313A]/85 leading-relaxed">
        <p>
          <strong>1. Educational & Informational Nature:</strong> Courses, Uraan completion certificates,
          and AI-generated empowerment plans are educational tools only. Certificates represent Uraan
          platform completion and are not government-accredited diplomas.
        </p>
        <p>
          <strong>2. No Guarantees:</strong> Uraan cannot guarantee employment, freelance earnings, or
          approval of financial assistance applications. All financial requests undergo human review.
        </p>
        <p>
          <strong>3. Demo Mode & Simulated Pledges:</strong> In evaluation demo mode, donor pledges are
          simulated workflow records. No real money, bank cards, or payment processing occurs on this MVP.
        </p>
        <p>
          <strong>4. AI Boundaries:</strong> Uraan Assistant is not a substitute for qualified lawyers,
          medical doctors, psychologists, or emergency responders.
        </p>
      </div>
    </div>
  );
}
