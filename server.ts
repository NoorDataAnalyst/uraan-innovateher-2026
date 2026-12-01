import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/auth.js';
import {
  getAggregateImpactStats,
  loadDatabase,
  sanitizeUser,
  saveDatabase,
} from './server/db.js';
import {
  chatWithUraanAssistant,
  generateEmpowermentPlanWithGemini,
} from './server/ai.js';
import type {
  ApplicationStatus,
  AssistanceApplication,
  Campaign,
  Course,
  Opportunity,
  Organization,
  OrganizationProgram,
  OrganizationVerificationStatus,
  Pledge,
  SupportResource,
  UserRole,
} from './src/types/uraan.js';

interface AuthedRequest extends Request {
  auth?: SessionPayload;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      req.auth = payload;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user || user.accountStatus !== 'active') {
    return res.status(403).json({ error: 'Account unavailable or suspended.' });
  }
  req.auth = { userId: user.id, role: user.role, exp: payload.exp };
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    next();
  };
}

function isValidUrl(value?: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure DB is seeded on startup
  loadDatabase();

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'uraan-api' });
  });

  // Public overview data (zero beneficiary PII)
  app.get('/api/public/overview', (_req, res) => {
    const db = loadDatabase();
    res.json({
      courses: db.courses.filter((c) => c.published),
      opportunities: db.opportunities.filter((o) => o.verificationStatus !== 'Flagged for Review'),
      verifiedOrganizations: db.organizations
        .filter((o) => o.verificationStatus === 'Verified')
        .map((o) => ({
          ...o,
          referrals: [], // Never expose referral notes publicly
        })),
      supportResources: db.supportResources.filter((r) => r.verificationStatus !== 'Suspended'),
      campaigns: db.campaigns.filter((c) => c.status !== 'Paused'),
      impactStats: getAggregateImpactStats(db),
      platformSettings: db.platformSettings,
    });
  });

  app.post('/api/public/contact', (req, res) => {
    const { name, topic, message } = req.body as {
      name?: string;
      topic?: string;
      message?: string;
    };
    if (!message || message.trim().length < 5) {
      return res.status(400).json({ error: 'Please enter a short message (at least 5 characters).' });
    }
    // Intentionally do not store sensitive PII from public contact form
    return res.json({
      ok: true,
      receivedAt: new Date().toISOString(),
      confirmation: `Thank you${name ? `, ${name.trim().slice(0, 40)}` : ''}. Your inquiry regarding "${(topic || 'General').slice(0, 60)}" has been recorded.`,
    });
  });

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    const {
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
    } = req.body as {
      displayName?: string;
      email?: string;
      password?: string;
      role?: UserRole;
      language?: 'en' | 'ur';
      generalLocation?: string;
      ageConfirmed?: boolean;
      privacyConsent?: boolean;
      organizationName?: string;
      organizationCity?: string;
      registrationType?: string;
    };

    if (!displayName || displayName.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide a display name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    if (!ageConfirmed) {
      return res.status(400).json({ error: 'Please confirm that you are 18 years or older.' });
    }
    if (!privacyConsent) {
      return res.status(400).json({ error: 'Please consent to the Privacy & Safety terms to continue.' });
    }

    const requestedRole: UserRole =
      role === 'donor' || role === 'ngo' || role === 'beneficiary' ? role : 'beneficiary';

    const db = loadDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = `${requestedRole}-${Date.now()}`;
    const now = new Date().toISOString();

    const newUser = {
      id: userId,
      displayName: displayName.trim().slice(0, 80),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: requestedRole,
      language: language === 'ur' ? ('ur' as const) : ('en' as const),
      generalLocation: generalLocation?.trim().slice(0, 80) || '',
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: now,
      accountStatus: 'active' as const,
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false,
      },
      isDemoAccount: false,
    };

    db.users.push(newUser);

    if (requestedRole === 'beneficiary') {
      db.beneficiaryProfiles.push({
        userId,
        preferredLanguage: newUser.language,
        generalLocation: newUser.generalLocation || 'Pakistan',
        preferredGoals: [],
        voluntaryIncomePKR: null,
        incomeMilestoneNote: '',
        updatedAt: now,
      });
      db.notifications.push({
        id: `not-${Date.now()}`,
        userId,
        title: 'Welcome to Uraan',
        body: 'Your private learning space is ready. You may complete your needs guide anytime.',
        category: 'account',
        read: false,
        createdAt: now,
      });
    }

    if (requestedRole === 'ngo') {
      const org: Organization = {
        id: `org-${Date.now()}`,
        ownerUserId: userId,
        name: (organizationName || displayName).trim().slice(0, 120),
        registrationType: (registrationType || 'Non-Profit / Community Organization').trim(),
        city: (organizationCity || generalLocation || 'Pakistan').trim(),
        description: 'Newly registered organization awaiting administrator verification.',
        focusAreas: ['Women Empowerment'],
        contactEmail: normalizedEmail,
        contactPhone: 'Pending verification',
        verificationStatus: 'Pending',
        verificationNotes: 'Submitted upon registration for administrator review.',
        programs: [],
        referrals: [],
        isDemoData: false,
        createdAt: now,
      };
      db.organizations.push(org);
    }

    await saveDatabase(db);
    const token = signSessionToken(newUser.id, newUser.role);
    return res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.accountStatus !== 'active') {
      return res.status(403).json({ error: 'This account is currently suspended.' });
    }
    const token = signSessionToken(user.id, user.role);
    return res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/demo-login', (req, res) => {
    const db = loadDatabase();
    if (!db.platformSettings.demoModeEnabled || process.env.DEMO_MODE === 'false') {
      return res.status(403).json({ error: 'Demo access is disabled in production mode.' });
    }
    const { role } = req.body as { role?: UserRole };
    const targetEmailMap: Record<UserRole, string> = {
      beneficiary: 'ayesha.demo@uraan.example',
      donor: 'donor.demo@uraan.example',
      ngo: 'ngo.demo@uraan.example',
      admin: 'admin.demo@uraan.example',
    };
    const targetEmail = role ? targetEmailMap[role] : null;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Select a valid demo role.' });
    }
    const user = db.users.find((u) => u.email === targetEmail);
    if (!user) {
      return res.status(404).json({ error: 'Demo account not found.' });
    }
    const token = signSessionToken(user.id, user.role);
    return res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/auth/settings', requireAuth, async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { displayName, language, generalLocation, discreetTabTitle, notificationPrefs } =
      req.body as Partial<typeof user>;

    if (displayName && displayName.trim().length >= 2) {
      user.displayName = displayName.trim().slice(0, 80);
    }
    if (language === 'en' || language === 'ur') {
      user.language = language;
    }
    if (typeof generalLocation === 'string') {
      user.generalLocation = generalLocation.trim().slice(0, 80);
    }
    if (typeof discreetTabTitle === 'boolean') {
      user.discreetTabTitle = discreetTabTitle;
    }
    if (notificationPrefs && typeof notificationPrefs === 'object') {
      user.notificationPrefs = {
        ...user.notificationPrefs,
        ...notificationPrefs,
      };
    }

    await saveDatabase(db);
    return res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/request-deletion', requireAuth, async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.deletionRequested = true;
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId: user.id,
      title: 'Account request logged',
      body: 'Your account removal request has been logged for confidential processing.',
      category: 'account',
      read: false,
      createdAt: new Date().toISOString(),
    });
    await saveDatabase(db);
    return res.json({ ok: true, user: sanitizeUser(user) });
  });

  // ============================================
  // BENEFICIARY WORKSPACE ROUTES
  // ============================================
  app.get('/api/beneficiary/workspace', requireAuth, requireRole('beneficiary'), (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const profile = db.beneficiaryProfiles.find((p) => p.userId === userId) || null;
    const assessment = db.assessments.find((a) => a.userId === userId) || null;
    const plan = db.personalizedPlans.find((p) => p.userId === userId) || null;
    const applications = db.assistanceApplications.filter((a) => a.userId === userId);
    const enrollments = db.enrollments.filter((e) => e.userId === userId);
    const saved = db.savedOpportunities.filter((s) => s.userId === userId);
    const notifications = db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      profile,
      assessment,
      plan,
      applications,
      enrollments,
      savedOpportunities: saved,
      notifications,
      courses: db.courses.filter((c) => c.published),
      opportunities: db.opportunities.filter((o) => o.verificationStatus !== 'Flagged for Review'),
      supportResources: db.supportResources.filter((r) => r.verificationStatus !== 'Suspended'),
    });
  });

  app.put('/api/beneficiary/profile', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const { preferredLanguage, generalLocation, preferredGoals, voluntaryIncomePKR, incomeMilestoneNote } =
      req.body as {
        preferredLanguage?: 'en' | 'ur';
        generalLocation?: string;
        preferredGoals?: string[];
        voluntaryIncomePKR?: number | null;
        incomeMilestoneNote?: string;
      };

    let profile = db.beneficiaryProfiles.find((p) => p.userId === userId);
    const now = new Date().toISOString();
    if (!profile) {
      profile = {
        userId,
        preferredLanguage: preferredLanguage || 'en',
        generalLocation: generalLocation || '',
        preferredGoals: [],
        voluntaryIncomePKR: null,
        incomeMilestoneNote: '',
        updatedAt: now,
      };
      db.beneficiaryProfiles.push(profile);
    }

    if (preferredLanguage === 'en' || preferredLanguage === 'ur') {
      profile.preferredLanguage = preferredLanguage;
    }
    if (typeof generalLocation === 'string') {
      profile.generalLocation = generalLocation.trim().slice(0, 80);
    }
    if (Array.isArray(preferredGoals)) {
      profile.preferredGoals = preferredGoals.slice(0, 10).map((g) => String(g).slice(0, 100));
    }
    if (voluntaryIncomePKR === null || (typeof voluntaryIncomePKR === 'number' && voluntaryIncomePKR >= 0)) {
      profile.voluntaryIncomePKR = voluntaryIncomePKR;
    }
    if (typeof incomeMilestoneNote === 'string') {
      profile.incomeMilestoneNote = incomeMilestoneNote.trim().slice(0, 240);
    }
    profile.updatedAt = now;

    await saveDatabase(db);
    return res.json({ profile });
  });

  app.put('/api/beneficiary/assessment', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const body = req.body as Record<string, unknown>;
    const now = new Date().toISOString();

    const existingIndex = db.assessments.findIndex((a) => a.userId === userId);
    const record = {
      id: existingIndex >= 0 ? db.assessments[existingIndex].id : `assess-${Date.now()}`,
      userId,
      educationLevel: String(body.educationLevel || 'Skipped / Prefer not to say'),
      generalLocation: String(body.generalLocation || 'Pakistan'),
      dependentChildren: body.dependentChildren ? String(body.dependentChildren) : '',
      employmentStatus: String(body.employmentStatus || 'Not specified'),
      dailyLearningHours: String(body.dailyLearningHours || '1–2 hours daily'),
      hasIndependentIncome: String(body.hasIndependentIncome || 'Prefer not to say'),
      needsImmediateFinancialAid: String(body.needsImmediateFinancialAid || 'Not specified'),
      hasSmartphone: String(body.hasSmartphone || 'Yes'),
      internetAccess: String(body.internetAccess || 'Mobile data'),
      supportTypesHelpful: Array.isArray(body.supportTypesHelpful)
        ? body.supportTypesHelpful.map(String)
        : [],
      existingSkills: Array.isArray(body.existingSkills) ? body.existingSkills.map(String) : [],
      otherSkillNote: body.otherSkillNote ? String(body.otherSkillNote).slice(0, 120) : '',
      learningInterests: Array.isArray(body.learningInterests)
        ? body.learningInterests.map(String)
        : [],
      supportRequirements: Array.isArray(body.supportRequirements)
        ? body.supportRequirements.map(String)
        : [],
      immediateSafetyFlag: Boolean(body.immediateSafetyFlag),
      updatedAt: now,
    };

    if (existingIndex >= 0) {
      db.assessments[existingIndex] = record;
    } else {
      db.assessments.push(record);
    }

    await saveDatabase(db);
    return res.json({ assessment: record });
  });

  app.post('/api/beneficiary/plan/generate', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const assessment = db.assessments.find((a) => a.userId === userId);
    if (!assessment) {
      return res.status(400).json({
        error: 'Please complete the Needs Assessment first so we can personalize your plan.',
      });
    }

    try {
      const plan = await generateEmpowermentPlanWithGemini(assessment, db.courses, userId);
      const existingIdx = db.personalizedPlans.findIndex((p) => p.userId === userId);
      if (existingIdx >= 0) {
        plan.personalNotes = db.personalizedPlans[existingIdx].personalNotes;
        db.personalizedPlans[existingIdx] = plan;
      } else {
        db.personalizedPlans.push(plan);
      }

      db.notifications.push({
        id: `not-${Date.now()}`,
        userId,
        title: 'Learning plan refreshed',
        body: 'Your updated learning recommendations are now saved.',
        category: 'learning',
        read: false,
        createdAt: new Date().toISOString(),
      });

      await saveDatabase(db);
      return res.json({ plan });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate personalized plan right now.';
      return res.status(502).json({ error: message });
    }
  });

  app.patch('/api/beneficiary/plan/notes', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const plan = db.personalizedPlans.find((p) => p.userId === req.auth!.userId);
    if (!plan) return res.status(404).json({ error: 'Personalized plan not found.' });
    plan.personalNotes = String(req.body.personalNotes || '').slice(0, 1000);
    await saveDatabase(db);
    return res.json({ plan });
  });

  // Assistance applications
  app.post('/api/beneficiary/applications', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const {
      preferredName,
      generalLocation,
      assistanceType,
      needsExplanation,
      dependentsCount,
      urgencyLevel,
      estimatedAmountPKR,
      preferredContactMethod,
      asDraft,
    } = req.body as {
      preferredName?: string;
      generalLocation?: string;
      assistanceType?: string;
      needsExplanation?: string;
      dependentsCount?: string;
      urgencyLevel?: 'Standard' | 'Urgent' | 'Critical';
      estimatedAmountPKR?: number;
      preferredContactMethod?: string;
      asDraft?: boolean;
    };

    if (!preferredName || !assistanceType || !needsExplanation) {
      return res.status(400).json({ error: 'Please complete the required assistance fields.' });
    }
    const amount = Number(estimatedAmountPKR || 0);
    if (Number.isNaN(amount) || amount < 0 || amount > 1000000) {
      return res.status(400).json({ error: 'Please enter a valid estimated PKR amount.' });
    }

    const now = new Date().toISOString();
    const application: AssistanceApplication = {
      id: `app-${Date.now()}`,
      userId,
      preferredName: preferredName.trim().slice(0, 80),
      generalLocation: (generalLocation || '').trim().slice(0, 80),
      assistanceType: assistanceType.trim().slice(0, 100),
      needsExplanation: needsExplanation.trim().slice(0, 1200),
      dependentsCount: dependentsCount ? String(dependentsCount).slice(0, 10) : '',
      urgencyLevel: urgencyLevel === 'Critical' || urgencyLevel === 'Urgent' ? urgencyLevel : 'Standard',
      estimatedAmountPKR: amount,
      preferredContactMethod: (preferredContactMethod || 'In-app discreet messages only').slice(0, 80),
      status: asDraft ? 'Draft' : 'Submitted',
      adminMessages: [],
      createdAt: now,
      updatedAt: now,
      isDemoData: false,
    };

    db.assistanceApplications.unshift(application);
    await saveDatabase(db);
    return res.status(201).json({ application });
  });

  app.patch('/api/beneficiary/applications/:id', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const appItem = db.assistanceApplications.find(
      (a) => a.id === req.params.id && a.userId === req.auth!.userId
    );
    if (!appItem) return res.status(404).json({ error: 'Application not found.' });

    const { action, messageText, appealNote, estimatedAmountPKR, needsExplanation } = req.body as {
      action?: 'submit' | 'withdraw' | 'reply' | 'appeal' | 'update_draft';
      messageText?: string;
      appealNote?: string;
      estimatedAmountPKR?: number;
      needsExplanation?: string;
    };

    const now = new Date().toISOString();
    if (action === 'submit' && appItem.status === 'Draft') {
      appItem.status = 'Submitted';
    } else if (action === 'update_draft' && appItem.status === 'Draft') {
      if (typeof needsExplanation === 'string') appItem.needsExplanation = needsExplanation.slice(0, 1200);
      if (typeof estimatedAmountPKR === 'number' && estimatedAmountPKR >= 0) {
        appItem.estimatedAmountPKR = estimatedAmountPKR;
      }
    } else if (action === 'withdraw') {
      appItem.status = 'Withdrawn';
    } else if (action === 'reply' && messageText?.trim()) {
      appItem.adminMessages.push({
        id: `msg-${Date.now()}`,
        senderRole: 'beneficiary',
        senderLabel: appItem.preferredName,
        text: messageText.trim().slice(0, 800),
        createdAt: now,
      });
      if (appItem.status === 'Additional Information Required') {
        appItem.status = 'Under Review';
      }
    } else if (action === 'appeal' && appealNote?.trim()) {
      appItem.appealNote = appealNote.trim().slice(0, 800);
      appItem.status = 'Under Review';
    }

    appItem.updatedAt = now;
    await saveDatabase(db);
    return res.json({ application: appItem });
  });

  // Courses & Enrollments
  app.post('/api/beneficiary/enrollments', requireAuth, requireRole('beneficiary'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const userId = req.auth!.userId;
    const { courseId } = req.body as { courseId?: string };
    const course = db.courses.find((c) => c.id === courseId && c.published);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    const existing = db.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
    if (existing) return res.json({ enrollment: existing });

    const now = new Date().toISOString();
    const enrollment = {
      id: `enr-${Date.now()}`,
      userId,
      courseId: course.id,
      completedLessonIds: [],
      quizPassed: false,
      enrolledAt: now,
      updatedAt: now,
    };
    db.enrollments.push(enrollment);
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId,
      title: 'Course started',
      body: `Enrolled in ${course.title}.`,
      category: 'learning',
      read: false,
      createdAt: now,
    });

    await saveDatabase(db);
    return res.status(201).json({ enrollment });
  });

  app.post(
    '/api/beneficiary/enrollments/:courseId/complete-lesson',
    requireAuth,
    requireRole('beneficiary'),
    async (req: AuthedRequest, res) => {
      const db = loadDatabase();
      const enrollment = db.enrollments.find(
        (e) => e.userId === req.auth!.userId && e.courseId === req.params.courseId
      );
      if (!enrollment) return res.status(404).json({ error: 'Please enroll in this course first.' });

      const { lessonId } = req.body as { lessonId?: string };
      if (!lessonId) return res.status(400).json({ error: 'lessonId required.' });

      if (!enrollment.completedLessonIds.includes(lessonId)) {
        enrollment.completedLessonIds.push(lessonId);
      }
      enrollment.updatedAt = new Date().toISOString();
      await saveDatabase(db);
      return res.json({ enrollment });
    }
  );

  app.post(
    '/api/beneficiary/enrollments/:courseId/submit-quiz',
    requireAuth,
    requireRole('beneficiary'),
    async (req: AuthedRequest, res) => {
      const db = loadDatabase();
      const enrollment = db.enrollments.find(
        (e) => e.userId === req.auth!.userId && e.courseId === req.params.courseId
      );
      if (!enrollment) return res.status(404).json({ error: 'Please enroll in this course first.' });

      const course = db.courses.find((c) => c.id === req.params.courseId);
      if (!course) return res.status(404).json({ error: 'Course not found.' });

      const { answers } = req.body as { answers?: Record<string, number> };
      const total = course.quiz.length || 1;
      let correct = 0;
      for (const q of course.quiz) {
        if (answers && answers[q.id] === q.correctIndex) correct += 1;
      }
      const score = Math.round((correct / total) * 100);
      const passed = score >= 60;
      const now = new Date().toISOString();

      enrollment.quizScore = score;
      enrollment.quizPassed = passed;
      if (passed && !enrollment.certificateIssuedAt) {
        enrollment.certificateIssuedAt = now;
        enrollment.certificateCode = `URAAN-CERT-${course.id.slice(-4).toUpperCase()}-${String(Date.now()).slice(-4)}`;
        db.notifications.push({
          id: `not-${Date.now()}`,
          userId: req.auth!.userId,
          title: 'Course completion recorded',
          body: `You completed ${course.title} and unlocked your Uraan certificate.`,
          category: 'learning',
          read: false,
          createdAt: now,
        });
      }
      enrollment.updatedAt = now;
      await saveDatabase(db);
      return res.json({ enrollment, score, passed });
    }
  );

  // Saved & reported opportunities
  app.post(
    '/api/beneficiary/saved-opportunities/:oppId',
    requireAuth,
    requireRole('beneficiary'),
    async (req: AuthedRequest, res) => {
      const db = loadDatabase();
      const userId = req.auth!.userId;
      const oppId = String(req.params.oppId);
      if (!db.savedOpportunities.some((s) => s.userId === userId && s.opportunityId === oppId)) {
        db.savedOpportunities.push({
          id: `sav-${Date.now()}`,
          userId,
          opportunityId: oppId,
          savedAt: new Date().toISOString(),
        });
        await saveDatabase(db);
      }
      return res.json({ savedOpportunities: db.savedOpportunities.filter((s) => s.userId === userId) });
    }
  );

  app.delete(
    '/api/beneficiary/saved-opportunities/:oppId',
    requireAuth,
    requireRole('beneficiary'),
    async (req: AuthedRequest, res) => {
      const db = loadDatabase();
      const userId = req.auth!.userId;
      db.savedOpportunities = db.savedOpportunities.filter(
        (s) => !(s.userId === userId && s.opportunityId === req.params.oppId)
      );
      await saveDatabase(db);
      return res.json({ savedOpportunities: db.savedOpportunities.filter((s) => s.userId === userId) });
    }
  );

  app.post(
    '/api/beneficiary/opportunities/:oppId/report',
    requireAuth,
    async (req: AuthedRequest, res) => {
      const db = loadDatabase();
      const opp = db.opportunities.find((o) => o.id === req.params.oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
      opp.reportedCount += 1;
      if (opp.reportedCount >= 2) {
        opp.verificationStatus = 'Flagged for Review';
      }
      await saveDatabase(db);
      return res.json({ ok: true, opportunity: opp });
    }
  );

  app.patch('/api/beneficiary/notifications/:id/read', requireAuth, async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const note = db.notifications.find((n) => n.id === req.params.id && n.userId === req.auth!.userId);
    if (note) {
      note.read = true;
      await saveDatabase(db);
    }
    return res.json({ ok: true });
  });

  // ============================================
  // AI CHATBOT (URAAN ASSISTANT)
  // ============================================
  app.get('/api/ai/chat/history', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const session = db.chatSessions.find((s) => s.userId === req.auth!.userId);
    return res.json({ messages: session?.messages || [] });
  });

  app.post('/api/ai/chat', optionalAuth, async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    if (!db.platformSettings.aiAssistantEnabled) {
      return res.status(503).json({ error: 'Uraan Assistant is currently paused by an administrator.' });
    }
    const { message, language, history } = req.body as {
      message?: string;
      language?: 'en' | 'ur';
      history?: { role: 'user' | 'assistant'; text: string }[];
    };

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Please write a question or topic.' });
    }

    const userId = req.auth?.userId;
    let session = userId ? db.chatSessions.find((s) => s.userId === userId) : undefined;
    const recentHistory = session
      ? session.messages
      : (history || []).map((m, idx) => ({
          id: `guest-${idx}`,
          role: m.role,
          text: m.text,
          createdAt: new Date().toISOString(),
        }));

    try {
      const { reply, safetyTriggered } = await chatWithUraanAssistant(
        message.trim(),
        recentHistory,
        language === 'ur' ? 'ur' : 'en'
      );

      const now = new Date().toISOString();
      const userMsg = { id: `cm-u-${Date.now()}`, role: 'user' as const, text: message.trim(), createdAt: now };
      const aiMsg = {
        id: `cm-a-${Date.now() + 1}`,
        role: 'assistant' as const,
        text: reply,
        safetyTriggered,
        createdAt: now,
      };

      if (userId) {
        if (!session) {
          session = { userId, messages: [], updatedAt: now };
          db.chatSessions.push(session);
        }
        session.messages.push(userMsg, aiMsg);
        if (session.messages.length > 40) {
          session.messages = session.messages.slice(-40);
        }
        session.updatedAt = now;
        await saveDatabase(db);
      }

      return res.json({ reply, safetyTriggered, message: aiMsg });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach Uraan Assistant right now.';
      return res.status(502).json({ error: errMsg });
    }
  });

  // ============================================
  // DONOR WORKSPACE (STRICT BENEFICIARY ISOLATION)
  // ============================================
  app.get('/api/donor/workspace', requireAuth, requireRole('donor'), (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const myPledges = db.pledges.filter((p) => p.donorId === req.auth!.userId);
    // NEVER return beneficiaries, applications, or personal records to donors!
    return res.json({
      campaigns: db.campaigns,
      myPledges,
      impactStats: getAggregateImpactStats(db),
    });
  });

  app.post('/api/donor/pledges', requireAuth, requireRole('donor'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) return res.status(404).json({ error: 'Donor account not found.' });

    const { campaignId, amountPKR, note } = req.body as {
      campaignId?: string;
      amountPKR?: number;
      note?: string;
    };
    const campaign = db.campaigns.find((c) => c.id === campaignId && c.status === 'Active');
    if (!campaign) return res.status(404).json({ error: 'Active campaign not found.' });

    const amount = Number(amountPKR || 0);
    if (Number.isNaN(amount) || amount < 500 || amount > 5000000) {
      return res.status(400).json({ error: 'Simulated pledge amount must be between PKR 500 and 5,000,000.' });
    }

    const pledge: Pledge = {
      id: `plg-${Date.now()}`,
      donorId: user.id,
      donorDisplayName: user.displayName,
      campaignId: campaign.id,
      campaignTitle: campaign.title,
      amountPKR: amount,
      note: note?.trim().slice(0, 200),
      status: 'Simulated Pledge Recorded',
      isSimulated: true,
      createdAt: new Date().toISOString(),
    };

    campaign.pledgedPKR += amount;
    db.pledges.unshift(pledge);
    await saveDatabase(db);

    return res.status(201).json({ pledge, campaign });
  });

  // ============================================
  // NGO WORKSPACE
  // ============================================
  app.get('/api/ngo/workspace', requireAuth, requireRole('ngo'), (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const organization = db.organizations.find((o) => o.ownerUserId === req.auth!.userId) || null;
    return res.json({ organization });
  });

  app.put('/api/ngo/organization', requireAuth, requireRole('ngo'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const { name, registrationType, city, description, focusAreas, contactEmail, contactPhone, website } =
      req.body as Partial<Organization>;

    if (!isValidUrl(website)) {
      return res.status(400).json({ error: 'Website URL must start with http:// or https://.' });
    }

    let org = db.organizations.find((o) => o.ownerUserId === req.auth!.userId);
    if (!org) {
      org = {
        id: `org-${Date.now()}`,
        ownerUserId: req.auth!.userId,
        name: String(name || 'Partner Organization').slice(0, 120),
        registrationType: String(registrationType || 'Non-Profit'),
        city: String(city || 'Pakistan'),
        description: String(description || ''),
        focusAreas: Array.isArray(focusAreas) ? focusAreas.map(String) : [],
        contactEmail: String(contactEmail || ''),
        contactPhone: String(contactPhone || ''),
        website: website || '',
        verificationStatus: 'Pending',
        programs: [],
        referrals: [],
        isDemoData: false,
        createdAt: new Date().toISOString(),
      };
      db.organizations.push(org);
    } else {
      if (name) org.name = name.trim().slice(0, 120);
      if (registrationType) org.registrationType = registrationType.trim().slice(0, 80);
      if (city) org.city = city.trim().slice(0, 80);
      if (description) org.description = description.trim().slice(0, 800);
      if (Array.isArray(focusAreas)) org.focusAreas = focusAreas.map(String).slice(0, 8);
      if (contactEmail) org.contactEmail = contactEmail.trim().slice(0, 120);
      if (contactPhone) org.contactPhone = contactPhone.trim().slice(0, 60);
      if (typeof website === 'string') org.website = website.trim();
    }

    await saveDatabase(db);
    return res.json({ organization: org });
  });

  app.post('/api/ngo/programs', requireAuth, requireRole('ngo'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth!.userId);
    if (!org) return res.status(404).json({ error: 'Organization profile not found.' });

    const { title, type, description, generalLocation, availability } =
      req.body as Partial<OrganizationProgram>;
    if (!title || !description) {
      return res.status(400).json({ error: 'Program title and description are required.' });
    }

    const program: OrganizationProgram = {
      id: `prog-${Date.now()}`,
      title: title.trim().slice(0, 120),
      type: type === 'Training' || type === 'Service' ? type : 'Assistance',
      description: description.trim().slice(0, 500),
      generalLocation: (generalLocation || org.city).trim().slice(0, 80),
      availability:
        availability === 'Waitlist' || availability === 'Closed' ? availability : 'Open',
      updatedAt: new Date().toISOString(),
    };

    org.programs.unshift(program);
    await saveDatabase(db);
    return res.status(201).json({ organization: org });
  });

  app.patch('/api/ngo/programs/:progId', requireAuth, requireRole('ngo'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth!.userId);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    const prog = org.programs.find((p) => p.id === req.params.progId);
    if (!prog) return res.status(404).json({ error: 'Program not found.' });

    const { availability, description, title } = req.body as Partial<OrganizationProgram>;
    if (availability === 'Open' || availability === 'Waitlist' || availability === 'Closed') {
      prog.availability = availability;
    }
    if (description) prog.description = description.trim().slice(0, 500);
    if (title) prog.title = title.trim().slice(0, 120);
    prog.updatedAt = new Date().toISOString();

    await saveDatabase(db);
    return res.json({ organization: org });
  });

  app.patch('/api/ngo/referrals/:refId', requireAuth, requireRole('ngo'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth!.userId);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    const referral = org.referrals.find((r) => r.id === req.params.refId);
    if (!referral) return res.status(404).json({ error: 'Referral not found.' });

    const { status, notes } = req.body as {
      status?: 'Pending' | 'Accepted' | 'In Progress' | 'Completed';
      notes?: string;
    };
    if (status) referral.status = status;
    if (typeof notes === 'string') referral.notes = notes.trim().slice(0, 400);

    await saveDatabase(db);
    return res.json({ organization: org });
  });

  // ============================================
  // ADMINISTRATOR WORKSPACE
  // ============================================
  app.get('/api/admin/workspace', requireAuth, requireRole('admin'), (_req, res) => {
    const db = loadDatabase();
    return res.json({
      users: db.users.map(sanitizeUser),
      applications: db.assistanceApplications,
      pledges: db.pledges,
      campaigns: db.campaigns,
      organizations: db.organizations,
      courses: db.courses,
      opportunities: db.opportunities,
      supportResources: db.supportResources,
      adminActions: db.adminActions.slice(0, 50),
      platformSettings: db.platformSettings,
      impactStats: getAggregateImpactStats(db),
    });
  });

  app.patch('/api/admin/applications/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const appItem = db.assistanceApplications.find((a) => a.id === req.params.id);
    if (!appItem) return res.status(404).json({ error: 'Application not found.' });

    const { status, approvedAmountPKR, distributedAmountPKR, decisionReason, adminMessage } = req.body as {
      status?: ApplicationStatus;
      approvedAmountPKR?: number;
      distributedAmountPKR?: number;
      decisionReason?: string;
      adminMessage?: string;
    };

    const now = new Date().toISOString();
    if (status) appItem.status = status;
    if (typeof approvedAmountPKR === 'number' && approvedAmountPKR >= 0) {
      appItem.approvedAmountPKR = approvedAmountPKR;
    }
    if (typeof distributedAmountPKR === 'number' && distributedAmountPKR >= 0) {
      appItem.distributedAmountPKR = distributedAmountPKR;
    }
    if (typeof decisionReason === 'string') {
      appItem.decisionReason = decisionReason.trim().slice(0, 500);
    }
    if (adminMessage?.trim()) {
      appItem.adminMessages.push({
        id: `msg-${Date.now()}`,
        senderRole: 'admin',
        senderLabel: 'Uraan Program Review',
        text: adminMessage.trim().slice(0, 800),
        createdAt: now,
      });
    }
    appItem.updatedAt = now;

    // Discreet non-revealing notification to beneficiary
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId: appItem.userId,
      title: 'Request status updated',
      body: 'There is a new update on one of your submitted requests. Open My Applications to view.',
      category: 'assistance',
      read: false,
      createdAt: now,
    });

    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: `APPLICATION_${(status || 'UPDATED').toUpperCase()}`,
      targetType: 'AssistanceApplication',
      targetId: appItem.id,
      summary: `Updated application ${appItem.id} to ${appItem.status}${appItem.approvedAmountPKR ? ` (PKR ${appItem.approvedAmountPKR})` : ''}.`,
      createdAt: now,
    });

    await saveDatabase(db);
    return res.json({ application: appItem });
  });

  app.patch('/api/admin/users/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'User not found.' });
    if (target.id === req.auth!.userId) {
      return res.status(400).json({ error: 'Cannot change your own active admin status here.' });
    }

    const { role, accountStatus } = req.body as {
      role?: UserRole;
      accountStatus?: 'active' | 'suspended';
    };
    if (role && ['beneficiary', 'donor', 'ngo', 'admin'].includes(role)) {
      target.role = role;
    }
    if (accountStatus === 'active' || accountStatus === 'suspended') {
      target.accountStatus = accountStatus;
    }

    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'UPDATE_USER',
      targetType: 'User',
      targetId: target.id,
      summary: `Updated user ${target.displayName} (${target.role}, ${target.accountStatus}).`,
      createdAt: new Date().toISOString(),
    });

    await saveDatabase(db);
    return res.json({ user: sanitizeUser(target) });
  });

  app.patch('/api/admin/organizations/:id/verify', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const org = db.organizations.find((o) => o.id === req.params.id);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    const { verificationStatus, verificationNotes } = req.body as {
      verificationStatus?: OrganizationVerificationStatus;
      verificationNotes?: string;
    };
    if (!verificationStatus) return res.status(400).json({ error: 'verificationStatus required.' });

    org.verificationStatus = verificationStatus;
    if (typeof verificationNotes === 'string') org.verificationNotes = verificationNotes.trim().slice(0, 400);

    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: `ORG_${verificationStatus.toUpperCase()}`,
      targetType: 'Organization',
      targetId: org.id,
      summary: `Set ${org.name} status to ${verificationStatus}.`,
      createdAt: new Date().toISOString(),
    });

    await saveDatabase(db);
    return res.json({ organization: org });
  });

  app.post('/api/admin/campaigns', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const { title, category, description, goalPKR, beneficiariesTarget } = req.body as Partial<Campaign>;
    if (!title || !description || !goalPKR) {
      return res.status(400).json({ error: 'Title, description, and goal amount are required.' });
    }
    const campaign: Campaign = {
      id: `camp-${Date.now()}`,
      title: title.trim().slice(0, 120),
      category: (category || 'General Support').trim(),
      description: description.trim().slice(0, 500),
      goalPKR: Number(goalPKR),
      pledgedPKR: 0,
      disbursedPKR: 0,
      beneficiariesTarget: Number(beneficiariesTarget || 10),
      status: 'Active',
      isDemoData: db.platformSettings.demoModeEnabled,
      createdAt: new Date().toISOString(),
    };
    db.campaigns.unshift(campaign);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'CREATE_CAMPAIGN',
      targetType: 'Campaign',
      targetId: campaign.id,
      summary: `Created campaign "${campaign.title}" (Goal PKR ${campaign.goalPKR}).`,
      createdAt: new Date().toISOString(),
    });
    await saveDatabase(db);
    return res.status(201).json({ campaign });
  });

  app.post('/api/admin/courses', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const { title, titleUr, category, subcategory, difficulty, estimatedDuration, description } =
      req.body as Partial<Course>;
    if (!title || !description) {
      return res.status(400).json({ error: 'Course title and description are required.' });
    }
    const courseId = `course-${Date.now()}`;
    const course: Course = {
      id: courseId,
      title: title.trim().slice(0, 120),
      titleUr: (titleUr || title).trim().slice(0, 140),
      category:
        category === 'Vocational Skills' || category === 'Entrepreneurship'
          ? category
          : 'Digital Skills',
      subcategory: (subcategory || 'General').trim(),
      difficulty: difficulty === 'Intermediate' ? 'Intermediate' : 'Beginner',
      estimatedDuration: (estimatedDuration || '3 hours').trim(),
      description: description.trim().slice(0, 500),
      descriptionUr: description.trim().slice(0, 500),
      learningObjectives: ['Build foundational confidence and practical readiness'],
      modules: [
        {
          id: `m-${Date.now()}`,
          title: 'Getting Started',
          lessons: [
            {
              id: `l-${Date.now()}`,
              title: 'Core Concepts & Practical Steps',
              titleUr: 'بنیادی تصورات اور عملی اقدامات',
              durationMinutes: 20,
              contentEn: description.trim(),
              contentUr: 'اس سبق میں آپ بنیادی عملی مہارتوں کا آغاز کریں گی۔',
              practicalExercise: 'Write down 3 practical steps you can try this week.',
              practicalExerciseUr: 'اس ہفتے آزمانے کے لیے 3 عملی اقدامات تحریر کریں۔',
            },
          ],
        },
      ],
      quiz: [
        {
          id: `q-${Date.now()}`,
          question: `What is the primary goal of ${title.trim()}?`,
          options: ['Building practical independent skills', 'Skipping safety checks', 'Paying upfront fees'],
          correctIndex: 0,
        },
      ],
      published: true,
      createdAt: new Date().toISOString(),
    };
    db.courses.unshift(course);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'CREATE_COURSE',
      targetType: 'Course',
      targetId: course.id,
      summary: `Published new course "${course.title}".`,
      createdAt: new Date().toISOString(),
    });
    await saveDatabase(db);
    return res.status(201).json({ course });
  });

  app.patch('/api/admin/courses/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found.' });
    if (typeof req.body.published === 'boolean') course.published = req.body.published;
    await saveDatabase(db);
    return res.json({ course });
  });

  app.post('/api/admin/opportunities', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const body = req.body as Partial<Opportunity>;
    if (!body.title || !body.employer || !body.description) {
      return res.status(400).json({ error: 'Title, employer, and description are required.' });
    }
    if (!isValidUrl(body.applicationLink)) {
      return res.status(400).json({ error: 'Application link must be a valid http(s) URL.' });
    }

    const opp: Opportunity = {
      id: `opp-${Date.now()}`,
      title: body.title.trim().slice(0, 120),
      employer: body.employer.trim().slice(0, 100),
      category: body.category || 'Remote Jobs',
      description: body.description.trim().slice(0, 600),
      requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills.map(String) : ['Communication'],
      experienceLevel: body.experienceLevel || 'Beginner',
      workType: body.workType || 'Remote',
      location: (body.location || 'Remote').trim(),
      compensationInfo: (body.compensationInfo || 'Specified upon verification').trim(),
      applicationInstructions: (body.applicationInstructions || 'Follow verified employer link.').trim(),
      applicationLink: body.applicationLink?.trim(),
      verificationStatus: 'Admin Approved',
      isDemoData: Boolean(body.isDemoData),
      reportedCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.opportunities.unshift(opp);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'CREATE_OPPORTUNITY',
      targetType: 'Opportunity',
      targetId: opp.id,
      summary: `Published opportunity "${opp.title}" (${opp.verificationStatus}).`,
      createdAt: new Date().toISOString(),
    });
    await saveDatabase(db);
    return res.status(201).json({ opportunity: opp });
  });

  app.patch('/api/admin/opportunities/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const opp = db.opportunities.find((o) => o.id === req.params.id);
    if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
    if (req.body.verificationStatus) opp.verificationStatus = req.body.verificationStatus;
    await saveDatabase(db);
    return res.json({ opportunity: opp });
  });

  app.post('/api/admin/support-resources', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const body = req.body as Partial<SupportResource>;
    if (!body.name || !body.description || !body.contactDetails) {
      return res.status(400).json({ error: 'Name, description, and contact details are required.' });
    }
    if (!isValidUrl(body.officialWebsite)) {
      return res.status(400).json({ error: 'Official website must be http(s).' });
    }
    const resource: SupportResource = {
      id: `res-${Date.now()}`,
      name: body.name.trim().slice(0, 120),
      category: body.category || "Women's Protection",
      description: body.description.trim().slice(0, 600),
      servicesOffered: Array.isArray(body.servicesOffered) ? body.servicesOffered.map(String) : ['Guidance'],
      generalLocation: (body.generalLocation || 'Pakistan').trim(),
      contactDetails: body.contactDetails.trim().slice(0, 160),
      officialWebsite: body.officialWebsite?.trim(),
      availabilityInfo: (body.availabilityInfo || 'Admin verified listing').trim(),
      verificationStatus: body.verificationStatus || 'Verified Partner',
      isEmergency: Boolean(body.isEmergency),
      createdAt: new Date().toISOString(),
    };
    db.supportResources.unshift(resource);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'CREATE_RESOURCE',
      targetType: 'SupportResource',
      targetId: resource.id,
      summary: `Added support resource "${resource.name}" (${resource.verificationStatus}).`,
      createdAt: new Date().toISOString(),
    });
    await saveDatabase(db);
    return res.status(201).json({ resource });
  });

  app.patch('/api/admin/support-resources/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const resItem = db.supportResources.find((r) => r.id === req.params.id);
    if (!resItem) return res.status(404).json({ error: 'Support resource not found.' });
    if (req.body.verificationStatus) resItem.verificationStatus = req.body.verificationStatus;
    if (typeof req.body.isEmergency === 'boolean') resItem.isEmergency = req.body.isEmergency;
    await saveDatabase(db);
    return res.json({ resource: resItem });
  });

  app.delete('/api/admin/support-resources/:id', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    db.supportResources = db.supportResources.filter((r) => r.id !== req.params.id);
    await saveDatabase(db);
    return res.json({ ok: true });
  });

  app.patch('/api/admin/settings', requireAuth, requireRole('admin'), async (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth!.userId);
    const { demoModeEnabled, aiAssistantEnabled, scamGuidanceNotice, announcementBanner } =
      req.body as Partial<typeof db.platformSettings>;

    if (typeof demoModeEnabled === 'boolean') db.platformSettings.demoModeEnabled = demoModeEnabled;
    if (typeof aiAssistantEnabled === 'boolean') db.platformSettings.aiAssistantEnabled = aiAssistantEnabled;
    if (typeof scamGuidanceNotice === 'string') db.platformSettings.scamGuidanceNotice = scamGuidanceNotice.slice(0, 500);
    if (typeof announcementBanner === 'string') db.platformSettings.announcementBanner = announcementBanner.slice(0, 400);
    db.platformSettings.updatedAt = new Date().toISOString();

    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth!.userId,
      adminLabel: admin?.displayName || 'Admin',
      actionType: 'UPDATE_PLATFORM_SETTINGS',
      targetType: 'PlatformSettings',
      targetId: 'global',
      summary: 'Updated platform settings and content notices.',
      createdAt: new Date().toISOString(),
    });

    await saveDatabase(db);
    return res.json({ platformSettings: db.platformSettings });
  });

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Uraan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Uraan server:', err);
  process.exit(1);
});
