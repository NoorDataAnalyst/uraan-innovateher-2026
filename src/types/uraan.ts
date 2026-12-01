export type UserRole = 'beneficiary' | 'donor' | 'ngo' | 'admin';

export type LanguageCode = 'en' | 'ur';

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Approved'
  | 'Rejected'
  | 'Completed'
  | 'Withdrawn';

export type OrganizationVerificationStatus =
  | 'Pending'
  | 'Verified'
  | 'Rejected'
  | 'Suspended';

export type ResourceVerificationStatus =
  | 'Verified Official Helpline'
  | 'Verified Partner'
  | 'Illustrative Sample (Demo Data)'
  | 'Suspended';

export interface NotificationPrefs {
  inAppUpdates: boolean;
  opportunityAlerts: boolean;
  learningReminders: boolean;
  discreetTitlesOnly: boolean;
  externalEmailOptIn: boolean;
}

export interface UserPublic {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  language: LanguageCode;
  generalLocation?: string;
  ageConfirmed: boolean;
  privacyConsent: boolean;
  createdAt: string;
  accountStatus: 'active' | 'suspended';
  deletionRequested: boolean;
  discreetTabTitle: boolean;
  notificationPrefs: NotificationPrefs;
  isDemoAccount?: boolean;
}

export interface BeneficiaryProfile {
  userId: string;
  preferredLanguage: LanguageCode;
  generalLocation: string;
  preferredGoals: string[];
  voluntaryIncomePKR: number | null;
  incomeMilestoneNote: string;
  updatedAt: string;
}

export interface NeedsAssessment {
  id: string;
  userId: string;
  educationLevel: string;
  generalLocation: string;
  dependentChildren?: string;
  employmentStatus: string;
  dailyLearningHours: string;
  hasIndependentIncome: string;
  needsImmediateFinancialAid: string;
  hasSmartphone: string;
  internetAccess: string;
  supportTypesHelpful: string[];
  existingSkills: string[];
  otherSkillNote?: string;
  learningInterests: string[];
  supportRequirements: string[];
  immediateSafetyFlag: boolean;
  updatedAt: string;
}

export interface RecommendedCourseMatch {
  courseId: string;
  title: string;
  reason: string;
}

export interface PersonalizedPlan {
  id: string;
  userId: string;
  generatedAt: string;
  source: 'gemini-4-hydrogen';
  summaryEn: string;
  summaryUr: string;
  recommendedSkills: string[];
  recommendedCourses: RecommendedCourseMatch[];
  estimatedDuration: string;
  requiredResources: string[];
  employmentPathways: string[];
  homeBasedBusinessIdeas: string[];
  incomeGeneratingOpportunities: string[];
  relevantAssistancePrograms: string[];
  suggestedNextSteps: string[];
  suitabilityExplanations: string[];
  disclaimer: string;
  personalNotes?: string;
}

export interface AdminMessage {
  id: string;
  senderRole: 'admin' | 'beneficiary';
  senderLabel: string;
  text: string;
  createdAt: string;
}

