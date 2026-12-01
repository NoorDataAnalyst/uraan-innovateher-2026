import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSeedDatabase, type StoredUser, type UraanDatabase } from './seedData.js';
import type { AggregateImpactStats, UserPublic } from '../src/types/uraan.js';

function resolveDataDir(): string {
  const localDir = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'uraan-data');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
  }
}

const DATA_DIR = resolveDataDir();
const DB_PATH = path.join(DATA_DIR, 'uraan-db.json');

let memoryDb: UraanDatabase | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function sanitizeUser(user: StoredUser): UserPublic {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

export function loadDatabase(): UraanDatabase {
  if (memoryDb) return memoryDb;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      memoryDb = JSON.parse(raw) as UraanDatabase;
      return memoryDb;
    } catch {
      // If file is corrupted, reseed safely
    }
  }

  memoryDb = createSeedDatabase();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(memoryDb, null, 2), 'utf8');
  } catch {
    // Continue safely with in-memory seeded dataset if disk write fails
  }
  return memoryDb;
}

export async function saveDatabase(db: UraanDatabase): Promise<void> {
  memoryDb = db;
  writeQueue = writeQueue.then(async () => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = `${DB_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
      await fs.promises.rename(tmpPath, DB_PATH);
    } catch {
      // Keep in-memory state consistent even on ephemeral/read-only filesystems
    }
  });
  return writeQueue;
}

export function getAggregateImpactStats(db: UraanDatabase): AggregateImpactStats {
  const beneficiaries = db.users.filter((u) => u.role === 'beneficiary' && u.accountStatus === 'active');
  const uniqueEnrolledLearners = new Set(db.enrollments.map((e) => e.userId));
  const completedEnrollments = db.enrollments.filter((e) => e.quizPassed || e.certificateIssuedAt);
  const submittedApps = db.assistanceApplications.filter((a) => a.status !== 'Draft' && a.status !== 'Withdrawn');
  const approvedApps = db.assistanceApplications.filter(
    (a) => a.status === 'Approved' || a.status === 'Completed'
  );
  const incomeMilestones = db.beneficiaryProfiles.filter(
    (p) => typeof p.voluntaryIncomePKR === 'number' && p.voluntaryIncomePKR > 0
  );
  const verifiedOrgs = db.organizations.filter((o) => o.verificationStatus === 'Verified');

  const categoryCounts: Record<string, number> = {
    'Digital Skills': 0,
    'Vocational Skills': 0,
    Entrepreneurship: 0,
  };
  for (const enr of db.enrollments) {
    const course = db.courses.find((c) => c.id === enr.courseId);
    if (course && categoryCounts[course.category] !== undefined) {
      categoryCounts[course.category] += 1;
    }
  }

  const totalSimulatedPledgedPKR = db.campaigns.reduce((acc, c) => acc + c.pledgedPKR, 0);
  const totalCampaignGoalPKR = db.campaigns.reduce((acc, c) => acc + c.goalPKR, 0);

  return {
    totalBeneficiaries: beneficiaries.length,
    enrolledLearners: uniqueEnrolledLearners.size,
    coursesCompleted: completedEnrollments.length,
    applicationsSubmitted: submittedApps.length,
    applicationsApproved: approvedApps.length,
    activeLearningPrograms: db.courses.filter((c) => c.published).length,
    opportunitiesPublished: db.opportunities.filter((o) => o.verificationStatus !== 'Flagged for Review').length,
    opportunitiesSavedOrAccessed: db.savedOpportunities.length,
    voluntaryIncomeMilestonesReported: incomeMilestones.length,
    verifiedOrganizations: verifiedOrgs.length,
    totalSimulatedPledgedPKR,
    totalCampaignGoalPKR,
    isDemoDataset: db.platformSettings.demoModeEnabled,
    categoryBreakdown: Object.entries(categoryCounts).map(([name, value]) => ({ name, value })),
    journeyBreakdown: [
      { stage: 'Registered', count: beneficiaries.length },
      { stage: 'Assessed', count: db.assessments.length },
      { stage: 'AI Plan', count: db.personalizedPlans.length },
      { stage: 'Enrolled', count: uniqueEnrolledLearners.size },
      { stage: 'Income Milestone', count: incomeMilestones.length },
    ],
  };
}
