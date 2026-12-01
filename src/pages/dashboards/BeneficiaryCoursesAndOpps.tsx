import React, { useMemo, useState } from 'react';
import { Award, Bookmark, CheckCircle2, Flag, Search, ShieldCheck, X } from 'lucide-react';
import type {
  Course,
  Enrollment,
  Opportunity,
  SavedOpportunity,
  SupportResource,
} from '../../types/uraan';

export function BeneficiaryLearnView({
  courses,
  enrollments,
  userName,
  onEnroll,
  onCompleteLesson,
  onSubmitQuiz,
}: {
  courses: Course[];
  enrollments: Enrollment[];
  userName: string;
  onEnroll: (courseId: string) => Promise<void>;
  onCompleteLesson: (courseId: string, lessonId: string) => Promise<void>;
  onSubmitQuiz: (courseId: string, answers: Record<string, number>) => Promise<{ score: number; passed: boolean }>;
}) {
  const [category, setCategory] = useState('All');
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [lessonLang, setLessonLang] = useState<'en' | 'ur'>('en');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [certificateCourse, setCertificateCourse] = useState<{ course: Course; enr: Enrollment } | null>(null);

  const filtered = useMemo(
    () => (category === 'All' ? courses : courses.filter((c) => c.category === category)),
    [courses, category]
  );

  const activeCourse = courses.find((c) => c.id === activeCourseId) || null;
  const activeEnrollment = activeCourse
    ? enrollments.find((e) => e.courseId === activeCourse.id) || null
    : null;

  const getCourseProgress = (course: Course, enr?: Enrollment) => {
    if (!enr) return 0;
    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0) || 1;
    return Math.min(100, Math.round((enr.completedLessonIds.length / totalLessons) * 100));
  };

  if (activeCourse) {
    const progress = getCourseProgress(activeCourse, activeEnrollment || undefined);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveCourseId(null);
              setQuizFeedback(null);
            }}
            className="text-sm font-medium text-[#45243D] hover:underline"
          >
            ← Back to All Courses
          </button>

          <div className="flex items-center gap-2">
            <div className="flex bg-[#F1EAF3] rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLessonLang('en')}
                className={`px-3 py-1.5 rounded-md font-medium ${
                  lessonLang === 'en' ? 'bg-white text-[#45243D]' : 'text-[#34313A]/75'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLessonLang('ur')}
                className={`px-3 py-1.5 rounded-md font-medium ${
                  lessonLang === 'ur' ? 'bg-white text-[#45243D]' : 'text-[#34313A]/75'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#79577F]">
                {activeCourse.category} · {activeCourse.difficulty} · {activeCourse.estimatedDuration}
              </div>
              <h2 className={`font-display text-2xl font-semibold text-[#45243D] mt-1 ${lessonLang === 'ur' ? 'font-urdu' : ''}`}>
                {lessonLang === 'ur' ? activeCourse.titleUr : activeCourse.title}
              </h2>
            </div>
            {!activeEnrollment ? (
              <button
                type="button"
                onClick={() => onEnroll(activeCourse.id)}
                className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium whitespace-nowrap"
              >
                Enroll in Course
              </button>
            ) : (
              <div className="text-right">
                <div className="font-mono-tabular text-sm font-semibold text-[#45243D]">{progress}% Completed</div>
                {activeEnrollment.certificateCode && (
                  <button
                    type="button"
                    onClick={() => setCertificateCourse({ course: activeCourse, enr: activeEnrollment })}
                    className="text-xs font-medium text-[#79577F] underline mt-0.5"
                  >
                    View Completion Certificate
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1 text-sm text-[#34313A]/85">
            <div className="font-semibold text-[#45243D] text-xs">Learning Objectives</div>
            <ul className="list-disc pl-5 space-y-1">
              {activeCourse.learningObjectives.map((obj) => (
                <li key={obj}>{obj}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Modules & Lessons */}
        {activeCourse.modules.map((mod) => (
          <div key={mod.id} className="space-y-4">
            <h3 className="text-lg font-semibold text-[#45243D]">{mod.title}</h3>
            {mod.lessons.map((lesson) => {
              const completed = activeEnrollment?.completedLessonIds.includes(lesson.id);
              return (
                <div key={lesson.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#79577F]">{lesson.durationMinutes} min lesson</div>
                      <h4 className={`text-base font-semibold text-[#45243D] ${lessonLang === 'ur' ? 'font-urdu text-lg' : ''}`}>
                        {lessonLang === 'ur' ? lesson.titleUr : lesson.title}
                      </h4>
                    </div>
                    {activeEnrollment && (
                      <button
                        type="button"
                        disabled={Boolean(completed)}
                        onClick={() => onCompleteLesson(activeCourse.id, lesson.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium ${
                          completed
                            ? 'bg-[#A9B8A2]/30 text-[#34313A]'
                            : 'bg-[#45243D] text-white hover:bg-[#5B3151]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{completed ? 'Completed' : 'Mark Completed'}</span>
                      </button>
                    )}
                  </div>

                  <p className={`text-sm text-[#34313A]/90 leading-relaxed ${lessonLang === 'ur' ? 'font-urdu text-base' : ''}`}>
                    {lessonLang === 'ur' ? lesson.contentUr : lesson.contentEn}
                  </p>

                  <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E5DCE7] text-sm">
                    <div className="text-xs font-semibold text-[#79577F] mb-1">
                      {lessonLang === 'ur' ? 'عملی مشق' : 'Practical Exercise'}
                    </div>
                    <div className={lessonLang === 'ur' ? 'font-urdu' : ''}>
                      {lessonLang === 'ur' ? lesson.practicalExerciseUr : lesson.practicalExercise}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Interactive Quiz */}
        {activeEnrollment && activeCourse.quiz.length > 0 && (
          <div className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#45243D]">Course Check-In Quiz</h3>
            <div className="space-y-4">
              {activeCourse.quiz.map((q) => (
                <div key={q.id} className="space-y-2">
                  <div className="text-sm font-medium text-[#34313A]">{q.question}</div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, idx) => (
                      <label key={opt} className="flex items-center gap-2 text-sm text-[#34313A]/85 cursor-pointer">
                        <input
                          type="radio"
                          name={q.id}
                          checked={quizAnswers[q.id] === idx}
                          onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                          className="accent-[#45243D]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {quizFeedback && (
              <div className="p-3 rounded-lg bg-[#F1EAF3] text-xs font-medium text-[#45243D]">
                {quizFeedback}
              </div>
            )}

            <button
              type="button"
              onClick={async () => {
                const result = await onSubmitQuiz(activeCourse.id, quizAnswers);
                setQuizFeedback(
                  result.passed
                    ? `Score: ${result.score}%. Passed! Your Uraan platform completion certificate is unlocked.`
                    : `Score: ${result.score}%. Review the lessons and try again (60% needed).`
                );
              }}
              className="px-5 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
            >
              Submit Quiz & Unlock Certificate
            </button>
          </div>
        )}

        {certificateCourse && (
          <CertificateModal
            course={certificateCourse.course}
            enrollment={certificateCourse.enr}
            userName={userName}
            onClose={() => setCertificateCourse(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">Learn to Earn</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Enroll in courses, switch between English and Urdu lessons, and track your completion certificates.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F1EAF3] rounded-lg w-fit">
        {['All', 'Digital Skills', 'Vocational Skills', 'Entrepreneurship'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium ${
              category === cat ? 'bg-white text-[#45243D]' : 'text-[#34313A]/75'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((course) => {
          const enr = enrollments.find((e) => e.courseId === course.id);
          const pct = getCourseProgress(course, enr);
          return (
            <div key={course.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="text-xs text-[#79577F]">
                  {course.category} · {course.difficulty} · {course.estimatedDuration}
                </div>
                <h2 className="text-lg font-semibold text-[#45243D]">{course.title}</h2>
                <p className="text-sm text-[#34313A]/80">{course.description}</p>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E5DCE7]">
                {enr && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-mono-tabular text-[#45243D]">
                      <span>{enr.quizPassed ? 'Completed' : 'Enrolled'}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#F1EAF3] rounded-full overflow-hidden">
                      <div className="h-full bg-[#45243D]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveCourseId(course.id)}
                    className="px-4 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151]"
                  >
                    {enr ? 'Resume Learning' : 'Open Course'}
                  </button>
                  {!enr && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onEnroll(course.id);
                        setActiveCourseId(course.id);
                      }}
                      className="text-xs font-medium text-[#79577F] hover:text-[#45243D]"
                    >
                      Quick Enroll
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CertificateModal({
  course,
  enrollment,
  userName,
  onClose,
}: {
  course: Course;
  enrollment: Enrollment;
  userName: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border-2 border-[#45243D] max-w-xl w-full p-8 text-center space-y-5 relative">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 p-1.5 text-[#34313A]">
          <X className="w-5 h-5" />
        </button>
        <Award className="w-10 h-10 text-[#45243D] mx-auto" />
        <div className="text-xs font-semibold tracking-wide text-[#79577F]">
          URAAN PLATFORM COMPLETION CERTIFICATE
        </div>
        <h3 className="font-display text-2xl font-semibold text-[#45243D]">{userName}</h3>
        <p className="text-sm text-[#34313A]/85">
          has completed all learning lessons and quiz requirements for
        </p>
        <div className="text-lg font-semibold text-[#45243D]">{course.title}</div>
        <div className="text-xs font-mono-tabular text-[#34313A]/70">
          Certificate ID: {enrollment.certificateCode} · Issued{' '}
          {enrollment.certificateIssuedAt?.slice(0, 10)}
        </div>
        <div className="p-3 rounded-lg bg-[#FAF7F2] text-xs text-[#34313A]/75 border border-[#E5DCE7]">
          Note: This is an Uraan platform skill completion certificate, not a formal government or
          university accredited qualification.
        </div>
      </div>
    </div>
  );
}

export function BeneficiaryLearningProgressView({
  courses,
  enrollments,
  userName,
}: {
  courses: Course[];
  enrollments: Enrollment[];
  userName: string;
}) {
  const [certView, setCertView] = useState<{ course: Course; enr: Enrollment } | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">My Learning Progress</h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Track enrolled courses, completed lessons, and Uraan completion certificates.
        </p>
      </div>

      {enrollments.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center text-sm text-[#34313A]/75">
          You have not enrolled in any courses yet. Visit Learn to Earn to begin.
        </div>
      ) : (
        <div className="space-y-4">
          {enrollments.map((enr) => {
            const course = courses.find((c) => c.id === enr.courseId);
            if (!course) return null;
            const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0) || 1;
            const pct = Math.min(100, Math.round((enr.completedLessonIds.length / totalLessons) * 100));
            return (
              <div key={enr.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#79577F]">{course.category} · {course.estimatedDuration}</div>
                  <div className="text-base font-semibold text-[#45243D]">{course.title}</div>
                  <div className="text-xs font-mono-tabular text-[#34313A]/75">
                    Progress: {pct}% · Quiz: {enr.quizScore !== undefined ? `${enr.quizScore}%` : 'Pending'}
                  </div>
                </div>
                {enr.certificateCode && (
                  <button
                    type="button"
                    onClick={() => setCertView({ course, enr })}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F1EAF3] text-[#45243D] text-xs font-semibold whitespace-nowrap"
                  >
                    <Award className="w-4 h-4" />
                    <span>View Uraan Certificate</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {certView && (
        <CertificateModal
          course={certView.course}
          enrollment={certView.enr}
          userName={userName}
          onClose={() => setCertView(null)}
        />
      )}
    </div>
  );
}

export function BeneficiaryOpportunitiesView({
  opportunities,
  savedOpportunities,
  onlySaved = false,
  onToggleSave,
  onReport,
}: {
  opportunities: Opportunity[];
  savedOpportunities: SavedOpportunity[];
  onlySaved?: boolean;
  onToggleSave: (oppId: string, currentlySaved: boolean) => Promise<void>;
  onReport: (oppId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [reportedId, setReportedId] = useState<string | null>(null);

  const savedSet = new Set(savedOpportunities.map((s) => s.opportunityId));

  const visible = opportunities.filter((o) => {
    if (onlySaved && !savedSet.has(o.id)) return false;
    if (cat !== 'All' && o.category !== cat) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      o.title.toLowerCase().includes(q) ||
      o.location.toLowerCase().includes(q) ||
      o.requiredSkills.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#45243D]">
          {onlySaved ? 'Saved Opportunities' : 'Find Opportunities'}
        </h1>
        <p className="text-sm text-[#34313A]/80 mt-1">
          Sample opportunities are labeled DEMO DATA. Never pay fees to apply for any listing.
        </p>
      </div>

      {!onlySaved && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-[#79577F] absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, city, or title..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E5DCE7] text-sm"
            />
          </div>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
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
        </div>
      )}

      {visible.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5DCE7] p-8 text-center text-sm text-[#34313A]/75">
          {onlySaved
            ? 'No saved opportunities yet. Bookmark any opportunity from Find Opportunities.'
            : 'No opportunities match your filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visible.map((opp) => {
            const isSaved = savedSet.has(opp.id);
            return (
              <div key={opp.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-3">
                <div className="text-xs text-[#79577F]">
                  {opp.category} · {opp.workType} · {opp.location}
                  {opp.isDemoData ? ' · DEMO DATA' : ''}
                </div>
                <h2 className="text-base font-semibold text-[#45243D]">{opp.title}</h2>
                <div className="text-xs text-[#34313A]/75">{opp.employer} · {opp.compensationInfo}</div>
                <p className="text-sm text-[#34313A]/85">{opp.description}</p>
                <div className="p-3 rounded-lg bg-[#FAF7F2] text-xs text-[#34313A]/85">
                  <strong>Instructions:</strong> {opp.applicationInstructions}
                </div>
                <div className="pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleSave(opp.id, isSaved)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium ${
                      isSaved
                        ? 'bg-[#F1EAF3] text-[#45243D]'
                        : 'bg-[#45243D] text-white hover:bg-[#5B3151]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isSaved ? 'Saved' : 'Save Opportunity'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await onReport(opp.id);
                      setReportedId(opp.id);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#34313A]/65 hover:text-[#45243D]"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{reportedId === opp.id ? 'Flagged for Review' : 'Report Suspicious'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function BeneficiarySupportView({ resources }: { resources: SupportResource[] }) {
  const [category, setCategory] = useState('All');
  const filtered = category === 'All' ? resources : resources.filter((r) => r.category === category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#45243D]">Support Resources</h1>
          <p className="text-sm text-[#34313A]/80 mt-1">
            Official Pakistan emergency helplines and administrator-managed directory entries.
          </p>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-white border border-[#E5DCE7] text-xs font-medium"
        >
          <option value="All">All Categories</option>
          <option value="Women's Protection">Women's Protection</option>
          <option value="Legal Aid">Legal Aid</option>
          <option value="Emergency Assistance">Emergency Assistance</option>
          <option value="Shelters">Shelters</option>
          <option value="Psychological Counselling">Psychological Counselling</option>
          <option value="Vocational Training">Vocational Training</option>
          <option value="Childcare Assistance">Childcare Assistance</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((r) => (
          <div key={r.id} className="bg-white rounded-xl border border-[#E5DCE7] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-xs text-[#79577F]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{r.category} · {r.verificationStatus}</span>
            </div>
            <h2 className="text-base font-semibold text-[#45243D]">{r.name}</h2>
            <p className="text-sm text-[#34313A]/85">{r.description}</p>
            <div className="text-xs font-semibold text-[#45243D] pt-1">{r.contactDetails}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