export interface AssistanceApplication {
  id: string;
  userId: string;
  preferredName: string;
  generalLocation: string;
  assistanceType: string;
  needsExplanation: string;
  dependentsCount?: string;
  urgencyLevel: 'Standard' | 'Urgent' | 'Critical';
  estimatedAmountPKR: number;
  approvedAmountPKR?: number;
  distributedAmountPKR?: number;
  preferredContactMethod: string;
  status: ApplicationStatus;
  decisionReason?: string;
  appealNote?: string;
  adminMessages: AdminMessage[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface Campaign {
  id: string;
  title: string;
  category: string;
  description: string;
  goalPKR: number;
  pledgedPKR: number;
  disbursedPKR: number;
  beneficiariesTarget: number;
  status: 'Active' | 'Completed' | 'Paused';
  isDemoData: boolean;
  createdAt: string;
}

export interface Pledge {
  id: string;
  donorId: string;
  donorDisplayName: string;
  campaignId: string;
  campaignTitle: string;
  amountPKR: number;
  note?: string;
  status: 'Simulated Pledge Recorded';
  isSimulated: true;
  createdAt: string;
}

export interface OrganizationProgram {
  id: string;
  title: string;
  type: 'Assistance' | 'Training' | 'Service';
  description: string;
  generalLocation: string;
  availability: 'Open' | 'Waitlist' | 'Closed';
  updatedAt: string;
}

export interface OrganizationReferral {
  id: string;
  organizationId: string;
  referenceCode: string;
  serviceCategory: string;
  generalCity: string;
  urgency: 'Standard' | 'Priority';
  status: 'Pending' | 'Accepted' | 'In Progress' | 'Completed';
  notes: string;
  createdAt: string;
}

export interface Organization {
  id: string;
  ownerUserId: string;
  name: string;
  registrationType: string;
  city: string;
  description: string;
  focusAreas: string[];
  contactEmail: string;
  contactPhone: string;
  website?: string;
  verificationStatus: OrganizationVerificationStatus;
  verificationNotes?: string;
  programs: OrganizationProgram[];
  referrals: OrganizationReferral[];
  isDemoData: boolean;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface CourseLesson {
  id: string;
  title: string;
  titleUr: string;
  durationMinutes: number;
  contentEn: string;
  contentUr: string;
  practicalExercise: string;
  practicalExerciseUr: string;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface Course {
  id: string;
  title: string;
  titleUr: string;
  category: 'Digital Skills' | 'Vocational Skills' | 'Entrepreneurship';
  subcategory: string;
  difficulty: 'Beginner' | 'Intermediate';
  estimatedDuration: string;
  description: string;
  descriptionUr: string;
  learningObjectives: string[];
  modules: CourseModule[];
  quiz: QuizQuestion[];
  published: boolean;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  completedLessonIds: string[];
  quizScore?: number;
  quizPassed: boolean;
  certificateIssuedAt?: string;
  certificateCode?: string;
  enrolledAt: string;
  updatedAt: string;
}

export interface Opportunity {
  id: string;
  title: string;
  employer: string;
  category:
    | 'Remote Jobs'
    | 'Freelancing'
    | 'Part-Time Jobs'
    | 'Work From Home'
    | 'Internships'
    | 'Vocational Work'
    | 'Small Business';
  description: string;
  requiredSkills: string[];
  experienceLevel: 'No Experience Needed' | 'Beginner' | 'Intermediate';
  workType: 'Remote' | 'Home-Based' | 'Flexible' | 'On-Site';
  location: string;
  compensationInfo: string;
  applicationInstructions: string;
  applicationLink?: string;
  verificationStatus: 'Demo Listing' | 'Admin Approved' | 'Flagged for Review';
  isDemoData: boolean;
  reportedCount: number;
  createdAt: string;
}

export interface SavedOpportunity {
  id: string;
  userId: string;
  opportunityId: string;
  savedAt: string;
}

export interface SupportResource {
  id: string;
  name: string;
  category:
    | "Women's Protection"
    | 'Legal Aid'
    | 'Domestic Violence Support'
    | 'Emergency Assistance'
    | 'Shelters'
    | 'Psychological Counselling'
    | 'Healthcare'
    | 'Vocational Training'
    | 'Childcare Assistance';
  description: string;
  servicesOffered: string[];
  generalLocation: string;
  contactDetails: string;
  officialWebsite?: string;
  availabilityInfo: string;
  verificationStatus: ResourceVerificationStatus;
  isEmergency: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'account' | 'learning' | 'opportunity' | 'assistance';
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  safetyTriggered?: boolean;
  createdAt: string;
}

export interface AdminAction {
  id: string;
  adminUserId: string;
  adminLabel: string;
  actionType: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface PlatformSettings {
  demoModeEnabled: boolean;
  aiAssistantEnabled: boolean;
  scamGuidanceNotice: string;
  announcementBanner: string;
  updatedAt: string;
}

export interface AggregateImpactStats {
  totalBeneficiaries: number;
  enrolledLearners: number;
  coursesCompleted: number;
  applicationsSubmitted: number;
  applicationsApproved: number;
  activeLearningPrograms: number;
  opportunitiesPublished: number;
  opportunitiesSavedOrAccessed: number;
  voluntaryIncomeMilestonesReported: number;
  verifiedOrganizations: number;
  totalSimulatedPledgedPKR: number;
  totalCampaignGoalPKR: number;
  isDemoDataset: boolean;
  categoryBreakdown: { name: string; value: number }[];
  journeyBreakdown: { stage: string; count: number }[];
}
