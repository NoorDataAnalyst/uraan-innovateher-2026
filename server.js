// server.ts
import "dotenv/config";
import express from "express";
import path2 from "node:path";

// server/auth.ts
import crypto from "node:crypto";
var FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? process.env.SESSION_SECRET : FALLBACK_SECRET;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}
function signSessionToken(userId, role) {
  const payload = {
    userId,
    role,
    exp: Date.now() + 1e3 * 60 * 60 * 24
    // 24 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifySessionToken(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!decoded.userId || !decoded.role || typeof decoded.exp !== "number") {
      return null;
    }
    if (Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// server/db.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// server/seedData.ts
function createSeedDatabase() {
  const demoPass = hashPassword("UraanDemo2026!");
  const users = [
    // 5 Fictional Beneficiaries
    {
      id: "ben-1",
      displayName: "Ayesha K. (Demo)",
      email: "ayesha.demo@uraan.example",
      passwordHash: demoPass,
      role: "beneficiary",
      language: "ur",
      generalLocation: "Lahore, Punjab",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-05T09:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ben-2",
      displayName: "Sana M. (Demo)",
      email: "sana.demo@uraan.example",
      passwordHash: demoPass,
      role: "beneficiary",
      language: "en",
      generalLocation: "Karachi, Sindh",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-12T11:30:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: true,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ben-3",
      displayName: "Hina R. (Demo)",
      email: "hina.demo@uraan.example",
      passwordHash: demoPass,
      role: "beneficiary",
      language: "ur",
      generalLocation: "Rawalpindi, Punjab",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-18T14:15:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: false,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ben-4",
      displayName: "Nadia T. (Demo)",
      email: "nadia.demo@uraan.example",
      passwordHash: demoPass,
      role: "beneficiary",
      language: "en",
      generalLocation: "Multan, Punjab",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-11-01T08:45:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ben-5",
      displayName: "Zainab F. (Demo)",
      email: "zainab.demo@uraan.example",
      passwordHash: demoPass,
      role: "beneficiary",
      language: "ur",
      generalLocation: "Peshawar, KP",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-11-08T10:20:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: true,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    // 3 Fictional Donors
    {
      id: "donor-1",
      displayName: "Tariq Mahmood (Demo Donor)",
      email: "donor.demo@uraan.example",
      passwordHash: demoPass,
      role: "donor",
      language: "en",
      generalLocation: "Islamabad",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-03T10:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "donor-2",
      displayName: "Farah Siddiqui (Demo Donor)",
      email: "farah.donor@uraan.example",
      passwordHash: demoPass,
      role: "donor",
      language: "en",
      generalLocation: "Lahore",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-15T12:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "donor-3",
      displayName: "Kamran & Family Fund (Demo)",
      email: "kamran.donor@uraan.example",
      passwordHash: demoPass,
      role: "donor",
      language: "en",
      generalLocation: "Karachi",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-11-02T16:30:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    // 3 Fictional NGO Accounts
    {
      id: "ngo-1",
      displayName: "Roshni Craft & Skills Collective",
      email: "ngo.demo@uraan.example",
      passwordHash: demoPass,
      role: "ngo",
      language: "en",
      generalLocation: "Lahore, Punjab",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-02T09:30:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ngo-2",
      displayName: "Sahara Legal & Family Guidance Center",
      email: "sahara.ngo@uraan.example",
      passwordHash: demoPass,
      role: "ngo",
      language: "en",
      generalLocation: "Karachi, Sindh",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-10T11:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    {
      id: "ngo-3",
      displayName: "Umeed Digital Literacy Initiative",
      email: "umeed.ngo@uraan.example",
      passwordHash: demoPass,
      role: "ngo",
      language: "en",
      generalLocation: "Multan, Punjab",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-11-12T15:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    },
    // Demo Administrator
    {
      id: "admin-1",
      displayName: "Uraan Program Administrator",
      email: "admin.demo@uraan.example",
      passwordHash: demoPass,
      role: "admin",
      language: "en",
      generalLocation: "Pakistan Program Office",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: "2026-10-01T08:00:00Z",
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: false,
        learningReminders: false,
        discreetTitlesOnly: false,
        externalEmailOptIn: false
      },
      isDemoAccount: true
    }
  ];
  const beneficiaryProfiles = [
    {
      userId: "ben-1",
      preferredLanguage: "ur",
      generalLocation: "Lahore, Punjab",
      preferredGoals: ["Home-based tailoring business", "Online selling on WhatsApp & Instagram"],
      voluntaryIncomePKR: 18500,
      incomeMilestoneNote: "Earned from first 6 custom stitched orders (Demo)",
      updatedAt: "2026-11-20T10:00:00Z"
    },
    {
      userId: "ben-2",
      preferredLanguage: "en",
      generalLocation: "Karachi, Sindh",
      preferredGoals: ["Remote virtual assistance", "Excel & data entry"],
      voluntaryIncomePKR: 25e3,
      incomeMilestoneNote: "Part-time remote administrative support (Demo)",
      updatedAt: "2026-11-18T12:00:00Z"
    },
    {
      userId: "ben-3",
      preferredLanguage: "ur",
      generalLocation: "Rawalpindi, Punjab",
      preferredGoals: ["Home baking & tiffin orders", "Basic budgeting"],
      voluntaryIncomePKR: null,
      incomeMilestoneNote: "",
      updatedAt: "2026-11-15T09:00:00Z"
    },
    {
      userId: "ben-4",
      preferredLanguage: "en",
      generalLocation: "Multan, Punjab",
      preferredGoals: ["Canva graphic design", "Freelancing"],
      voluntaryIncomePKR: 12e3,
      incomeMilestoneNote: "First social media flyer package (Demo)",
      updatedAt: "2026-11-22T14:00:00Z"
    },
    {
      userId: "ben-5",
      preferredLanguage: "ur",
      generalLocation: "Peshawar, KP",
      preferredGoals: ["Hand embroidery collective", "Pricing handmade work"],
      voluntaryIncomePKR: null,
      incomeMilestoneNote: "",
      updatedAt: "2026-11-24T11:00:00Z"
    }
  ];
  const assessments = [
    {
      id: "assess-1",
      userId: "ben-1",
      educationLevel: "Matriculation (Grade 10)",
      generalLocation: "Lahore, Punjab",
      dependentChildren: "2",
      employmentStatus: "Not currently employed",
      dailyLearningHours: "2\u20133 hours daily",
      hasIndependentIncome: "No independent income",
      needsImmediateFinancialAid: "Yes, for sewing equipment & household essentials",
      hasSmartphone: "Yes (Android smartphone)",
      internetAccess: "Mobile data (limited)",
      supportTypesHelpful: ["Skills development", "Home-based business", "Financial assistance"],
      existingSkills: ["Sewing and embroidery", "Communication"],
      learningInterests: ["Digital marketing", "Social media selling", "Pricing products"],
      supportRequirements: ["Financial assistance", "Skills development", "Home-based business"],
      immediateSafetyFlag: false,
      updatedAt: "2026-11-10T10:00:00Z"
    },
    {
      id: "assess-2",
      userId: "ben-2",
      educationLevel: "Bachelor\u2019s Degree",
      generalLocation: "Karachi, Sindh",
      dependentChildren: "1",
      employmentStatus: "Part-time / irregular",
      dailyLearningHours: "3\u20134 hours daily",
      hasIndependentIncome: "Limited irregular income",
      needsImmediateFinancialAid: "Not urgent",
      hasSmartphone: "Yes + Shared Laptop",
      internetAccess: "Home Wi-Fi",
      supportTypesHelpful: ["Employment", "Skills development"],
      existingSkills: ["Computer skills", "Writing and content creation", "Data entry"],
      learningInterests: ["Virtual assistance", "Microsoft Excel", "Freelancing"],
      supportRequirements: ["Skills development", "Employment"],
      immediateSafetyFlag: false,
      updatedAt: "2026-11-11T11:00:00Z"
    }
  ];
  const personalizedPlans = [
    {
      id: "plan-1",
      userId: "ben-1",
      generatedAt: "2026-11-10T10:05:00Z",
      source: "gemini-4-hydrogen",
      summaryEn: "Because you already have sewing experience, a smartphone, and 2\u20133 hours daily while caring for two children, your strongest near-term path is pairing home-based tailoring with simple Urdu social media selling and transparent pricing.",
      summaryUr: "\u0686\u0648\u0646\u06A9\u06C1 \u0622\u067E \u06A9\u06D2 \u067E\u0627\u0633 \u0633\u0644\u0627\u0626\u06CC \u06A9\u0627 \u062A\u062C\u0631\u0628\u06C1\u060C \u0627\u0633\u0645\u0627\u0631\u0679 \u0641\u0648\u0646 \u0627\u0648\u0631 \u0631\u0648\u0632\u0627\u0646\u06C1 2 \u0633\u06D2 3 \u06AF\u06BE\u0646\u0679\u06D2 \u0645\u0648\u062C\u0648\u062F \u06C1\u06CC\u06BA\u060C \u0622\u067E \u06A9\u06D2 \u0644\u06CC\u06D2 \u0628\u06C1\u062A\u0631\u06CC\u0646 \u0631\u0627\u0633\u062A\u06C1 \u06AF\u06BE\u0631 \u0633\u06D2 \u0633\u0644\u0627\u0626\u06CC \u06A9\u06D2 \u06A9\u0627\u0645 \u06A9\u0648 \u0633\u0648\u0634\u0644 \u0645\u06CC\u0688\u06CC\u0627 \u0633\u06CC\u0644\u0646\u06AF \u0627\u0648\u0631 \u062F\u0631\u0633\u062A \u0642\u06CC\u0645\u062A \u0645\u0642\u0631\u0631 \u06A9\u0631\u0646\u06D2 \u06A9\u06CC \u0645\u06C1\u0627\u0631\u062A \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u062C\u0648\u0691\u0646\u0627 \u06C1\u06D2\u06D4",
      recommendedSkills: [
        "Home-Based Tailoring Business Setup",
        "WhatsApp Business Catalog & Photography",
        "Product Pricing & Household Budgeting"
      ],
      recommendedCourses: [
        {
          courseId: "course-voc-1",
          title: "Modern Tailoring & Alteration Micro-Enterprise",
          reason: "Builds directly on your existing sewing skill for neighborhood and boutique orders."
        },
        {
          courseId: "course-ent-3",
          title: "Social Media Selling via WhatsApp & Instagram",
          reason: "Designed for mobile-only users with limited data to take local orders safely."
        },
        {
          courseId: "course-ent-2",
          title: "Pricing Handmade Products & Basic Bookkeeping",
          reason: "Helps ensure every stitching order generates clear profit after fabric and electricity costs."
        }
      ],
      estimatedDuration: "6\u20138 weeks at 2\u20133 hours per day",
      requiredResources: [
        "Existing smartphone with WhatsApp Business (free)",
        "Natural window lighting for clean garment photos",
        "A simple ruled notebook to track material costs and advance deposits"
      ],
      employmentPathways: [
        "Home-based custom stitching & alterations for neighborhood clients",
        "Piece-rate boutique tailoring collaboration with verified local women-led collectives"
      ],
      homeBasedBusinessIdeas: [
        "School uniform & women\u2019s everyday kurti alteration service with transparent fixed rates",
        "Pre-order Eid & seasonal embroidered dupattas sold via neighborhood WhatsApp groups"
      ],
      incomeGeneratingOpportunities: [
        "Explore the Demo Listing: Boutique Stitching Partner (Lahore) in Find Opportunities",
        "Apply for small tool-kit assistance via Uraan Financial Assistance (human-reviewed)"
      ],
      relevantAssistancePrograms: [
        "Uraan Micro-Enterprise Equipment Support (requires application review; never guaranteed)",
        "Vocational Craft & Skills Training referrals via verified Lahore partners"
      ],
      suggestedNextSteps: [
        "Start Module 1 of Modern Tailoring & Alteration Micro-Enterprise today (20 minutes).",
        "Take photos of 3 sample garments you have stitched in bright daylight.",
        "If you need a sewing machine motor or initial fabric stock, save or submit an Assistance Application."
      ],
      suitabilityExplanations: [
        "All recommended modules work smoothly on an Android phone without requiring a laptop.",
        "Home-based scheduling lets you work flexibly around your children\u2019s routine."
      ],
      disclaimer: "This empowerment plan is an AI-assisted educational guide. It does not guarantee income, employment, or financial grant approval.",
      personalNotes: "Focus on uniform alterations first before Eid orders."
    }
  ];
  const courses = [
    {
      id: "course-dig-1",
      title: "Computer & Smartphone Fundamentals for Work",
      titleUr: "\u06A9\u0627\u0645 \u06A9\u06D2 \u0644\u06CC\u06D2 \u06A9\u0645\u067E\u06CC\u0648\u0679\u0631 \u0627\u0648\u0631 \u0627\u0633\u0645\u0627\u0631\u0679 \u0641\u0648\u0646 \u06A9\u06D2 \u0628\u0646\u06CC\u0627\u062F\u06CC \u0627\u0635\u0648\u0644",
      category: "Digital Skills",
      subcategory: "Computer fundamentals",
      difficulty: "Beginner",
      estimatedDuration: "3 hours \xB7 2 modules",
      description: "Learn file organization, safe passwords, email etiquette, and Google Docs on phone or computer.",
      descriptionUr: "\u0641\u0627\u0626\u0644\u0648\u06BA \u06A9\u06CC \u062A\u0631\u062A\u06CC\u0628\u060C \u0645\u062D\u0641\u0648\u0638 \u067E\u0627\u0633 \u0648\u0631\u0688\u0632\u060C \u0627\u06CC \u0645\u06CC\u0644 \u06A9\u0627 \u0637\u0631\u06CC\u0642\u06C1 \u0627\u0648\u0631 \u06AF\u0648\u06AF\u0644 \u0688\u0627\u06A9\u0633 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Create and organize folders, PDFs, and cloud documents safely",
        "Set strong private passwords and protect personal accounts",
        "Write clear, polite professional emails"
      ],
      published: true,
      createdAt: "2026-10-01T00:00:00Z",
      modules: [
        {
          id: "m-dig-1-1",
          title: "Digital Confidence & Privacy Basics",
          lessons: [
            {
              id: "l-dig-1-1",
              title: "Organizing Files, Photos & PDFs Safely",
              titleUr: "\u0641\u0627\u0626\u0644\u0648\u06BA\u060C \u062A\u0635\u0627\u0648\u06CC\u0631 \u0627\u0648\u0631 \u067E\u06CC \u0688\u06CC \u0627\u06CC\u0641 \u06A9\u0648 \u0645\u062D\u0641\u0648\u0638 \u0637\u0631\u06CC\u0642\u06D2 \u0633\u06D2 \u062A\u0631\u062A\u06CC\u0628 \u062F\u06CC\u0646\u0627",
              durationMinutes: 20,
              contentEn: 'Every digital skill begins with staying organized. Create separate folders for "Certificates", "Work Samples", and "Budgets". On Android phones, use Google Files or Google Drive to convert photos of your handwritten notes or work samples into clean single PDF files. Always lock your phone with a private PIN and avoid saving work passwords on shared devices.',
              contentUr: "\u06C1\u0631 \u0688\u06CC\u062C\u06CC\u0679\u0644 \u0645\u06C1\u0627\u0631\u062A \u06A9\u06CC \u0634\u0631\u0648\u0639\u0627\u062A \u062A\u0631\u062A\u06CC\u0628 \u0633\u06D2 \u06C1\u0648\u062A\u06CC \u06C1\u06D2\u06D4 \u0627\u067E\u0646\u06D2 \u0641\u0648\u0646 \u06CC\u0627 \u06A9\u0645\u067E\u06CC\u0648\u0679\u0631 \u0645\u06CC\u06BA \u0633\u0631\u0679\u06CC\u0641\u06A9\u06CC\u0679\u0633\u060C \u06A9\u0627\u0645 \u06A9\u06D2 \u0646\u0645\u0648\u0646\u0648\u06BA \u0627\u0648\u0631 \u0628\u062C\u0679 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0627\u0644\u06AF \u0641\u0648\u0644\u0688\u0631 \u0628\u0646\u0627\u0626\u06CC\u06BA\u06D4 \u0627\u06CC\u0646\u0688\u0631\u0627\u0626\u06CC\u0688 \u0641\u0648\u0646 \u067E\u0631 \u06AF\u0648\u06AF\u0644 \u0688\u0631\u0627\u0626\u06CC\u0648 \u06A9\u06CC \u0645\u062F\u062F \u0633\u06D2 \u0627\u067E\u0646\u06D2 \u06A9\u0627\u0645 \u06A9\u06CC \u062A\u0635\u0627\u0648\u06CC\u0631 \u06A9\u0648 \u0635\u0627\u0641 \u067E\u06CC \u0688\u06CC \u0627\u06CC\u0641 \u0641\u0627\u0626\u0644 \u0645\u06CC\u06BA \u062A\u0628\u062F\u06CC\u0644 \u06A9\u0631\u06CC\u06BA \u0627\u0648\u0631 \u06C1\u0645\u06CC\u0634\u06C1 \u0646\u062C\u06CC \u067E\u0627\u0633 \u0648\u0631\u0688 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06A9\u0631\u06CC\u06BA\u06D4",
              practicalExercise: "Create 3 folders on your device or Drive and save one sample document or photo as a PDF.",
              practicalExerciseUr: "\u0627\u067E\u0646\u06D2 \u0641\u0648\u0646 \u0645\u06CC\u06BA 3 \u0641\u0648\u0644\u0688\u0631 \u0628\u0646\u0627\u0626\u06CC\u06BA \u0627\u0648\u0631 \u0627\u06CC\u06A9 \u06A9\u0627\u0645 \u06A9\u06CC \u062A\u0635\u0648\u06CC\u0631 \u06A9\u0648 \u067E\u06CC \u0688\u06CC \u0627\u06CC\u0641 \u06A9\u06D2 \u0637\u0648\u0631 \u067E\u0631 \u0645\u062D\u0641\u0648\u0638 \u06A9\u0631\u06CC\u06BA\u06D4"
            },
            {
              id: "l-dig-1-2",
              title: "Writing Professional Emails & Messages",
              titleUr: "\u067E\u06CC\u0634\u06C1 \u0648\u0631\u0627\u0646\u06C1 \u0627\u06CC \u0645\u06CC\u0644 \u0627\u0648\u0631 \u067E\u06CC\u063A\u0627\u0645\u0627\u062A \u0644\u06A9\u06BE\u0646\u06D2 \u06A9\u0627 \u0637\u0631\u06CC\u0642\u06C1",
              durationMinutes: 25,
              contentEn: 'A clear message builds immediate trust with employers and clients. Include four simple parts: (1) A clear subject line, (2) A respectful greeting ("Assalam-o-Alaikum" or "Dear Hiring Team"), (3) Two short sentences explaining what you can do, and (4) Your preferred contact method. Never share your CNIC number, home address, or bank PIN in an initial inquiry.',
              contentUr: "\u0648\u0627\u0636\u062D \u0627\u0648\u0631 \u0628\u0627\u0648\u0642\u0627\u0631 \u067E\u06CC\u063A\u0627\u0645 \u06A9\u0644\u0627\u0626\u0646\u0679 \u06CC\u0627 \u0622\u062C\u0631 \u06A9\u0627 \u0627\u0639\u062A\u0645\u0627\u062F \u062C\u06CC\u062A\u062A\u0627 \u06C1\u06D2\u06D4 \u06C1\u0631 \u0627\u06CC \u0645\u06CC\u0644 \u0645\u06CC\u06BA \u0686\u0627\u0631 \u062D\u0635\u06D2 \u0634\u0627\u0645\u0644 \u06A9\u0631\u06CC\u06BA: \u0648\u0627\u0636\u062D \u0639\u0646\u0648\u0627\u0646\u060C \u0627\u062D\u062A\u0631\u0627\u0645 \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u0633\u0644\u0627\u0645\u060C \u0627\u067E\u0646\u06CC \u0645\u06C1\u0627\u0631\u062A \u06A9\u0627 \u0645\u062E\u062A\u0635\u0631 \u062A\u0639\u0627\u0631\u0641\u060C \u0627\u0648\u0631 \u0631\u0627\u0628\u0637\u06D2 \u06A9\u0627 \u0645\u062D\u0641\u0648\u0638 \u0637\u0631\u06CC\u0642\u06C1\u06D4 \u0627\u0628\u062A\u062F\u0627\u0626\u06CC \u067E\u06CC\u063A\u0627\u0645 \u0645\u06CC\u06BA \u06A9\u0628\u06BE\u06CC \u0634\u0646\u0627\u062E\u062A\u06CC \u06A9\u0627\u0631\u0688 \u0646\u0645\u0628\u0631 \u06CC\u0627 \u06AF\u06BE\u0631 \u06A9\u0627 \u067E\u062A\u06C1 \u0646\u06C1 \u0644\u06A9\u06BE\u06CC\u06BA\u06D4",
              practicalExercise: "Draft a 4-line introductory email introducing one skill you offer.",
              practicalExerciseUr: "\u0627\u067E\u0646\u06CC \u0627\u06CC\u06A9 \u0645\u06C1\u0627\u0631\u062A \u06A9\u06D2 \u062A\u0639\u0627\u0631\u0641 \u067E\u0631 \u0645\u0628\u0646\u06CC 4 \u0633\u0637\u0631\u0648\u06BA \u06A9\u0627 \u067E\u06CC\u0634\u06C1 \u0648\u0631\u0627\u0646\u06C1 \u067E\u06CC\u063A\u0627\u0645 \u0644\u06A9\u06BE\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-1-1",
          question: "Which information should NEVER be shared in an initial job inquiry message?",
          options: ["Your core skill", "Your CNIC number and home address", "Your preferred work hours"],
          correctIndex: 1
        },
        {
          id: "q-dig-1-2",
          question: "What is the safest way to use a shared family device for learning?",
          options: ["Stay signed in everywhere", "Log out after sessions and use private PINs", "Share your password"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-dig-2",
      title: "Microsoft Excel & Practical Data Entry",
      titleUr: "\u0645\u0627\u0626\u06CC\u06A9\u0631\u0648\u0633\u0627\u0641\u0679 \u0627\u06CC\u06A9\u0633\u0644 \u0627\u0648\u0631 \u0688\u06CC\u0679\u0627 \u0627\u0646\u0679\u0631\u06CC \u06A9\u06CC \u0628\u0646\u06CC\u0627\u062F\u06CC \u0645\u06C1\u0627\u0631\u062A",
      category: "Digital Skills",
      subcategory: "Microsoft Excel & Data entry",
      difficulty: "Beginner",
      estimatedDuration: "4 hours \xB7 2 modules",
      description: "Master spreadsheets, SUM/AVERAGE formulas, clean tables, and error-free data entry workflows.",
      descriptionUr: "\u0627\u0633\u067E\u0631\u06CC\u0688\u0634\u06CC\u0679\u060C \u0628\u0646\u06CC\u0627\u062F\u06CC \u0641\u0627\u0631\u0645\u0648\u0644\u06D2 \u0627\u0648\u0631 \u062F\u0631\u0633\u062A \u0688\u06CC\u0679\u0627 \u0627\u0646\u0679\u0631\u06CC \u06A9\u0627 \u0639\u0645\u0644\u06CC \u0637\u0631\u06CC\u0642\u06C1 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Format columns, dates, and PKR currency cells cleanly",
        "Use SUM, COUNT, and AVERAGE formulas for budgets and invoices",
        "Check spreadsheets for duplicate or missing entries"
      ],
      published: true,
      createdAt: "2026-10-02T00:00:00Z",
      modules: [
        {
          id: "m-dig-2-1",
          title: "Spreadsheets Without Fear",
          lessons: [
            {
              id: "l-dig-2-1",
              title: "Rows, Columns & Essential Formulas (SUM, AVERAGE)",
              titleUr: "\u0642\u0637\u0627\u0631\u06CC\u06BA\u060C \u06A9\u0627\u0644\u0645 \u0627\u0648\u0631 \u0628\u0646\u06CC\u0627\u062F\u06CC \u0641\u0627\u0631\u0645\u0648\u0644\u06D2",
              durationMinutes: 30,
              contentEn: "Spreadsheets are digital ledgers used by offices, online stores, and home businesses. Each box is a cell (like B2). Typing =SUM(B2:B10) automatically adds all numbers from B2 to B10. Using Google Sheets on a phone gives you the exact same formulas for free.",
              contentUr: "\u0627\u0633\u067E\u0631\u06CC\u0688\u0634\u06CC\u0679 \u0627\u06CC\u06A9 \u0688\u06CC\u062C\u06CC\u0679\u0644 \u06A9\u06BE\u0627\u062A\u06C1 \u06C1\u06D2\u06D4 \u06C1\u0631 \u062E\u0627\u0646\u06C1 \u0627\u06CC\u06A9 \u0633\u06CC\u0644 \u06A9\u06C1\u0644\u0627\u062A\u0627 \u06C1\u06D2\u06D4 \u0627\u06AF\u0631 \u0622\u067E =SUM(B2:B10) \u0644\u06A9\u06BE\u06CC\u06BA \u062A\u0648 \u062A\u0645\u0627\u0645 \u0631\u0642\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0637\u0631\u06CC\u0642\u06D2 \u0633\u06D2 \u062C\u0645\u0639 \u06C1\u0648 \u062C\u0627\u062A\u06CC \u06C1\u06D2\u06D4 \u06AF\u0648\u06AF\u0644 \u0634\u06CC\u0679\u0633 \u06A9\u06D2 \u0630\u0631\u06CC\u0639\u06D2 \u0622\u067E \u0645\u0648\u0628\u0627\u0626\u0644 \u0641\u0648\u0646 \u067E\u0631 \u0628\u06BE\u06CC \u06CC\u06C1\u06CC \u06A9\u0627\u0645 \u0645\u0641\u062A \u06A9\u0631 \u0633\u06A9\u062A\u06CC \u06C1\u06CC\u06BA\u06D4",
              practicalExercise: "Create a 5-row expense sheet using =SUM() to total your weekly items.",
              practicalExerciseUr: "5 \u0627\u0634\u06CC\u0627\u0621 \u06A9\u0627 \u06C1\u0641\u062A\u06C1 \u0648\u0627\u0631 \u062D\u0633\u0627\u0628 \u0628\u0646\u0627\u0626\u06CC\u06BA \u0627\u0648\u0631 =SUM() \u0641\u0627\u0631\u0645\u0648\u0644\u06D2 \u0633\u06D2 \u06A9\u0644 \u0631\u0642\u0645 \u0646\u06A9\u0627\u0644\u06CC\u06BA\u06D4"
            },
            {
              id: "l-dig-2-2",
              title: "Accuracy Checks for Remote Data Entry",
              titleUr: "\u0631\u06CC\u0645\u0648\u0679 \u0688\u06CC\u0679\u0627 \u0627\u0646\u0679\u0631\u06CC \u0645\u06CC\u06BA \u062F\u0631\u0633\u062A\u06AF\u06CC \u062C\u0627\u0646\u0686\u0646\u06D2 \u06A9\u06D2 \u0637\u0631\u06CC\u0642\u06D2",
              durationMinutes: 25,
              contentEn: "Reliable data entry workers are valued for accuracy rather than speed alone. Keep date formats consistent (e.g., DD-MM-YYYY), remove extra spaces before names, and sort columns to spot blank cells before sending a file.",
              contentUr: "\u0627\u0686\u06BE\u06D2 \u0688\u06CC\u0679\u0627 \u0627\u0646\u0679\u0631\u06CC \u0648\u0631\u06A9\u0631 \u06A9\u06CC \u067E\u06C1\u0686\u0627\u0646 \u0631\u0641\u062A\u0627\u0631 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 \u062F\u0631\u0633\u062A\u06AF\u06CC \u06C1\u06D2\u06D4 \u062A\u0627\u0631\u06CC\u062E \u06A9\u0627 \u0627\u06CC\u06A9 \u06C1\u06CC \u0627\u0646\u062F\u0627\u0632 \u0631\u06A9\u06BE\u06CC\u06BA\u060C \u0646\u0627\u0645\u0648\u06BA \u06A9\u06D2 \u0634\u0631\u0648\u0639 \u0645\u06CC\u06BA \u0641\u0627\u0644\u062A\u0648 \u062C\u06AF\u06C1 \u0646\u06C1 \u0686\u06BE\u0648\u0691\u06CC\u06BA \u0627\u0648\u0631 \u0641\u0627\u0626\u0644 \u0628\u06BE\u06CC\u062C\u0646\u06D2 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u062E\u0627\u0644\u06CC \u062E\u0627\u0646\u06D2 \u0636\u0631\u0648\u0631 \u0686\u06CC\u06A9 \u06A9\u0631\u06CC\u06BA\u06D4",
              practicalExercise: "Review a 10-row sample table and standardize phone and date formats.",
              practicalExerciseUr: "10 \u0633\u0637\u0631\u0648\u06BA \u06A9\u06CC \u0641\u06C1\u0631\u0633\u062A \u0645\u06CC\u06BA \u062A\u0627\u0631\u06CC\u062E \u0627\u0648\u0631 \u0646\u0645\u0628\u0631 \u06A9\u06D2 \u0627\u0646\u062F\u0627\u0632 \u06A9\u0648 \u06CC\u06A9\u0633\u0627\u06BA \u0628\u0646\u0627\u0626\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-2-1",
          question: "Which formula adds values from cell C2 through C8?",
          options: ["=ADD(C2-C8)", "=SUM(C2:C8)", "=TOTAL(C2,C8)"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-dig-3",
      title: "Graphic Design Basics with Canva (Mobile & PC)",
      titleUr: "\u06A9\u06CC\u0646\u0648\u0627 \u06A9\u06D2 \u0630\u0631\u06CC\u0639\u06D2 \u06AF\u0631\u0627\u0641\u06A9 \u0688\u06CC\u0632\u0627\u0626\u0646 \u06A9\u06D2 \u0628\u0646\u06CC\u0627\u062F\u06CC \u0627\u0635\u0648\u0644",
      category: "Digital Skills",
      subcategory: "Graphic design",
      difficulty: "Beginner",
      estimatedDuration: "3.5 hours \xB7 2 modules",
      description: "Create clean flyers, social media posts, product price cards, and simple logos from a smartphone.",
      descriptionUr: "\u0627\u0633\u0645\u0627\u0631\u0679 \u0641\u0648\u0646 \u067E\u0631 \u067E\u0648\u0633\u0679\u0631\u0632\u060C \u0633\u0648\u0634\u0644 \u0645\u06CC\u0688\u06CC\u0627 \u067E\u0648\u0633\u0679\u0633 \u0627\u0648\u0631 \u067E\u0631\u0648\u0688\u06A9\u0679 \u06A9\u0627\u0631\u0688\u0632 \u0628\u0646\u0627\u0646\u0627 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Apply readable font hierarchy and balanced margins",
        "Design WhatsApp product catalogs and Instagram story cards",
        "Export high-resolution PNG and PDF printables"
      ],
      published: true,
      createdAt: "2026-10-03T00:00:00Z",
      modules: [
        {
          id: "m-dig-3-1",
          title: "Visual Balance & Mobile Canva Workflow",
          lessons: [
            {
              id: "l-dig-3-1",
              title: "Color Contrast, Fonts & Clean Margins",
              titleUr: "\u0631\u0646\u06AF\u0648\u06BA \u06A9\u0627 \u062A\u0636\u0627\u062F\u060C \u0641\u0648\u0646\u0679\u0633 \u0627\u0648\u0631 \u0635\u0627\u0641 \u062D\u0627\u0634\u06CC\u06C1",
              durationMinutes: 25,
              contentEn: "Good design feels calm and readable. Stick to two fonts maximum, keep at least 10% empty margin around the edges, and always place dark text on light backgrounds (or light text on dark backgrounds) so prices and phone numbers are effortless to read on small screens.",
              contentUr: "\u0627\u0686\u06BE\u0627 \u0688\u06CC\u0632\u0627\u0626\u0646 \u0633\u0627\u062F\u06C1 \u0627\u0648\u0631 \u067E\u0691\u06BE\u0646\u06D2 \u0645\u06CC\u06BA \u0622\u0633\u0627\u0646 \u06C1\u0648\u062A\u0627 \u06C1\u06D2\u06D4 \u0627\u06CC\u06A9 \u067E\u0648\u0633\u0679 \u0645\u06CC\u06BA \u0632\u06CC\u0627\u062F\u06C1 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 \u062F\u0648 \u0641\u0648\u0646\u0679\u0633 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06A9\u0631\u06CC\u06BA\u060C \u06A9\u0646\u0627\u0631\u0648\u06BA \u067E\u0631 \u0645\u0646\u0627\u0633\u0628 \u062E\u0627\u0644\u06CC \u062C\u06AF\u06C1 \u0686\u06BE\u0648\u0691\u06CC\u06BA \u0627\u0648\u0631 \u0631\u0646\u06AF\u0648\u06BA \u06A9\u0627 \u0627\u06CC\u0633\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0631\u06CC\u06BA \u062C\u0633 \u0633\u06D2 \u062A\u062D\u0631\u06CC\u0631 \u0648\u0627\u0636\u062D \u0646\u0638\u0631 \u0622\u0626\u06D2\u06D4",
              practicalExercise: "Design a clean 1-page price card for a home bakery or tailoring service.",
              practicalExerciseUr: "\u06AF\u06BE\u0631\u06CC\u0644\u0648 \u0633\u0644\u0627\u0626\u06CC \u06CC\u0627 \u0628\u06CC\u06A9\u0631\u06CC \u0633\u0631\u0648\u0633 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0627\u06CC\u06A9 \u0635\u0627\u0641 \u067E\u0631\u0627\u0626\u0633 \u06A9\u0627\u0631\u0688 \u0688\u06CC\u0632\u0627\u0626\u0646 \u06A9\u0631\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-3-1",
          question: "How many font families should a beginner flyer usually use?",
          options: ["At least 5 different decorative fonts", "1 to 2 clean, readable fonts", "A different font on every line"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-dig-4",
      title: "Content Writing & Urdu/English Copywriting",
      titleUr: "\u0645\u0648\u0627\u062F \u062A\u062D\u0631\u06CC\u0631 \u06A9\u0631\u0646\u0627 \u0627\u0648\u0631 \u06A9\u0627\u067E\u06CC \u0631\u0627\u0626\u0679\u0646\u06AF \u06A9\u06CC \u0645\u06C1\u0627\u0631\u062A",
      category: "Digital Skills",
      subcategory: "Content writing",
      difficulty: "Beginner",
      estimatedDuration: "4 hours \xB7 2 modules",
      description: "Write product descriptions, blog posts, and clear social media captions for local and remote clients.",
      descriptionUr: "\u0645\u0635\u0646\u0648\u0639\u0627\u062A \u06A9\u06CC \u062A\u0641\u0635\u06CC\u0644\u060C \u0628\u0644\u0627\u06AF\u0632 \u0627\u0648\u0631 \u0633\u0648\u0634\u0644 \u0645\u06CC\u0688\u06CC\u0627 \u06A9\u06CC\u067E\u0634\u0646 \u0644\u06A9\u06BE\u0646\u0627 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Structure clear headlines and benefit-focused product descriptions",
        "Edit grammar and simplify long paragraphs for mobile readers",
        "Build 3 writing samples without needing prior paid clients"
      ],
      published: true,
      createdAt: "2026-10-04T00:00:00Z",
      modules: [
        {
          id: "m-dig-4-1",
          title: "Writing for Real Readers",
          lessons: [
            {
              id: "l-dig-4-1",
              title: "Describing Products Clearly & Honestly",
              titleUr: "\u0645\u0635\u0646\u0648\u0639\u0627\u062A \u06A9\u06CC \u0648\u0627\u0636\u062D \u0627\u0648\u0631 \u0633\u0686\u06CC \u062A\u0641\u0635\u06CC\u0644 \u0644\u06A9\u06BE\u0646\u0627",
              durationMinutes: 25,
              contentEn: "Customers buy when questions are answered clearly: What is the material? What size or weight is it? How is it cared for? Who is it best for? Write short 2-line paragraphs and avoid exaggerated claims.",
              contentUr: "\u062E\u0631\u06CC\u062F\u0627\u0631 \u062A\u0628 \u0645\u0637\u0645\u0626\u0646 \u06C1\u0648\u062A\u0627 \u06C1\u06D2 \u062C\u0628 \u0627\u0633\u06D2 \u06A9\u067E\u0691\u06D2 \u06CC\u0627 \u0686\u06CC\u0632 \u06A9\u06CC \u06A9\u0648\u0627\u0644\u0679\u06CC\u060C \u0633\u0627\u0626\u0632\u060C \u0648\u0632\u0646 \u0627\u0648\u0631 \u062F\u06CC\u06A9\u06BE \u0628\u06BE\u0627\u0644 \u06A9\u06CC \u0645\u06A9\u0645\u0644 \u0627\u0648\u0631 \u0633\u0686\u06CC \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0645\u0644 \u062C\u0627\u0626\u06CC\u06BA\u06D4 \u06C1\u0645\u06CC\u0634\u06C1 \u0645\u062E\u062A\u0635\u0631 \u0627\u0648\u0631 \u0622\u0633\u0627\u0646 \u062C\u0645\u0644\u06D2 \u0644\u06A9\u06BE\u06CC\u06BA\u06D4",
              practicalExercise: "Write a 60-word description for a hand-embroidered shawl or homemade spice mix.",
              practicalExerciseUr: "\u06C1\u0627\u062A\u06BE \u06A9\u06CC \u06A9\u0691\u06BE\u0627\u0626\u06CC \u0648\u0627\u0644\u06CC \u0634\u0627\u0644 \u06CC\u0627 \u06AF\u06BE\u0631\u06CC\u0644\u0648 \u0645\u0635\u0627\u0644\u062D\u06D2 \u06A9\u06CC 60 \u0627\u0644\u0641\u0627\u0638 \u067E\u0631 \u0645\u0634\u062A\u0645\u0644 \u062A\u0641\u0635\u06CC\u0644 \u0644\u06A9\u06BE\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-4-1",
          question: "What makes a product description trustworthy?",
          options: ["Honest material, size, and care details", "All-caps exclamation marks", "Vague promises"],
          correctIndex: 0
        }
      ]
    },
    {
      id: "course-dig-5",
      title: "Freelancing Foundations & Safe Client Work",
      titleUr: "\u0641\u0631\u06CC \u0644\u0627\u0646\u0633\u0646\u06AF \u06A9\u06D2 \u0628\u0646\u06CC\u0627\u062F\u06CC \u0627\u0635\u0648\u0644 \u0627\u0648\u0631 \u0645\u062D\u0641\u0648\u0638 \u06A9\u0644\u0627\u0626\u0646\u0679 \u0648\u0631\u06A9",
      category: "Digital Skills",
      subcategory: "Freelancing & Virtual assistance",
      difficulty: "Intermediate",
      estimatedDuration: "5 hours \xB7 2 modules",
      description: "Understand how freelancing platforms work, build a simple portfolio, and stay protected from scams.",
      descriptionUr: "\u0641\u0631\u06CC \u0644\u0627\u0646\u0633\u0646\u06AF \u067E\u0644\u06CC\u0679 \u0641\u0627\u0631\u0645\u0632 \u06A9\u0627 \u0637\u0631\u06CC\u0642\u06C1 \u06A9\u0627\u0631\u060C \u067E\u0648\u0631\u0679 \u0641\u0648\u0644\u06CC\u0648 \u0628\u0646\u0627\u0646\u0627 \u0627\u0648\u0631 \u062F\u06BE\u0648\u06A9\u06C1 \u062F\u06C1\u06CC \u0633\u06D2 \u0628\u0686\u0627\u0624 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Create a clear service profile focused on one specific skill",
        "Recognize advance-fee and off-platform payment scams",
        "Set milestone expectations and realistic delivery timelines"
      ],
      published: true,
      createdAt: "2026-10-05T00:00:00Z",
      modules: [
        {
          id: "m-dig-5-1",
          title: "Starting Safely as a Freelancer",
          lessons: [
            {
              id: "l-dig-5-1",
              title: "How Freelancing Works & Red Flags to Avoid",
              titleUr: "\u0641\u0631\u06CC \u0644\u0627\u0646\u0633\u0646\u06AF \u06A9\u06CC\u0633\u06D2 \u06A9\u0627\u0645 \u06A9\u0631\u062A\u06CC \u06C1\u06D2 \u0627\u0648\u0631 \u06A9\u0646 \u062E\u0637\u0631\u0627\u062A \u0633\u06D2 \u0628\u0686\u0646\u0627 \u06C1\u06D2",
              durationMinutes: 30,
              contentEn: 'Legitimate employers and freelance platforms NEVER ask you to pay a "registration fee", "security deposit", or "training unlock fee" to receive a job. Always verify payment milestones before starting large assignments, and protect your personal home address.',
              contentUr: "\u062D\u0642\u06CC\u0642\u06CC \u06A9\u0644\u0627\u0626\u0646\u0679\u0633 \u06CC\u0627 \u0645\u0633\u062A\u0646\u062F \u0641\u0631\u06CC \u0644\u0627\u0646\u0633 \u067E\u0644\u06CC\u0679 \u0641\u0627\u0631\u0645 \u06A9\u0628\u06BE\u06CC \u0622\u067E \u0633\u06D2 \u06A9\u0627\u0645 \u062F\u06CC\u0646\u06D2 \u06A9\u06D2 \u0628\u062F\u0644\u06D2 \u0631\u062C\u0633\u0679\u0631\u06CC\u0634\u0646 \u0641\u06CC\u0633 \u06CC\u0627 \u0633\u06CC\u06A9\u06CC\u0648\u0631\u0679\u06CC \u0688\u067E\u0627\u0632\u0679 \u0646\u06C1\u06CC\u06BA \u0645\u0627\u0646\u06AF\u062A\u06D2\u06D4 \u06A9\u0627\u0645 \u0634\u0631\u0648\u0639 \u06A9\u0631\u0646\u06D2 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u0627\u062F\u0627\u0626\u06CC\u06AF\u06CC \u06A9\u06CC \u0634\u0631\u0627\u0626\u0637 \u0648\u0627\u0636\u062D \u0631\u06A9\u06BE\u06CC\u06BA\u06D4",
              practicalExercise: "Write a 3-point checklist you will use before accepting any online client.",
              practicalExerciseUr: "\u06A9\u0633\u06CC \u0628\u06BE\u06CC \u0622\u0646 \u0644\u0627\u0626\u0646 \u06A9\u0644\u0627\u0626\u0646\u0679 \u06A9\u0627 \u06A9\u0627\u0645 \u0642\u0628\u0648\u0644 \u06A9\u0631\u0646\u06D2 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u062C\u0627\u0646\u0686 \u06A9\u06D2 3 \u0646\u06A9\u0627\u062A \u062A\u062D\u0631\u06CC\u0631 \u06A9\u0631\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-5-1",
          question: 'If a "recruiter" asks for PKR 2,500 upfront to unlock remote typing work, what should you do?',
          options: ["Pay half first", "Decline immediately and report the listing as suspicious", "Send your CNIC photo"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-dig-6",
      title: "Digital Marketing & Local Brand Growth",
      titleUr: "\u0688\u06CC\u062C\u06CC\u0679\u0644 \u0645\u0627\u0631\u06A9\u06CC\u0679\u0646\u06AF \u0627\u0648\u0631 \u0645\u0642\u0627\u0645\u06CC \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u06A9\u06CC \u062A\u0631\u0648\u06CC\u062C",
      category: "Digital Skills",
      subcategory: "Digital marketing & Social media management",
      difficulty: "Beginner",
      estimatedDuration: "3.5 hours \xB7 2 modules",
      description: "Learn how small businesses grow organically using helpful posts, local search, and customer trust.",
      descriptionUr: "\u0645\u062E\u062A\u0635\u0631 \u0648\u06CC\u0688\u06CC\u0648\u0632\u060C \u062A\u0635\u0627\u0648\u06CC\u0631 \u0627\u0648\u0631 \u06AF\u0627\u06C1\u06A9\u0648\u06BA \u06A9\u06D2 \u0627\u0639\u062A\u0645\u0627\u062F \u06A9\u06D2 \u0630\u0631\u06CC\u0639\u06D2 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u0628\u0691\u06BE\u0627\u0646\u06D2 \u06A9\u06D2 \u0637\u0631\u06CC\u0642\u06D2\u06D4",
      learningObjectives: [
        "Plan a realistic 3-post-per-week content calendar",
        "Photograph crafts and food cleanly using daylight",
        "Track inquiries and repeat customers respectfully"
      ],
      published: true,
      createdAt: "2026-10-06T00:00:00Z",
      modules: [
        {
          id: "m-dig-6-1",
          title: "Consistent Storytelling Without Paid Ads",
          lessons: [
            {
              id: "l-dig-6-1",
              title: "Smartphone Photography by Window Light",
              titleUr: "\u06A9\u06BE\u0691\u06A9\u06CC \u06A9\u06CC \u0642\u062F\u0631\u062A\u06CC \u0631\u0648\u0634\u0646\u06CC \u0645\u06CC\u06BA \u0627\u0633\u0645\u0627\u0631\u0679 \u0641\u0648\u0646 \u0641\u0648\u0679\u0648\u06AF\u0631\u0627\u0641\u06CC",
              durationMinutes: 20,
              contentEn: "You do not need an expensive camera. Place your stitched garment, baked box, or handmade craft near a window during morning daylight, use a plain cream or wood background, wipe your phone lens, and keep the frame uncluttered.",
              contentUr: "\u0645\u06C1\u0646\u06AF\u06D2 \u06A9\u06CC\u0645\u0631\u06D2 \u06A9\u06CC \u0636\u0631\u0648\u0631\u062A \u0646\u06C1\u06CC\u06BA\u06D4 \u0627\u067E\u0646\u06CC \u062A\u06CC\u0627\u0631 \u06A9\u0631\u062F\u06C1 \u0686\u06CC\u0632 \u06A9\u0648 \u0635\u0628\u062D \u06A9\u06CC \u0642\u062F\u0631\u062A\u06CC \u0631\u0648\u0634\u0646\u06CC \u0645\u06CC\u06BA \u06A9\u06BE\u0691\u06A9\u06CC \u06A9\u06D2 \u067E\u0627\u0633 \u0633\u0627\u062F\u06C1 \u067E\u0633 \u0645\u0646\u0638\u0631 \u067E\u0631 \u0631\u06A9\u06BE\u06CC\u06BA\u060C \u0641\u0648\u0646 \u06A9\u0627 \u06A9\u06CC\u0645\u0631\u06C1 \u0635\u0627\u0641 \u06A9\u0631\u06CC\u06BA \u0627\u0648\u0631 \u0648\u0627\u0636\u062D \u062A\u0635\u0648\u06CC\u0631 \u0644\u06CC\u06BA\u06D4",
              practicalExercise: "Take 2 comparison photos of an everyday object: one under harsh ceiling light and one near window light.",
              practicalExerciseUr: "\u06A9\u0633\u06CC \u0686\u06CC\u0632 \u06A9\u06CC \u062F\u0648 \u062A\u0635\u0627\u0648\u06CC\u0631 \u0644\u06CC\u06BA: \u0627\u06CC\u06A9 \u06A9\u0645\u0631\u06D2 \u06A9\u06CC \u0644\u0627\u0626\u0679 \u0645\u06CC\u06BA \u0627\u0648\u0631 \u0627\u06CC\u06A9 \u06A9\u06BE\u0691\u06A9\u06CC \u06A9\u06CC \u0631\u0648\u0634\u0646\u06CC \u0645\u06CC\u06BA\u060C \u0627\u0648\u0631 \u0641\u0631\u0642 \u062F\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-dig-6-1",
          question: "Which lighting produces the clearest, most natural product photos on a smartphone?",
          options: ["Direct camera flash in a dark room", "Soft indirect daylight near a window", "Colored neon lights"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-voc-1",
      title: "Modern Tailoring & Alteration Micro-Enterprise",
      titleUr: "\u062C\u062F\u06CC\u062F \u0633\u0644\u0627\u0626\u06CC \u0627\u0648\u0631 \u0622\u0644\u0679\u0631\u06CC\u0634\u0646 \u06A9\u0627 \u06AF\u06BE\u0631\u06CC\u0644\u0648 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631",
      category: "Vocational Skills",
      subcategory: "Sewing",
      difficulty: "Beginner",
      estimatedDuration: "5 hours \xB7 2 modules",
      description: "Turn existing sewing ability into steady neighborhood income through accurate sizing, finishing, and repeat alteration services.",
      descriptionUr: "\u0633\u0644\u0627\u0626\u06CC \u06A9\u06CC \u0645\u06C1\u0627\u0631\u062A \u06A9\u0648 \u0628\u0627\u0642\u0627\u0639\u062F\u06C1 \u06AF\u06BE\u0631\u06CC\u0644\u0648 \u0622\u0645\u062F\u0646\u06CC \u0645\u06CC\u06BA \u062A\u0628\u062F\u06CC\u0644 \u06A9\u0631\u0646\u06D2 \u06A9\u06D2 \u0639\u0645\u0644\u06CC \u0637\u0631\u06CC\u0642\u06D2\u06D4",
      learningObjectives: [
        "Standardize measurements and avoid costly rework",
        "Offer quick-turnaround alteration tiers with clear rate cards",
        "Manage fabric scraps into sellable accessories"
      ],
      published: true,
      createdAt: "2026-10-07T00:00:00Z",
      modules: [
        {
          id: "m-voc-1-1",
          title: "Consistent Finishing & Order Tracking",
          lessons: [
            {
              id: "l-voc-1-1",
              title: "Measurement Cards & Zero-Confusion Orders",
              titleUr: "\u0646\u0627\u067E \u06A9\u06D2 \u06A9\u0627\u0631\u0688\u0632 \u0627\u0648\u0631 \u063A\u0644\u0637\u06CC \u0633\u06D2 \u067E\u0627\u06A9 \u0622\u0631\u0688\u0631 \u0633\u0633\u0679\u0645",
              durationMinutes: 25,
              contentEn: "Keep a small stitched tag or numbered paper card pinned to each customer fabric bundle with: Client Initials, Delivery Date, Key Measurements, and Advance Paid. Neat finishing inside seams (interlock or clean fold) is what turns a first-time buyer into a lifelong referrer.",
              contentUr: "\u06C1\u0631 \u06AF\u0627\u06C1\u06A9 \u06A9\u06D2 \u06A9\u067E\u0691\u06D2 \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u0627\u06CC\u06A9 \u0646\u0645\u0628\u0631 \u0648\u0627\u0644\u0627 \u067E\u0631\u0686\u06C1 \u0646\u062A\u06BE\u06CC \u06A9\u0631\u06CC\u06BA \u062C\u0633 \u067E\u0631 \u0646\u0627\u067E\u060C \u0648\u0627\u067E\u0633\u06CC \u06A9\u06CC \u062A\u0627\u0631\u06CC\u062E \u0627\u0648\u0631 \u067E\u06CC\u0634\u06AF\u06CC \u0631\u0642\u0645 \u062F\u0631\u062C \u06C1\u0648\u06D4 \u0627\u0646\u062F\u0631\u0648\u0646\u06CC \u0633\u0644\u0627\u0626\u06CC \u06A9\u06CC \u0635\u0641\u0627\u0626\u06CC \u06C1\u06CC \u06AF\u0627\u06C1\u06A9 \u06A9\u0648 \u062F\u0648\u0628\u0627\u0631\u06C1 \u0622\u067E \u06A9\u06D2 \u067E\u0627\u0633 \u0644\u0627\u062A\u06CC \u06C1\u06D2\u06D4",
              practicalExercise: "Design a 6-field measurement slip template in a notebook.",
              practicalExerciseUr: "\u0627\u067E\u0646\u06CC \u06A9\u0627\u067E\u06CC \u0645\u06CC\u06BA \u0646\u0627\u067E \u0627\u0648\u0631 \u062A\u0627\u0631\u06CC\u062E \u062F\u0631\u062C \u06A9\u0631\u0646\u06D2 \u06A9\u0627 \u0627\u06CC\u06A9 6 \u0646\u06A9\u0627\u062A\u06CC \u0641\u0627\u0631\u0645 \u0628\u0646\u0627\u0626\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-voc-1-1",
          question: "What is the most reliable way to earn repeat neighborhood tailoring customers?",
          options: ["Guessing measurements", "Consistent seam finishing and on-time delivery dates", "Taking more orders than you can finish"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-voc-2",
      title: "Pakistani Hand Embroidery & Artisan Product Craft",
      titleUr: "\u067E\u0627\u06A9\u0633\u062A\u0627\u0646\u06CC \u06C1\u0627\u062A\u06BE \u06A9\u06CC \u06A9\u0691\u06BE\u0627\u0626\u06CC \u0627\u0648\u0631 \u062F\u0633\u062A\u06A9\u0627\u0631\u06CC \u06A9\u06CC \u062A\u06CC\u0627\u0631\u06CC",
      category: "Vocational Skills",
      subcategory: "Embroidery & Handmade products",
      difficulty: "Beginner",
      estimatedDuration: "4 hours \xB7 2 modules",
      description: "Adapt traditional stitches onto modern cushion covers, totes, dupattas, and gift sets with higher margins.",
      descriptionUr: "\u0631\u0648\u0627\u06CC\u062A\u06CC \u06A9\u0691\u06BE\u0627\u0626\u06CC \u06A9\u0648 \u062C\u062F\u06CC\u062F \u06A9\u0634\u0646 \u06A9\u0648\u0631\u060C \u0628\u06CC\u06AF\u0632 \u0627\u0648\u0631 \u06AF\u0641\u0679 \u0633\u06CC\u0679\u0633 \u067E\u0631 \u0688\u06BE\u0627\u0644 \u06A9\u0631 \u0628\u06C1\u062A\u0631 \u0645\u0646\u0627\u0641\u0639 \u06A9\u0645\u0627\u0646\u0627 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Pair timeless color palettes (plum, sage, ecru) for higher perceived value",
        "Estimate thread hours accurately before quoting a price",
        "Package handmade items neatly for gifting"
      ],
      published: true,
      createdAt: "2026-10-08T00:00:00Z",
      modules: [
        {
          id: "m-voc-2-1",
          title: "Designing Sellable Craft Collections",
          lessons: [
            {
              id: "l-voc-2-1",
              title: "Time-Smart Stitch Placement & Color Harmony",
              titleUr: "\u0648\u0642\u062A \u06A9\u06CC \u0628\u0686\u062A \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u062E\u0648\u0628\u0635\u0648\u0631\u062A \u06A9\u0691\u06BE\u0627\u0626\u06CC \u0627\u0648\u0631 \u0631\u0646\u06AF\u0648\u06BA \u06A9\u0627 \u0627\u0645\u062A\u0632\u0627\u062C",
              durationMinutes: 25,
              contentEn: "Heavy full-coverage embroidery takes weeks and is often underpriced. Focused border, cuff, or pocket motifs in 2\u20133 harmonious thread colors look refined, take a fraction of the time, and allow fair hourly earnings.",
              contentUr: "\u0628\u06C1\u062A \u0632\u06CC\u0627\u062F\u06C1 \u0628\u06BE\u0631\u06CC \u06C1\u0648\u0626\u06CC \u06A9\u0691\u06BE\u0627\u0626\u06CC \u0645\u06CC\u06BA \u06C1\u0641\u062A\u06D2 \u0644\u06AF \u062C\u0627\u062A\u06D2 \u06C1\u06CC\u06BA \u0627\u0648\u0631 \u0645\u0646\u0627\u0633\u0628 \u0645\u0639\u0627\u0648\u0636\u06C1 \u0646\u06C1\u06CC\u06BA \u0645\u0644\u062A\u0627\u06D4 \u0627\u0633 \u06A9\u06D2 \u0628\u062C\u0627\u0626\u06D2 \u0628\u0627\u0631\u0688\u0631\u060C \u0622\u0633\u062A\u06CC\u0646 \u06CC\u0627 \u062C\u06CC\u0628 \u067E\u0631 2 \u0633\u06D2 3 \u06C1\u0645 \u0622\u06C1\u0646\u06AF \u0631\u0646\u06AF\u0648\u06BA \u0645\u06CC\u06BA \u0646\u0641\u06CC\u0633 \u06A9\u0627\u0645 \u0648\u0642\u062A \u0628\u0686\u0627\u062A\u0627 \u06C1\u06D2 \u0627\u0648\u0631 \u0628\u06C1\u062A\u0631 \u0645\u0646\u0627\u0641\u0639 \u062F\u06CC\u062A\u0627 \u06C1\u06D2\u06D4",
              practicalExercise: "Sketch one motif placement on a tote bag or dupatta corner using at most 3 thread colors.",
              practicalExerciseUr: "\u0632\u06CC\u0627\u062F\u06C1 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 3 \u0631\u0646\u06AF\u0648\u06BA \u06A9\u06D2 \u062F\u06BE\u0627\u06AF\u0648\u06BA \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u062F\u0648\u067E\u0679\u06D2 \u06CC\u0627 \u0628\u06CC\u06AF \u06A9\u06D2 \u06A9\u0648\u0646\u06D2 \u06A9\u0627 \u0627\u06CC\u06A9 \u0688\u06CC\u0632\u0627\u0626\u0646 \u0628\u0646\u0627\u0626\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-voc-2-1",
          question: "Why are focused motif placements often better for home artisans than full-coverage heavy embroidery?",
          options: ["They use less fabric", "They look refined while protecting your hourly time and profit", "They need no thread"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "course-voc-3",
      title: "Home Kitchen: Hygienic Baking & Tiffin Orders",
      titleUr: "\u06AF\u06BE\u0631\u06CC\u0644\u0648 \u06A9\u0686\u0646: \u0635\u0641\u0627\u0626\u06CC \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u0628\u06CC\u06A9\u0646\u06AF \u0627\u0648\u0631 \u0679\u0641\u0646 \u0633\u0631\u0648\u0633",
      category: "Vocational Skills",
      subcategory: "Baking & Cooking",
      difficulty: "Beginner",
      estimatedDuration: "4 hours \xB7 2 modules",
      description: "Launch safe, clean, pre-order home cooking or tea-time baking from a standard family kitchen.",
      descriptionUr: "\u06AF\u06BE\u0631 \u06A9\u06D2 \u0639\u0627\u0645 \u06A9\u0686\u0646 \u0633\u06D2 \u067E\u0631\u06CC \u0622\u0631\u0688\u0631 \u0628\u06CC\u06A9\u0646\u06AF \u06CC\u0627 \u0635\u0627\u0641 \u0633\u062A\u06BE\u0631\u06CC \u0679\u0641\u0646 \u0633\u0631\u0648\u0633 \u06A9\u0627 \u0622\u063A\u0627\u0632 \u06A9\u0631\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Follow food safety, clean packaging, and allergen labeling",
        "Start with pre-order weekly menus to avoid wasted ingredients",
        "Calculate gas, packaging, and ingredient costs accurately"
      ],
      published: true,
      createdAt: "2026-10-09T00:00:00Z",
      modules: [
        {
          id: "m-voc-3-1",
          title: "Zero-Waste Pre-Order Kitchen",
          lessons: [
            {
              id: "l-voc-3-1",
              title: "Weekly Pre-Orders & Packaging Hygiene",
              titleUr: "\u06C1\u0641\u062A\u06C1 \u0648\u0627\u0631 \u067E\u0631\u06CC \u0622\u0631\u0688\u0631 \u0627\u0648\u0631 \u067E\u06CC\u06A9\u062C\u0646\u06AF \u06A9\u06CC \u0635\u0641\u0627\u0626\u06CC",
              durationMinutes: 25,
              contentEn: "Never cook large quantities hoping someone will buy. Share a 2-item weekly menu on Thursday for Friday/Saturday delivery, collect small advance confirmation, and pack food in sealed food-grade containers with clean date labels.",
              contentUr: "\u0628\u063A\u06CC\u0631 \u0622\u0631\u0688\u0631 \u06A9\u06D2 \u0632\u06CC\u0627\u062F\u06C1 \u06A9\u06BE\u0627\u0646\u0627 \u06A9\u0628\u06BE\u06CC \u0646\u06C1 \u067E\u06A9\u0627\u0626\u06CC\u06BA\u06D4 \u062C\u0645\u0639\u0631\u0627\u062A \u06A9\u0648 2 \u0688\u0634\u0632 \u06A9\u0627 \u06C1\u0641\u062A\u06C1 \u0648\u0627\u0631 \u0645\u06CC\u0646\u0648 \u0634\u06CC\u0626\u0631 \u06A9\u0631\u06CC\u06BA\u060C \u067E\u06CC\u0634\u06AF\u06CC \u06A9\u0646\u0641\u0631\u0645\u06CC\u0634\u0646 \u0644\u06CC\u06BA \u0627\u0648\u0631 \u0635\u0627\u0641 \u0641\u0648\u0688 \u06AF\u0631\u06CC\u0688 \u0688\u0628\u0648\u06BA \u0645\u06CC\u06BA \u062A\u0627\u0631\u06CC\u062E \u06A9\u06D2 \u0644\u06CC\u0628\u0644 \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u067E\u06CC\u06A9 \u06A9\u0631\u06CC\u06BA\u06D4",
              practicalExercise: "Write a sample 2-item weekend pre-order menu with portion size and cost estimate.",
              practicalExerciseUr: "\u0648\u06CC\u06A9 \u0627\u06CC\u0646\u0688 \u06A9\u06D2 \u0644\u06CC\u06D2 2 \u0688\u0634\u0632 \u06A9\u0627 \u0627\u06CC\u06A9 \u0633\u0627\u062F\u06C1 \u067E\u0631\u06CC \u0622\u0631\u0688\u0631 \u0645\u06CC\u0646\u0648 \u0627\u0648\u0631 \u0627\u0646\u062F\u0627\u0632\u0627\u064B \u0644\u0627\u06AF\u062A \u062A\u062D\u0631\u06CC\u0631 \u06A9\u0631\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-voc-3-1",
          question: "Why does a pre-order menu protect a home food entrepreneur?",
          options: ["It prevents wasted ingredients and upfront cash loss", "It requires a restaurant", "It removes packaging"],
          correctIndex: 0
        }
      ]
    },
    {
      id: "course-ent-1",
      title: "Starting a Home-Based Small Business with Low Capital",
      titleUr: "\u06A9\u0645 \u0633\u0631\u0645\u0627\u0626\u06D2 \u0633\u06D2 \u06AF\u06BE\u0631\u06CC\u0644\u0648 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u0634\u0631\u0648\u0639 \u06A9\u0631\u0646\u06D2 \u06A9\u06CC \u0631\u06C1\u0646\u0645\u0627\u0626\u06CC",
      category: "Entrepreneurship",
      subcategory: "Starting a small business & Business planning",
      difficulty: "Beginner",
      estimatedDuration: "4 hours \xB7 2 modules",
      description: "Validate a real local need, start small without debt, and build steady household income step by step.",
      descriptionUr: "\u0628\u063A\u06CC\u0631 \u0642\u0631\u0636 \u06A9\u06D2 \u06A9\u0645 \u0648\u0633\u0627\u0626\u0644 \u0645\u06CC\u06BA \u0645\u0642\u0627\u0645\u06CC \u0636\u0631\u0648\u0631\u062A \u06A9\u06D2 \u0645\u0637\u0627\u0628\u0642 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u0634\u0631\u0648\u0639 \u06A9\u0631\u0646\u06D2 \u06A9\u0627 \u0639\u0645\u0644\u06CC \u0645\u0646\u0635\u0648\u0628\u06C1\u06D4",
      learningObjectives: [
        "Test a service or product with 3\u20135 early customers before spending heavily",
        "Separate household money from business cash",
        "Build confidence in calm customer communication"
      ],
      published: true,
      createdAt: "2026-10-10T00:00:00Z",
      modules: [
        {
          id: "m-ent-1-1",
          title: "Lean Micro-Business Foundations",
          lessons: [
            {
              id: "l-ent-1-1",
              title: "Separating Business Cash from Household Cash",
              titleUr: "\u06A9\u0627\u0631\u0648\u0628\u0627\u0631\u06CC \u0631\u0642\u0645 \u0627\u0648\u0631 \u06AF\u06BE\u0631 \u06A9\u06D2 \u0627\u062E\u0631\u0627\u062C\u0627\u062A \u06A9\u0648 \u0627\u0644\u06AF \u0631\u06A9\u06BE\u0646\u0627",
              durationMinutes: 25,
              contentEn: "The #1 reason small home businesses run out of funds is mixing grocery money with business money. Keep a dedicated envelope, pouch, or separate mobile wallet (such as JazzCash/Easypaisa where accessible) strictly for materials and customer payments, and pay yourself a fixed weekly share of profit.",
              contentUr: "\u0686\u06BE\u0648\u0679\u06D2 \u06AF\u06BE\u0631\u06CC\u0644\u0648 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u06A9\u06D2 \u0628\u0646\u062F \u06C1\u0648\u0646\u06D2 \u06A9\u06CC \u0633\u0628 \u0633\u06D2 \u0628\u0691\u06CC \u0648\u062C\u06C1 \u06AF\u06BE\u0631 \u0627\u0648\u0631 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u06A9\u06CC \u0631\u0642\u0645 \u06A9\u0648 \u0622\u067E\u0633 \u0645\u06CC\u06BA \u0645\u0644\u0627 \u062F\u06CC\u0646\u0627 \u06C1\u06D2\u06D4 \u0633\u0627\u0645\u0627\u0646 \u06A9\u06CC \u062E\u0631\u06CC\u062F\u0627\u0631\u06CC \u0627\u0648\u0631 \u06AF\u0627\u06C1\u06A9 \u06A9\u06CC \u0627\u062F\u0627\u0626\u06CC\u06AF\u06CC \u06A9\u06D2 \u0644\u06CC\u06D2 \u0627\u06CC\u06A9 \u0627\u0644\u06AF \u0644\u0641\u0627\u0641\u06C1 \u06CC\u0627 \u0627\u0644\u06AF \u0645\u0648\u0628\u0627\u0626\u0644 \u0648\u0627\u0644\u0679 \u0631\u06A9\u06BE\u06CC\u06BA \u0627\u0648\u0631 \u06C1\u0641\u062A\u06D2 \u06A9\u06D2 \u0622\u062E\u0631 \u0645\u06CC\u06BA \u0645\u0646\u0627\u0641\u0639 \u06A9\u0627 \u0627\u06CC\u06A9 \u0645\u0642\u0631\u0631\u06C1 \u062D\u0635\u06C1 \u0627\u067E\u0646\u06D2 \u0644\u06CC\u06D2 \u0646\u06A9\u0627\u0644\u06CC\u06BA\u06D4",
              practicalExercise: 'Set up two columns in your notebook: "Business In/Out" and "Personal Profit Taken".',
              practicalExerciseUr: '\u06A9\u0627\u067E\u06CC \u0645\u06CC\u06BA \u062F\u0648 \u06A9\u0627\u0644\u0645 \u0628\u0646\u0627\u0626\u06CC\u06BA: "\u06A9\u0627\u0631\u0648\u0628\u0627\u0631\u06CC \u0622\u0645\u062F\u0646 \u0648 \u062E\u0631\u0686" \u0627\u0648\u0631 "\u0630\u0627\u062A\u06CC \u0645\u0646\u0627\u0641\u0639"\u06D4'
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-ent-1-1",
          question: "Why should business cash and household cash be kept separate?",
          options: ["So you always know real profit and can restock materials", "Because banks require it for home baking", "To increase prices"],
          correctIndex: 0
        }
      ]
    },
    {
      id: "course-ent-2",
      title: "Pricing Handmade Products & Basic Bookkeeping",
      titleUr: "\u0645\u0635\u0646\u0648\u0639\u0627\u062A \u06A9\u06CC \u062F\u0631\u0633\u062A \u0642\u06CC\u0645\u062A \u0645\u0642\u0631\u0631 \u06A9\u0631\u0646\u0627 \u0627\u0648\u0631 \u0628\u0646\u06CC\u0627\u062F\u06CC \u062D\u0633\u0627\u0628 \u06A9\u062A\u0627\u0628",
      category: "Entrepreneurship",
      subcategory: "Pricing products & Basic financial management",
      difficulty: "Beginner",
      estimatedDuration: "3 hours \xB7 2 modules",
      description: "Stop underpricing your time. Learn a simple PKR pricing formula covering materials, utilities, and fair labor.",
      descriptionUr: "\u0627\u067E\u0646\u06CC \u0645\u062D\u0646\u062A \u06A9\u06CC \u06A9\u0645 \u0642\u06CC\u0645\u062A \u0646\u06C1 \u0644\u06AF\u0627\u0626\u06CC\u06BA\u061B \u0633\u0627\u0645\u0627\u0646\u060C \u0628\u062C\u0644\u06CC \u0627\u0648\u0631 \u0645\u062D\u0646\u062A \u06A9\u0627 \u062F\u0631\u0633\u062A \u062D\u0633\u0627\u0628 \u0644\u06AF\u0627\u0646\u0627 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Calculate total unit cost accurately in PKR",
        "Include your own labor value in every quote",
        "Handle discount requests politely without losing money"
      ],
      published: true,
      createdAt: "2026-10-11T00:00:00Z",
      modules: [
        {
          id: "m-ent-2-1",
          title: "Fair Pricing Formula",
          lessons: [
            {
              id: "l-ent-2-1",
              title: "Material + Labor + Overhead + Profit = Fair Price",
              titleUr: "\u0633\u0627\u0645\u0627\u0646 + \u0645\u062D\u0646\u062A + \u0627\u0636\u0627\u0641\u06CC \u0627\u062E\u0631\u0627\u062C\u0627\u062A + \u0645\u0646\u0627\u0641\u0639 = \u062F\u0631\u0633\u062A \u0642\u06CC\u0645\u062A",
              durationMinutes: 25,
              contentEn: "Many women only charge for cloth or ingredients and forget their own hours, electricity, and packaging. Use this simple rule: Total Cost = Materials + Packaging/Delivery + Your Hourly Labor. Then add 15\u201325% business growth margin so your venture can grow.",
              contentUr: "\u0627\u06A9\u062B\u0631 \u062E\u0648\u0627\u062A\u06CC\u0646 \u0635\u0631\u0641 \u06A9\u067E\u0691\u06D2 \u06CC\u0627 \u0633\u0627\u0645\u0627\u0646 \u06A9\u06CC \u0642\u06CC\u0645\u062A \u06AF\u0646\u062A\u06CC \u06C1\u06CC\u06BA \u0627\u0648\u0631 \u0627\u067E\u0646\u06D2 \u0648\u0642\u062A\u060C \u0628\u062C\u0644\u06CC \u0627\u0648\u0631 \u067E\u06CC\u06A9\u0646\u06AF \u06A9\u0627 \u062D\u0633\u0627\u0628 \u0628\u06BE\u0648\u0644 \u062C\u0627\u062A\u06CC \u06C1\u06CC\u06BA\u06D4 \u062F\u0631\u0633\u062A \u0641\u0627\u0631\u0645\u0648\u0644\u06C1 \u06CC\u06C1 \u06C1\u06D2: \u06A9\u0644 \u0644\u0627\u06AF\u062A = \u0633\u0627\u0645\u0627\u0646 + \u067E\u06CC\u06A9\u0646\u06AF/\u06A9\u0631\u0627\u06CC\u06C1 + \u0622\u067E \u06A9\u06CC \u0645\u062D\u0646\u062A\u060C \u0627\u0648\u0631 \u0627\u0633 \u067E\u0631 15 \u0633\u06D2 25 \u0641\u06CC\u0635\u062F \u06A9\u0627\u0631\u0648\u0628\u0627\u0631\u06CC \u0645\u0646\u0627\u0641\u0639 \u0634\u0627\u0645\u0644 \u06A9\u0631\u06CC\u06BA\u06D4",
              practicalExercise: "Price one item you make using the 4-part formula in PKR.",
              practicalExerciseUr: "\u0627\u067E\u0646\u06CC \u0628\u0646\u0627\u0626\u06CC \u06C1\u0648\u0626\u06CC \u0627\u06CC\u06A9 \u0686\u06CC\u0632 \u06A9\u06CC \u0642\u06CC\u0645\u062A 4 \u062D\u0635\u0648\u06BA \u06A9\u06D2 \u0641\u0627\u0631\u0645\u0648\u0644\u06D2 \u06A9\u06D2 \u0645\u0637\u0627\u0628\u0642 \u0631\u0648\u067E\u06D2 \u0645\u06CC\u06BA \u0646\u06A9\u0627\u0644\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-ent-2-1",
          question: "Which item is often forgotten by first-time home business owners when setting prices?",
          options: ["Their own labor hours and packaging/utility costs", "The selling price", "The product name"],
          correctIndex: 0
        }
      ]
    },
    {
      id: "course-ent-3",
      title: "Social Media Selling via WhatsApp & Instagram",
      titleUr: "\u0648\u0627\u0679\u0633 \u0627\u06CC\u067E \u0627\u0648\u0631 \u0627\u0646\u0633\u0679\u0627\u06AF\u0631\u0627\u0645 \u06A9\u06D2 \u0630\u0631\u06CC\u0639\u06D2 \u0645\u062D\u0641\u0648\u0638 \u0622\u0646 \u0644\u0627\u0626\u0646 \u0641\u0631\u0648\u062E\u062A",
      category: "Entrepreneurship",
      subcategory: "Social media selling & Customer communication",
      difficulty: "Beginner",
      estimatedDuration: "3.5 hours \xB7 2 modules",
      description: "Sell locally and nationwide with WhatsApp Business catalogs, respectful replies, and safe Cash-on-Delivery practices.",
      descriptionUr: "\u0648\u0627\u0679\u0633 \u0627\u06CC\u067E \u0628\u0632\u0646\u0633 \u06A9\u06CC\u0679\u0644\u0627\u06AF\u060C \u0634\u0627\u0626\u0633\u062A\u06C1 \u06AF\u0641\u062A\u06AF\u0648 \u0627\u0648\u0631 \u0645\u062D\u0641\u0648\u0638 \u06A9\u06CC\u0634 \u0622\u0646 \u0688\u06CC\u0644\u06CC\u0648\u0631\u06CC \u06A9\u06D2 \u0637\u0631\u06CC\u0642\u06D2 \u0633\u06CC\u06A9\u06BE\u06CC\u06BA\u06D4",
      learningObjectives: [
        "Set up a WhatsApp Business profile without exposing private personal details",
        "Write polite auto-replies and clear return/exchange policies",
        "Use advance deposits on custom orders safely"
      ],
      published: true,
      createdAt: "2026-10-12T00:00:00Z",
      modules: [
        {
          id: "m-ent-3-1",
          title: "Safe Mobile Selling",
          lessons: [
            {
              id: "l-ent-3-1",
              title: "WhatsApp Catalogs & Custom Order Deposits",
              titleUr: "\u0648\u0627\u0679\u0633 \u0627\u06CC\u067E \u06A9\u06CC\u0679\u0644\u0627\u06AF \u0627\u0648\u0631 \u06A9\u0633\u0679\u0645 \u0622\u0631\u0688\u0631\u0632 \u067E\u0631 \u067E\u06CC\u0634\u06AF\u06CC \u0631\u0642\u0645",
              durationMinutes: 25,
              contentEn: "With WhatsApp Business, customers can browse photos and fixed prices cleanly without repeated texting. For custom stitched outfits or personalized gifts, always request a 30\u201350% advance deposit before buying fabric so last-minute cancellations never cause a loss.",
              contentUr: "\u0648\u0627\u0679\u0633 \u0627\u06CC\u067E \u0628\u0632\u0646\u0633 \u06A9\u06CC\u0679\u0644\u0627\u06AF \u0633\u06D2 \u06AF\u0627\u06C1\u06A9 \u0642\u06CC\u0645\u062A\u06CC\u06BA \u0627\u0648\u0631 \u062A\u0635\u0627\u0648\u06CC\u0631 \u0622\u0633\u0627\u0646\u06CC \u0633\u06D2 \u062F\u06CC\u06A9\u06BE \u0633\u06A9\u062A\u06D2 \u06C1\u06CC\u06BA\u06D4 \u06A9\u0633\u0679\u0645 \u0633\u0644\u0627\u0626\u06CC \u06CC\u0627 \u062E\u0627\u0635 \u0622\u0631\u0688\u0631 \u067E\u0631 \u06A9\u067E\u0691\u0627 \u062E\u0631\u06CC\u062F\u0646\u06D2 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u06C1\u0645\u06CC\u0634\u06C1 30 \u0633\u06D2 50 \u0641\u06CC\u0635\u062F \u067E\u06CC\u0634\u06AF\u06CC \u0631\u0642\u0645 \u0644\u06CC\u06BA \u062A\u0627\u06A9\u06C1 \u0622\u0631\u0688\u0631 \u0645\u0646\u0633\u0648\u062E \u06C1\u0648\u0646\u06D2 \u067E\u0631 \u0646\u0642\u0635\u0627\u0646 \u0646\u06C1 \u06C1\u0648\u06D4",
              practicalExercise: "Write a polite 2-sentence reply explaining your 40% custom order advance policy.",
              practicalExerciseUr: "\u06A9\u0633\u0679\u0645 \u0622\u0631\u0688\u0631 \u067E\u0631 40 \u0641\u06CC\u0635\u062F \u067E\u06CC\u0634\u06AF\u06CC \u0631\u0642\u0645 \u06A9\u06CC \u067E\u0627\u0644\u06CC\u0633\u06CC \u0633\u0645\u062C\u06BE\u0627\u0646\u06D2 \u06A9\u06D2 \u0644\u06CC\u06D2 2 \u0633\u0637\u0631\u0648\u06BA \u06A9\u0627 \u0634\u0627\u0626\u0633\u062A\u06C1 \u067E\u06CC\u063A\u0627\u0645 \u0644\u06A9\u06BE\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: "q-ent-3-1",
          question: "Why should custom-made orders include a partial advance deposit?",
          options: ["To cover upfront materials and reduce cancellation losses", "To delay delivery", "To avoid giving receipts"],
          correctIndex: 0
        }
      ]
    }
  ];
  const enrollments = [
    {
      id: "enr-1",
      userId: "ben-1",
      courseId: "course-voc-1",
      completedLessonIds: ["l-voc-1-1"],
      quizScore: 100,
      quizPassed: true,
      certificateIssuedAt: "2026-11-15T14:00:00Z",
      certificateCode: "URAAN-CERT-VOC1-001",
      enrolledAt: "2026-11-10T10:30:00Z",
      updatedAt: "2026-11-15T14:00:00Z"
    },
    {
      id: "enr-2",
      userId: "ben-1",
      courseId: "course-ent-3",
      completedLessonIds: [],
      quizPassed: false,
      enrolledAt: "2026-11-16T09:00:00Z",
      updatedAt: "2026-11-16T09:00:00Z"
    },
    {
      id: "enr-3",
      userId: "ben-2",
      courseId: "course-dig-2",
      completedLessonIds: ["l-dig-2-1", "l-dig-2-2"],
      quizScore: 100,
      quizPassed: true,
      certificateIssuedAt: "2026-11-14T16:00:00Z",
      certificateCode: "URAAN-CERT-DIG2-002",
      enrolledAt: "2026-11-05T11:00:00Z",
      updatedAt: "2026-11-14T16:00:00Z"
    }
  ];
  const opportunities = [
    {
      id: "opp-1",
      title: "Junior Remote Data Entry Assistant (Urdu/English)",
      employer: "PakLedger Services (Sample Employer)",
      category: "Remote Jobs",
      description: "Digitize handwritten inventory sheets into Google Sheets cleanly, 3 hours/day flexible schedule.",
      requiredSkills: ["Microsoft Excel", "Data Entry", "Computer Skills"],
      experienceLevel: "Beginner",
      workType: "Remote",
      location: "Remote (Pakistan-wide)",
      compensationInfo: "PKR 18,000 \u2013 24,000 / month (Demo estimate)",
      applicationInstructions: "Prepare a 1-page sample spreadsheet and apply through the demo contact workflow. Never pay any application fee.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-10T09:00:00Z"
    },
    {
      id: "opp-2",
      title: "Home-Based Boutique Stitching Partner",
      employer: "Roshni Craft Collective (Demo Partner)",
      category: "Vocational Work",
      description: "Piece-rate stitching of cotton kurtis and neat seam finishing from home with weekly pick-up in Lahore.",
      requiredSkills: ["Sewing", "Tailoring"],
      experienceLevel: "Beginner",
      workType: "Home-Based",
      location: "Lahore, Punjab",
      compensationInfo: "PKR 450 \u2013 750 per garment (Demo rate)",
      applicationInstructions: "Submit photos of 2 finished seams via the partner collective referral form.",
      verificationStatus: "Admin Approved",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-11T10:00:00Z"
    },
    {
      id: "opp-3",
      title: "Part-Time Social Media Coordinator (Women-Led Store)",
      employer: "Noor Artisan Studio (Sample)",
      category: "Part-Time Jobs",
      description: "Respond politely to Instagram & WhatsApp customer inquiries and schedule 3 product posts weekly from your phone.",
      requiredSkills: ["Social Media Management", "Communication", "Writing"],
      experienceLevel: "Beginner",
      workType: "Remote",
      location: "Karachi / Remote",
      compensationInfo: "PKR 20,000 / month (Demo estimate)",
      applicationInstructions: "Share 2 sample product captions written in Urdu or English.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-12T12:00:00Z"
    },
    {
      id: "opp-4",
      title: "Freelance Canva Flyer & Catalog Designer",
      employer: "Small Business Micro-Gigs Board (Demo)",
      category: "Freelancing",
      description: "Create 3-page WhatsApp price catalogs and seasonal sale posters for home-based food and craft sellers.",
      requiredSkills: ["Graphic Design", "Canva"],
      experienceLevel: "Beginner",
      workType: "Flexible",
      location: "Remote (All Cities)",
      compensationInfo: "PKR 1,500 \u2013 3,500 per catalog (Demo)",
      applicationInstructions: "Include 2 sample Canva PNG exports in your portfolio link.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-13T11:00:00Z"
    },
    {
      id: "opp-5",
      title: "Home-Based Hand Embroidery Artisan Group",
      employer: "Multan Heritage Looms (Demo)",
      category: "Work From Home",
      description: "Complete floral border embroidery on pre-cut linen cushion covers with threads provided.",
      requiredSkills: ["Embroidery", "Handmade Products"],
      experienceLevel: "Beginner",
      workType: "Home-Based",
      location: "Multan, Punjab",
      compensationInfo: "PKR 600 per cushion panel (Demo)",
      applicationInstructions: "Visit partner craft intake desk or submit sample stitch photo.",
      verificationStatus: "Admin Approved",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-14T14:00:00Z"
    },
    {
      id: "opp-6",
      title: "Remote Virtual Assistant Internship (Paid Stipend)",
      employer: "Crescent Workspace Hub (Sample)",
      category: "Internships",
      description: "4-week guided remote internship covering email inbox triage, calendar coordination, and basic Excel.",
      requiredSkills: ["Computer Skills", "Communication", "Microsoft Excel"],
      experienceLevel: "No Experience Needed",
      workType: "Remote",
      location: "Islamabad / Remote",
      compensationInfo: "PKR 15,000 stipend / month (Demo)",
      applicationInstructions: "Complete Uraan Computer Fundamentals or Excel course and submit a brief cover note.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-15T15:00:00Z"
    },
    {
      id: "opp-7",
      title: "Neighborhood Home Tiffin & Tea-Time Bakery Micro-Vendor",
      employer: "Uraan Home Enterprise Directory (Demo)",
      category: "Small Business",
      description: "Independent pre-order kitchen model serving working women hostels and local offices.",
      requiredSkills: ["Cooking", "Baking", "Pricing Products"],
      experienceLevel: "No Experience Needed",
      workType: "Home-Based",
      location: "Rawalpindi / Islamabad",
      compensationInfo: "Self-earned margin (estimated PKR 18k\u201335k/mo in demo)",
      applicationInstructions: "Follow the Hygienic Baking & Pre-Order Kitchen module to launch safely.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-16T10:00:00Z"
    },
    {
      id: "opp-8",
      title: "Urdu & English Content Writing Micro-Contracts",
      employer: "Kalam Digital Media (Sample)",
      category: "Freelancing",
      description: "Write 400-word lifestyle, parenting, and small-business tips articles on a flexible weekly schedule.",
      requiredSkills: ["Writing", "Content Creation"],
      experienceLevel: "Beginner",
      workType: "Remote",
      location: "Remote (Pakistan-wide)",
      compensationInfo: "PKR 1,200 \u2013 2,000 per article (Demo)",
      applicationInstructions: "Send 1 original 300-word writing sample in Urdu or English.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-17T09:00:00Z"
    },
    {
      id: "opp-9",
      title: "Online Tuition Tutor (Primary Grades 1\u20135)",
      employer: "HomeLearn Network (Sample)",
      category: "Part-Time Jobs",
      description: "Teach Urdu, English, or basic Math to primary students via evening video sessions from home.",
      requiredSkills: ["Teaching", "Communication"],
      experienceLevel: "Beginner",
      workType: "Remote",
      location: "Remote / Peshawar / Lahore",
      compensationInfo: "PKR 16,000 \u2013 25,000 / month (Demo)",
      applicationInstructions: "Prepare a 5-minute lesson outline on a primary school topic.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-18T11:30:00Z"
    },
    {
      id: "opp-10",
      title: "Eco-Packaging & Paper Gift Bag Home Assembly",
      employer: "Zaitoon Retail Collective (Sample)",
      category: "Vocational Work",
      description: "Fold and cord-handle boutique kraft paper bags at home; raw paper sheets delivered weekly.",
      requiredSkills: ["Handmade Products"],
      experienceLevel: "No Experience Needed",
      workType: "Home-Based",
      location: "Karachi, Sindh",
      compensationInfo: "PKR 12 per finished bag (Demo rate)",
      applicationInstructions: "Contact the verified partner training desk for batch onboarding.",
      verificationStatus: "Demo Listing",
      isDemoData: true,
      reportedCount: 0,
      createdAt: "2026-11-19T13:00:00Z"
    }
  ];
  const savedOpportunities = [
    {
      id: "sav-1",
      userId: "ben-1",
      opportunityId: "opp-2",
      savedAt: "2026-11-18T08:00:00Z"
    },
    {
      id: "sav-2",
      userId: "ben-1",
      opportunityId: "opp-5",
      savedAt: "2026-11-19T08:00:00Z"
    }
  ];
  const campaigns = [
    {
      id: "camp-1",
      title: "Home Tailoring & Embroidery Starter Kits (Lahore & Multan)",
      category: "Vocational Equipment",
      description: "Provides basic sewing machine motors, shears, and starter fabric packs for women launching home-based tailoring.",
      goalPKR: 5e5,
      pledgedPKR: 325e3,
      disbursedPKR: 18e4,
      beneficiariesTarget: 20,
      status: "Active",
      isDemoData: true,
      createdAt: "2026-10-05T00:00:00Z"
    },
    {
      id: "camp-2",
      title: "Mobile Data & Digital Learning Access Fund",
      category: "Education & Connectivity",
      description: "Covers 3-month mobile broadband bundles and shared community laptop access for learners completing digital skills.",
      goalPKR: 3e5,
      pledgedPKR: 21e4,
      disbursedPKR: 12e4,
      beneficiariesTarget: 40,
      status: "Active",
      isDemoData: true,
      createdAt: "2026-10-10T00:00:00Z"
    },
    {
      id: "camp-3",
      title: "Urgent Household Stability & Child Nutrition Bridge",
      category: "Emergency Bridge Aid",
      description: "Short-term confidential financial bridge grants reviewed by program administrators for mothers in acute economic hardship.",
      goalPKR: 75e4,
      pledgedPKR: 49e4,
      disbursedPKR: 31e4,
      beneficiariesTarget: 25,
      status: "Active",
      isDemoData: true,
      createdAt: "2026-10-15T00:00:00Z"
    },
    {
      id: "camp-4",
      title: "Home Kitchen Micro-Enterprise Packaging & Utensils",
      category: "Small Business Seed",
      description: "Supports women launching pre-order home cooking or baking businesses with hygienic packaging and basic cookware.",
      goalPKR: 25e4,
      pledgedPKR: 145e3,
      disbursedPKR: 75e3,
      beneficiariesTarget: 15,
      status: "Active",
      isDemoData: true,
      createdAt: "2026-11-01T00:00:00Z"
    },
    {
      id: "camp-5",
      title: "Safe Childcare Support During Vocational Training",
      category: "Childcare Assistance",
      description: "Helps mothers attend in-person training workshops by funding verified daytime community childcare vouchers.",
      goalPKR: 4e5,
      pledgedPKR: 26e4,
      disbursedPKR: 14e4,
      beneficiariesTarget: 30,
      status: "Active",
      isDemoData: true,
      createdAt: "2026-11-05T00:00:00Z"
    }
  ];
  const pledges = [
    {
      id: "plg-1",
      donorId: "donor-1",
      donorDisplayName: "Tariq Mahmood (Demo Donor)",
      campaignId: "camp-1",
      campaignTitle: "Home Tailoring & Embroidery Starter Kits (Lahore & Multan)",
      amountPKR: 75e3,
      note: "In support of home-based women artisans (Simulated Demo Pledge)",
      status: "Simulated Pledge Recorded",
      isSimulated: true,
      createdAt: "2026-11-10T12:00:00Z"
    },
    {
      id: "plg-2",
      donorId: "donor-1",
      donorDisplayName: "Tariq Mahmood (Demo Donor)",
      campaignId: "camp-2",
      campaignTitle: "Mobile Data & Digital Learning Access Fund",
      amountPKR: 5e4,
      note: "For connectivity access (Simulated Demo Pledge)",
      status: "Simulated Pledge Recorded",
      isSimulated: true,
      createdAt: "2026-11-15T14:30:00Z"
    },
    {
      id: "plg-3",
      donorId: "donor-2",
      donorDisplayName: "Farah Siddiqui (Demo Donor)",
      campaignId: "camp-3",
      campaignTitle: "Urgent Household Stability & Child Nutrition Bridge",
      amountPKR: 12e4,
      status: "Simulated Pledge Recorded",
      isSimulated: true,
      createdAt: "2026-11-17T09:15:00Z"
    }
  ];
  const assistanceApplications = [
    {
      id: "app-1",
      userId: "ben-1",
      preferredName: "Ayesha K.",
      generalLocation: "Lahore, Punjab",
      assistanceType: "Small Business / Sewing Equipment",
      needsExplanation: "Seeking assistance for a sewing machine motor and initial cotton fabric stock to fulfill neighborhood tailoring orders.",
      dependentsCount: "2",
      urgencyLevel: "Urgent",
      estimatedAmountPKR: 28e3,
      approvedAmountPKR: 25e3,
      distributedAmountPKR: 25e3,
      preferredContactMethod: "In-app discreet messages only",
      status: "Approved",
      decisionReason: "Approved for sewing equipment starter support under Lahore Vocational Kits campaign after human review.",
      adminMessages: [
        {
          id: "msg-1",
          senderRole: "admin",
          senderLabel: "Uraan Program Review",
          text: "Your equipment support request of PKR 25,000 has been approved. Details are kept strictly confidential.",
          createdAt: "2026-11-18T11:00:00Z"
        }
      ],
      createdAt: "2026-11-11T10:00:00Z",
      updatedAt: "2026-11-18T11:00:00Z",
      isDemoData: true
    },
    {
      id: "app-2",
      userId: "ben-3",
      preferredName: "Hina R.",
      generalLocation: "Rawalpindi, Punjab",
      assistanceType: "Emergency Household Bridge",
      needsExplanation: "Requesting short-term grocery and utility bridge support while starting home baking pre-orders.",
      dependentsCount: "3",
      urgencyLevel: "Critical",
      estimatedAmountPKR: 3e4,
      preferredContactMethod: "In-app discreet messages only",
      status: "Under Review",
      adminMessages: [
        {
          id: "msg-2",
          senderRole: "admin",
          senderLabel: "Uraan Program Review",
          text: "Your request is currently being reviewed by our case team. We will update your status shortly.",
          createdAt: "2026-11-22T09:30:00Z"
        }
      ],
      createdAt: "2026-11-20T15:00:00Z",
      updatedAt: "2026-11-22T09:30:00Z",
      isDemoData: true
    },
    {
      id: "app-3",
      userId: "ben-4",
      preferredName: "Nadia T.",
      generalLocation: "Multan, Punjab",
      assistanceType: "Learning & Connectivity Bundle",
      needsExplanation: "Requesting 3-month internet data support to complete graphic design lessons and build a client portfolio.",
      dependentsCount: "1",
      urgencyLevel: "Standard",
      estimatedAmountPKR: 9e3,
      preferredContactMethod: "In-app discreet messages only",
      status: "Additional Information Required",
      decisionReason: "Please confirm whether you prefer mobile data vouchers or community lab access.",
      adminMessages: [
        {
          id: "msg-3",
          senderRole: "admin",
          senderLabel: "Uraan Program Review",
          text: "Could you please clarify in a reply whether mobile data bundles or local center Wi-Fi access works better for you?",
          createdAt: "2026-11-23T13:00:00Z"
        }
      ],
      createdAt: "2026-11-19T12:00:00Z",
      updatedAt: "2026-11-23T13:00:00Z",
      isDemoData: true
    },
    {
      id: "app-4",
      userId: "ben-2",
      preferredName: "Sana M.",
      generalLocation: "Karachi, Sindh",
      assistanceType: "Childcare Support Voucher",
      needsExplanation: "Completed 4-week training assistance cycle for daytime childcare support.",
      dependentsCount: "1",
      urgencyLevel: "Standard",
      estimatedAmountPKR: 18e3,
      approvedAmountPKR: 18e3,
      distributedAmountPKR: 18e3,
      preferredContactMethod: "In-app discreet messages only",
      status: "Completed",
      decisionReason: "Support cycle completed.",
      adminMessages: [],
      createdAt: "2026-10-20T10:00:00Z",
      updatedAt: "2026-11-12T10:00:00Z",
      isDemoData: true
    },
    {
      id: "app-5",
      userId: "ben-5",
      preferredName: "Zainab F.",
      generalLocation: "Peshawar, KP",
      assistanceType: "Vocational Embroidery Kit",
      needsExplanation: "Need embroidery hoops, linen panels, and starter threads for piece-rate artisan work.",
      dependentsCount: "2",
      urgencyLevel: "Standard",
      estimatedAmountPKR: 15e3,
      preferredContactMethod: "In-app discreet messages only",
      status: "Submitted",
      adminMessages: [],
      createdAt: "2026-11-25T16:00:00Z",
      updatedAt: "2026-11-25T16:00:00Z",
      isDemoData: true
    }
  ];
  const organizations = [
    {
      id: "org-1",
      ownerUserId: "ngo-1",
      name: "Roshni Craft & Skills Collective (Demo Partner)",
      registrationType: "Section 42 Non-Profit (Sample)",
      city: "Lahore, Punjab",
      description: "A women-led vocational cooperative offering home-based stitching work, craft mentorship, and fair piece-rate buyback.",
      focusAreas: ["Vocational Training", "Home-Based Work", "Childcare Support"],
      contactEmail: "contact@roshni-demo.example",
      contactPhone: "Demo Contact Only (Not a live phone)",
      website: "https://example.org/roshni-demo",
      verificationStatus: "Verified",
      verificationNotes: "Demo verification approved for showcase.",
      isDemoData: true,
      createdAt: "2026-10-02T10:00:00Z",
      programs: [
        {
          id: "prog-1",
          title: "Home Stitching Piece-Rate Collective",
          type: "Assistance",
          description: "Supplies pre-cut fabrics to home-based women tailors with weekly quality review and payment.",
          generalLocation: "Lahore",
          availability: "Open",
          updatedAt: "2026-11-15T10:00:00Z"
        },
        {
          id: "prog-2",
          title: "2-Week Finishing & Quality Workshop",
          type: "Training",
          description: "Morning hands-on tailoring workshop with daytime childcare space available.",
          generalLocation: "Lahore",
          availability: "Open",
          updatedAt: "2026-11-16T10:00:00Z"
        }
      ],
      referrals: [
        {
          id: "ref-1",
          organizationId: "org-1",
          referenceCode: "REF-LHR-104",
          serviceCategory: "Vocational Training",
          generalCity: "Lahore",
          urgency: "Standard",
          status: "In Progress",
          notes: "Beneficiary requested daytime tailoring batch details (anonymized code only).",
          createdAt: "2026-11-19T11:00:00Z"
        }
      ]
    },
    {
      id: "org-2",
      ownerUserId: "ngo-2",
      name: "Sahara Legal & Family Guidance Center (Demo Partner)",
      registrationType: "Trust / Social Welfare (Sample)",
      city: "Karachi, Sindh",
      description: "Provides confidential family law awareness, psychological counselling referrals, and safe women-only guidance desks.",
      focusAreas: ["Legal Aid", "Psychological Counselling", "Women Protection"],
      contactEmail: "guidance@sahara-demo.example",
      contactPhone: "Demo Contact Only (Not a live phone)",
      verificationStatus: "Verified",
      verificationNotes: "Demo verification approved for showcase.",
      isDemoData: true,
      createdAt: "2026-10-10T11:30:00Z",
      programs: [
        {
          id: "prog-3",
          title: "Confidential Family Rights Consultation",
          type: "Service",
          description: "Free informational sessions explaining nikahnama rights, custody basics, and documentation.",
          generalLocation: "Karachi",
          availability: "Open",
          updatedAt: "2026-11-12T10:00:00Z"
        }
      ],
      referrals: [
        {
          id: "ref-2",
          organizationId: "org-2",
          referenceCode: "REF-KHI-208",
          serviceCategory: "Legal Aid",
          generalCity: "Karachi",
          urgency: "Priority",
          status: "Pending",
          notes: "Authorized consultation slot request (no personal identity exposed).",
          createdAt: "2026-11-23T09:00:00Z"
        }
      ]
    },
    {
      id: "org-3",
      ownerUserId: "ngo-3",
      name: "Umeed Digital Literacy Initiative (Pending Verification)",
      registrationType: "Community Organization (Sample)",
      city: "Multan, Punjab",
      description: "Community computer lab offering women-only beginner Excel and freelancing guidance.",
      focusAreas: ["Digital Skills", "Youth & Women Employment"],
      contactEmail: "hello@umeed-demo.example",
      contactPhone: "Demo Contact Only",
      verificationStatus: "Pending",
      verificationNotes: "Awaiting administrator verification review.",
      isDemoData: true,
      createdAt: "2026-11-12T15:30:00Z",
      programs: [
        {
          id: "prog-4",
          title: "Evening Women-Only Computer Lab Access",
          type: "Training",
          description: "Shared laptops and Wi-Fi access for completing Uraan digital courses.",
          generalLocation: "Multan",
          availability: "Waitlist",
          updatedAt: "2026-11-14T10:00:00Z"
        }
      ],
      referrals: []
    }
  ];
  const supportResources = [
    {
      id: "res-official-1",
      name: "Punjab Women\u2019s Toll-Free Helpline (PCSW 1043)",
      category: "Women's Protection",
      description: "Official Government of Punjab toll-free helpline operated by the Punjab Commission on the Status of Women for legal guidance, psychosocial support, and referrals.",
      servicesOffered: ["24/7 Women Helpline", "Legal Guidance", "Emergency Referrals"],
      generalLocation: "Punjab, Pakistan",
      contactDetails: "Call 1043 (Toll-Free)",
      officialWebsite: "https://pcsw.punjab.gov.pk",
      availabilityInfo: "24/7 Official Public Helpline",
      verificationStatus: "Verified Official Helpline",
      isEmergency: true,
      createdAt: "2026-10-01T00:00:00Z"
    },
    {
      id: "res-official-2",
      name: "Ministry of Human Rights Helpline (1099)",
      category: "Legal Aid",
      description: "Official federal toll-free helpline by the Ministry of Human Rights Pakistan offering free legal advice and human rights complaint referrals.",
      servicesOffered: ["Free Legal Advice", "Rights Referrals", "Crisis Guidance"],
      generalLocation: "Nationwide, Pakistan",
      contactDetails: "Call 1099 (Toll-Free)",
      officialWebsite: "https://mohr.gov.pk",
      availabilityInfo: "Official Public Helpline",
      verificationStatus: "Verified Official Helpline",
      isEmergency: true,
      createdAt: "2026-10-01T00:00:00Z"
    },
    {
      id: "res-official-3",
      name: "Pakistan Police Emergency (15)",
      category: "Emergency Assistance",
      description: "Official national emergency police response service for immediate physical safety threats.",
      servicesOffered: ["Immediate Physical Safety", "Emergency Response"],
      generalLocation: "Nationwide, Pakistan",
      contactDetails: "Call 15",
      availabilityInfo: "24/7 Emergency Service",
      verificationStatus: "Verified Official Helpline",
      isEmergency: true,
      createdAt: "2026-10-01T00:00:00Z"
    },
    {
      id: "res-official-4",
      name: "Rescue 1122 Emergency Medical & Ambulance Service",
      category: "Healthcare",
      description: "Official emergency medical and ambulance service across major provinces in Pakistan.",
      servicesOffered: ["Emergency Ambulance", "Medical First Response"],
      generalLocation: "Punjab, KP, Sindh & Major Cities",
      contactDetails: "Call 1122",
      availabilityInfo: "24/7 Emergency Service",
      verificationStatus: "Verified Official Helpline",
      isEmergency: true,
      createdAt: "2026-10-01T00:00:00Z"
    },
    {
      id: "res-sample-5",
      name: "Dar-ul-Aman / Safe Shelter Directory Placeholder (Illustrative Demo)",
      category: "Shelters",
      description: "Illustrative sample card demonstrating how verified provincial Dar-ul-Aman shelter intake contacts are managed by platform administrators once locally confirmed.",
      servicesOffered: ["Temporary Safe Shelter", "Basic Meals", "Caseworker Intake"],
      generalLocation: "District-level (Admin verified upon deployment)",
      contactDetails: "Illustrative Sample \u2014 Call 1043 or 1099 for live local shelter referral",
      availabilityInfo: "Demo Placeholder",
      verificationStatus: "Illustrative Sample (Demo Data)",
      isEmergency: false,
      createdAt: "2026-10-05T00:00:00Z"
    },
    {
      id: "res-sample-6",
      name: "Sukoon Women Counselling Desk (Illustrative Sample)",
      category: "Psychological Counselling",
      description: "Sample entry showing how verified trauma-informed Urdu & English counselling organizations appear in the Uraan directory.",
      servicesOffered: ["Confidential Listening", "Stress & Trauma Counselling"],
      generalLocation: "Lahore & Online (Demo)",
      contactDetails: "Illustrative Demo Contact (Not a live helpline)",
      availabilityInfo: "Mon\u2013Sat \xB7 Demo Entry",
      verificationStatus: "Illustrative Sample (Demo Data)",
      isEmergency: false,
      createdAt: "2026-10-06T00:00:00Z"
    },
    {
      id: "res-sample-7",
      name: "Roshni Craft & Skills Collective (Verified Demo Partner)",
      category: "Vocational Training",
      description: "Verified demo NGO partner providing women-only tailoring workshops and home-based piece-rate work.",
      servicesOffered: ["Tailoring Workshops", "Home-Based Income", "Craft Toolkits"],
      generalLocation: "Lahore, Punjab",
      contactDetails: "In-platform referral via Partners page (Demo)",
      availabilityInfo: "Open for Demo Referrals",
      verificationStatus: "Verified Partner",
      isEmergency: false,
      createdAt: "2026-10-07T00:00:00Z"
    },
    {
      id: "res-sample-8",
      name: "Mehfooz Bachpan Community Childcare Hub (Illustrative Sample)",
      category: "Childcare Assistance",
      description: "Illustrative entry representing verified daytime community creches enabling mothers to attend vocational classes.",
      servicesOffered: ["Daytime Childcare", "Early Learning Space"],
      generalLocation: "Karachi & Lahore (Demo)",
      contactDetails: "Illustrative Demo Contact (Not a live facility)",
      availabilityInfo: "Daytime Hours \xB7 Demo Entry",
      verificationStatus: "Illustrative Sample (Demo Data)",
      isEmergency: false,
      createdAt: "2026-10-08T00:00:00Z"
    }
  ];
  const notifications = [
    {
      id: "not-1",
      userId: "ben-1",
      title: "Plan update ready",
      body: "Your personalized learning recommendations are saved in your workspace.",
      category: "learning",
      read: false,
      createdAt: "2026-11-24T09:00:00Z"
    },
    {
      id: "not-2",
      userId: "ben-1",
      title: "Request status updated",
      body: "One of your submitted requests has a new update from the review team.",
      category: "assistance",
      read: false,
      createdAt: "2026-11-18T11:05:00Z"
    },
    {
      id: "not-3",
      userId: "ben-1",
      title: "Course milestone reached",
      body: "You earned a completion record for Modern Tailoring & Alteration Micro-Enterprise.",
      category: "learning",
      read: true,
      createdAt: "2026-11-15T14:05:00Z"
    }
  ];
  const adminActions = [
    {
      id: "act-1",
      adminUserId: "admin-1",
      adminLabel: "Uraan Program Administrator",
      actionType: "APPROVE_APPLICATION",
      targetType: "AssistanceApplication",
      targetId: "app-1",
      summary: "Approved application app-1 for PKR 25,000 equipment support (Demo).",
      createdAt: "2026-11-18T11:00:00Z"
    },
    {
      id: "act-2",
      adminUserId: "admin-1",
      adminLabel: "Uraan Program Administrator",
      actionType: "VERIFY_ORGANIZATION",
      targetType: "Organization",
      targetId: "org-1",
      summary: "Marked Roshni Craft & Skills Collective as Verified demo partner.",
      createdAt: "2026-10-03T10:00:00Z"
    }
  ];
  return {
    users,
    beneficiaryProfiles,
    assessments,
    personalizedPlans,
    assistanceApplications,
    campaigns,
    pledges,
    organizations,
    courses,
    enrollments,
    opportunities,
    savedOpportunities,
    supportResources,
    notifications,
    chatSessions: [],
    adminActions,
    platformSettings: {
      demoModeEnabled: true,
      aiAssistantEnabled: true,
      scamGuidanceNotice: "Never pay registration fees, security deposits, or send CNIC copies to unverified job posters. Legitimate Uraan opportunities are always free to view and apply.",
      announcementBanner: "Demo Mode Active: Simulated donor pledges and sample listings are clearly marked for hackathon evaluation.",
      updatedAt: "2026-11-25T00:00:00Z"
    }
  };
}

// server/db.ts
function resolveDataDir() {
  const localDir = path.resolve(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "uraan-data");
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
  }
}
var DATA_DIR = resolveDataDir();
var DB_PATH = path.join(DATA_DIR, "uraan-db.json");
var memoryDb = null;
var writeQueue = Promise.resolve();
function sanitizeUser(user) {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}
function loadDatabase() {
  if (memoryDb) return memoryDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, "utf8");
      memoryDb = JSON.parse(raw);
      return memoryDb;
    } catch {
    }
  }
  memoryDb = createSeedDatabase();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(memoryDb, null, 2), "utf8");
  } catch {
  }
  return memoryDb;
}
async function saveDatabase(db) {
  memoryDb = db;
  writeQueue = writeQueue.then(async () => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = `${DB_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
      await fs.promises.rename(tmpPath, DB_PATH);
    } catch {
    }
  });
  return writeQueue;
}
function getAggregateImpactStats(db) {
  const beneficiaries = db.users.filter((u) => u.role === "beneficiary" && u.accountStatus === "active");
  const uniqueEnrolledLearners = new Set(db.enrollments.map((e) => e.userId));
  const completedEnrollments = db.enrollments.filter((e) => e.quizPassed || e.certificateIssuedAt);
  const submittedApps = db.assistanceApplications.filter((a) => a.status !== "Draft" && a.status !== "Withdrawn");
  const approvedApps = db.assistanceApplications.filter(
    (a) => a.status === "Approved" || a.status === "Completed"
  );
  const incomeMilestones = db.beneficiaryProfiles.filter(
    (p) => typeof p.voluntaryIncomePKR === "number" && p.voluntaryIncomePKR > 0
  );
  const verifiedOrgs = db.organizations.filter((o) => o.verificationStatus === "Verified");
  const categoryCounts = {
    "Digital Skills": 0,
    "Vocational Skills": 0,
    Entrepreneurship: 0
  };
  for (const enr of db.enrollments) {
    const course = db.courses.find((c) => c.id === enr.courseId);
    if (course && categoryCounts[course.category] !== void 0) {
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
    opportunitiesPublished: db.opportunities.filter((o) => o.verificationStatus !== "Flagged for Review").length,
    opportunitiesSavedOrAccessed: db.savedOpportunities.length,
    voluntaryIncomeMilestonesReported: incomeMilestones.length,
    verifiedOrganizations: verifiedOrgs.length,
    totalSimulatedPledgedPKR,
    totalCampaignGoalPKR,
    isDemoDataset: db.platformSettings.demoModeEnabled,
    categoryBreakdown: Object.entries(categoryCounts).map(([name, value]) => ({ name, value })),
    journeyBreakdown: [
      { stage: "Registered", count: beneficiaries.length },
      { stage: "Assessed", count: db.assessments.length },
      { stage: "AI Plan", count: db.personalizedPlans.length },
      { stage: "Enrolled", count: uniqueEnrolledLearners.size },
      { stage: "Income Milestone", count: incomeMilestones.length }
    ]
  };
}

// server/ai.ts
import { GoogleGenAI, Type } from "@google/genai";
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets to run AI features."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
async function generateEmpowermentPlanWithGemini(assessment, courses, userId) {
  const ai = getAiClient();
  const publishedCourses = courses.filter((c) => c.published).map((c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    difficulty: c.difficulty,
    duration: c.estimatedDuration
  }));
  const minimalContext = {
    educationLevel: assessment.educationLevel,
    generalRegion: assessment.generalLocation || "Pakistan",
    dependentChildrenCount: assessment.dependentChildren || "Not specified",
    currentEmploymentStatus: assessment.employmentStatus,
    availableDailyTime: assessment.dailyLearningHours,
    independentIncomeStatus: assessment.hasIndependentIncome,
    deviceAccess: assessment.hasSmartphone,
    internetAccess: assessment.internetAccess,
    existingSkills: assessment.existingSkills,
    learningInterests: assessment.learningInterests,
    supportInterests: assessment.supportRequirements,
    availablePlatformCourses: publishedCourses
  };
  const systemInstruction = `You are Uraan's Personalized Empowerment Engine supporting women in Pakistan moving toward financial independence.
Rules:
1. Use compassionate, respectful, simple English AND clear Urdu (in summaryUr). Avoid complex jargon.
2. Tailor every recommendation strictly to the user's education, existing skills, available hours, device/internet access, and regional context.
3. For recommendedCourses, choose ONLY from the provided availablePlatformCourses list using their exact id and title. Do not invent courses.
4. NEVER invent grants, scholarships, specific employers, job guarantees, or fake organizations. Clearly frame income pathways as general possibilities requiring effort and verification.
5. Never pressure the user to leave her home or disclose personal family matters.
6. Provide realistic, actionable next steps.`;
  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: `Create a practical, realistic personalized empowerment plan for this learner profile:
${JSON.stringify(minimalContext, null, 2)}`,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summaryEn: { type: Type.STRING },
          summaryUr: { type: Type.STRING },
          recommendedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedCourses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                courseId: { type: Type.STRING },
                title: { type: Type.STRING },
                reason: { type: Type.STRING }
              }
            }
          },
          estimatedDuration: { type: Type.STRING },
          requiredResources: { type: Type.ARRAY, items: { type: Type.STRING } },
          employmentPathways: { type: Type.ARRAY, items: { type: Type.STRING } },
          homeBasedBusinessIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
          incomeGeneratingOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
          relevantAssistancePrograms: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          suitabilityExplanations: { type: Type.ARRAY, items: { type: Type.STRING } },
          disclaimer: { type: Type.STRING }
        }
      }
    }
  });
  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response while generating your empowerment plan.");
  }
  const parsed = JSON.parse(rawText);
  const validCourseMap = new Map(courses.map((c) => [c.id, c]));
  const groundedCourses = (parsed.recommendedCourses || []).filter((rc) => validCourseMap.has(rc.courseId)).map((rc) => ({
    courseId: rc.courseId,
    title: validCourseMap.get(rc.courseId).title,
    reason: rc.reason
  }));
  return {
    id: `plan-${Date.now()}`,
    userId,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source: "gemini-4-hydrogen",
    summaryEn: parsed.summaryEn || "Personalized pathway ready.",
    summaryUr: parsed.summaryUr || "\u0622\u067E \u06A9\u0627 \u0630\u0627\u062A\u06CC \u062A\u0639\u0644\u06CC\u0645\u06CC \u0627\u0648\u0631 \u0645\u0639\u0627\u0634\u06CC \u0645\u0646\u0635\u0648\u0628\u06C1 \u062A\u06CC\u0627\u0631 \u06C1\u06D2\u06D4",
    recommendedSkills: parsed.recommendedSkills || [],
    recommendedCourses: groundedCourses.length > 0 ? groundedCourses : courses.slice(0, 3).map((c) => ({
      courseId: c.id,
      title: c.title,
      reason: "Beginner-friendly foundation matching your learning schedule."
    })),
    estimatedDuration: parsed.estimatedDuration || "6\u20138 weeks",
    requiredResources: parsed.requiredResources || [],
    employmentPathways: parsed.employmentPathways || [],
    homeBasedBusinessIdeas: parsed.homeBasedBusinessIdeas || [],
    incomeGeneratingOpportunities: parsed.incomeGeneratingOpportunities || [],
    relevantAssistancePrograms: parsed.relevantAssistancePrograms || [],
    suggestedNextSteps: parsed.suggestedNextSteps || [],
    suitabilityExplanations: parsed.suitabilityExplanations || [],
    disclaimer: parsed.disclaimer || "This AI-assisted plan offers educational guidance only. It does not guarantee income, employment, or financial assistance approval."
  };
}
var CRISIS_KEYWORDS = [
  "hit me",
  "beating",
  "abuse",
  "abusing",
  "domestic violence",
  "hurt me",
  "kill me",
  "unsafe at home",
  "immediate danger",
  "threatened",
  "suicide",
  "self harm",
  "\u0645\u0627\u0631\u062A\u0627",
  "\u062A\u0634\u062F\u062F",
  "\u062E\u0637\u0631\u06C1"
];
function detectCrisisDisclosure(text) {
  const lower = text.toLowerCase();
  return CRISIS_KEYWORDS.some((kw) => lower.includes(kw));
}
async function chatWithUraanAssistant(userMessage, recentHistory, preferredLanguage) {
  const ai = getAiClient();
  const safetyTriggered = detectCrisisDisclosure(userMessage);
  const systemInstruction = `You are Uraan Assistant, a calm, respectful, non-judgmental AI learning and economic empowerment companion for women in Pakistan.
Capabilities:
- Help users understand Uraan features (Learn to Earn courses, Needs Assessment, Financial Assistance applications, Find Opportunities, Support Resources).
- Explain beginner skills, how freelancing works safely, how to start a small home-based business, interview/resume tips, and simple household/business budgeting.
- Support both simple English and Urdu clearly (the user's interface preference is ${preferredLanguage === "ur" ? "Urdu (provide Urdu or clear bilingual Urdu/English)" : "English (respond in simple English, or Urdu if user writes in Urdu)"}).

STRICT ETHICAL & SAFETY BOUNDARIES:
1. NEVER diagnose medical or mental health conditions.
2. NEVER provide definitive legal advice.
3. NEVER tell a woman to leave or stay in an abusive household \u2014 protect her agency and informed choice.
4. NEVER make emergency risk decisions for the user or promise an automated rescue.
5. NEVER guarantee financial assistance approval, jobs, or specific income.
6. NEVER invent NGOs, phone numbers, addresses, or legal provisions. When referencing verified Pakistan emergency helplines, ONLY mention Punjab Women's Helpline 1043, Ministry of Human Rights Helpline 1099, Police 15, and Rescue 1122, and direct the user to Uraan's Emergency Resources page (/support-resources/emergency).
7. Always keep responses clear, concise, beginner-friendly, and clarify when helpful that you are an AI guide, not a substitute for qualified human professionals.`;
  const historyContents = recentHistory.slice(-8).map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.text }]
  }));
  const chat = ai.chats.create({
    model: "gemini-4-hydrogen",
    history: historyContents,
    config: {
      systemInstruction
    }
  });
  const promptText = safetyTriggered ? `${userMessage}

[System note: The user may be describing abuse or safety concerns. Respond with calm empathy first, do not tell them what decision to make, prioritize immediate human safety, and direct them to verified helplines (1043, 1099, 15, 1122) and human support in Uraan's Emergency Resources section.]` : userMessage;
  const response = await chat.sendMessage({ message: promptText });
  const reply = response.text?.trim();
  if (!reply) {
    throw new Error("Uraan Assistant received an empty response.");
  }
  return { reply, safetyTriggered };
}

// server.ts
function getBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice(7).trim();
}
function optionalAuth(req, _res, next) {
  const token = getBearerToken(req);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      req.auth = payload;
    }
  }
  next();
}
function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please sign in." });
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
  }
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user || user.accountStatus !== "active") {
    return res.status(403).json({ error: "Account unavailable or suspended." });
  }
  req.auth = { userId: user.id, role: user.role, exp: payload.exp };
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ error: "You do not have permission to access this resource." });
    }
    next();
  };
}
function isValidUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  loadDatabase();
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "uraan-api" });
  });
  app.get("/api/public/overview", (_req, res) => {
    const db = loadDatabase();
    res.json({
      courses: db.courses.filter((c) => c.published),
      opportunities: db.opportunities.filter((o) => o.verificationStatus !== "Flagged for Review"),
      verifiedOrganizations: db.organizations.filter((o) => o.verificationStatus === "Verified").map((o) => ({
        ...o,
        referrals: []
        // Never expose referral notes publicly
      })),
      supportResources: db.supportResources.filter((r) => r.verificationStatus !== "Suspended"),
      campaigns: db.campaigns.filter((c) => c.status !== "Paused"),
      impactStats: getAggregateImpactStats(db),
      platformSettings: db.platformSettings
    });
  });
  app.post("/api/public/contact", (req, res) => {
    const { name, topic, message } = req.body;
    if (!message || message.trim().length < 5) {
      return res.status(400).json({ error: "Please enter a short message (at least 5 characters)." });
    }
    return res.json({
      ok: true,
      receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
      confirmation: `Thank you${name ? `, ${name.trim().slice(0, 40)}` : ""}. Your inquiry regarding "${(topic || "General").slice(0, 60)}" has been recorded.`
    });
  });
  app.post("/api/auth/register", async (req, res) => {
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
      registrationType
    } = req.body;
    if (!displayName || displayName.trim().length < 2) {
      return res.status(400).json({ error: "Please provide a display name (at least 2 characters)." });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters long." });
    }
    if (!ageConfirmed) {
      return res.status(400).json({ error: "Please confirm that you are 18 years or older." });
    }
    if (!privacyConsent) {
      return res.status(400).json({ error: "Please consent to the Privacy & Safety terms to continue." });
    }
    const requestedRole = role === "donor" || role === "ngo" || role === "beneficiary" ? role : "beneficiary";
    const db = loadDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const userId = `${requestedRole}-${Date.now()}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newUser = {
      id: userId,
      displayName: displayName.trim().slice(0, 80),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: requestedRole,
      language: language === "ur" ? "ur" : "en",
      generalLocation: generalLocation?.trim().slice(0, 80) || "",
      ageConfirmed: true,
      privacyConsent: true,
      createdAt: now,
      accountStatus: "active",
      deletionRequested: false,
      discreetTabTitle: false,
      notificationPrefs: {
        inAppUpdates: true,
        opportunityAlerts: true,
        learningReminders: true,
        discreetTitlesOnly: true,
        externalEmailOptIn: false
      },
      isDemoAccount: false
    };
    db.users.push(newUser);
    if (requestedRole === "beneficiary") {
      db.beneficiaryProfiles.push({
        userId,
        preferredLanguage: newUser.language,
        generalLocation: newUser.generalLocation || "Pakistan",
        preferredGoals: [],
        voluntaryIncomePKR: null,
        incomeMilestoneNote: "",
        updatedAt: now
      });
      db.notifications.push({
        id: `not-${Date.now()}`,
        userId,
        title: "Welcome to Uraan",
        body: "Your private learning space is ready. You may complete your needs guide anytime.",
        category: "account",
        read: false,
        createdAt: now
      });
    }
    if (requestedRole === "ngo") {
      const org = {
        id: `org-${Date.now()}`,
        ownerUserId: userId,
        name: (organizationName || displayName).trim().slice(0, 120),
        registrationType: (registrationType || "Non-Profit / Community Organization").trim(),
        city: (organizationCity || generalLocation || "Pakistan").trim(),
        description: "Newly registered organization awaiting administrator verification.",
        focusAreas: ["Women Empowerment"],
        contactEmail: normalizedEmail,
        contactPhone: "Pending verification",
        verificationStatus: "Pending",
        verificationNotes: "Submitted upon registration for administrator review.",
        programs: [],
        referrals: [],
        isDemoData: false,
        createdAt: now
      };
      db.organizations.push(org);
    }
    await saveDatabase(db);
    const token = signSessionToken(newUser.id, newUser.role);
    return res.status(201).json({
      token,
      user: sanitizeUser(newUser)
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    if (user.accountStatus !== "active") {
      return res.status(403).json({ error: "This account is currently suspended." });
    }
    const token = signSessionToken(user.id, user.role);
    return res.json({ token, user: sanitizeUser(user) });
  });
  app.post("/api/auth/demo-login", (req, res) => {
    const db = loadDatabase();
    if (!db.platformSettings.demoModeEnabled || process.env.DEMO_MODE === "false") {
      return res.status(403).json({ error: "Demo access is disabled in production mode." });
    }
    const { role } = req.body;
    const targetEmailMap = {
      beneficiary: "ayesha.demo@uraan.example",
      donor: "donor.demo@uraan.example",
      ngo: "ngo.demo@uraan.example",
      admin: "admin.demo@uraan.example"
    };
    const targetEmail = role ? targetEmailMap[role] : null;
    if (!targetEmail) {
      return res.status(400).json({ error: "Select a valid demo role." });
    }
    const user = db.users.find((u) => u.email === targetEmail);
    if (!user) {
      return res.status(404).json({ error: "Demo account not found." });
    }
    const token = signSessionToken(user.id, user.role);
    return res.json({ token, user: sanitizeUser(user) });
  });
  app.get("/api/auth/me", requireAuth, (req, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth.userId);
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user: sanitizeUser(user) });
  });
  app.patch("/api/auth/settings", requireAuth, async (req, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth.userId);
    if (!user) return res.status(404).json({ error: "User not found." });
    const { displayName, language, generalLocation, discreetTabTitle, notificationPrefs } = req.body;
    if (displayName && displayName.trim().length >= 2) {
      user.displayName = displayName.trim().slice(0, 80);
    }
    if (language === "en" || language === "ur") {
      user.language = language;
    }
    if (typeof generalLocation === "string") {
      user.generalLocation = generalLocation.trim().slice(0, 80);
    }
    if (typeof discreetTabTitle === "boolean") {
      user.discreetTabTitle = discreetTabTitle;
    }
    if (notificationPrefs && typeof notificationPrefs === "object") {
      user.notificationPrefs = {
        ...user.notificationPrefs,
        ...notificationPrefs
      };
    }
    await saveDatabase(db);
    return res.json({ user: sanitizeUser(user) });
  });
  app.post("/api/auth/request-deletion", requireAuth, async (req, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth.userId);
    if (!user) return res.status(404).json({ error: "User not found." });
    user.deletionRequested = true;
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId: user.id,
      title: "Account request logged",
      body: "Your account removal request has been logged for confidential processing.",
      category: "account",
      read: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.json({ ok: true, user: sanitizeUser(user) });
  });
  app.get("/api/beneficiary/workspace", requireAuth, requireRole("beneficiary"), (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const profile = db.beneficiaryProfiles.find((p) => p.userId === userId) || null;
    const assessment = db.assessments.find((a) => a.userId === userId) || null;
    const plan = db.personalizedPlans.find((p) => p.userId === userId) || null;
    const applications = db.assistanceApplications.filter((a) => a.userId === userId);
    const enrollments = db.enrollments.filter((e) => e.userId === userId);
    const saved = db.savedOpportunities.filter((s) => s.userId === userId);
    const notifications = db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({
      profile,
      assessment,
      plan,
      applications,
      enrollments,
      savedOpportunities: saved,
      notifications,
      courses: db.courses.filter((c) => c.published),
      opportunities: db.opportunities.filter((o) => o.verificationStatus !== "Flagged for Review"),
      supportResources: db.supportResources.filter((r) => r.verificationStatus !== "Suspended")
    });
  });
  app.put("/api/beneficiary/profile", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const { preferredLanguage, generalLocation, preferredGoals, voluntaryIncomePKR, incomeMilestoneNote } = req.body;
    let profile = db.beneficiaryProfiles.find((p) => p.userId === userId);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (!profile) {
      profile = {
        userId,
        preferredLanguage: preferredLanguage || "en",
        generalLocation: generalLocation || "",
        preferredGoals: [],
        voluntaryIncomePKR: null,
        incomeMilestoneNote: "",
        updatedAt: now
      };
      db.beneficiaryProfiles.push(profile);
    }
    if (preferredLanguage === "en" || preferredLanguage === "ur") {
      profile.preferredLanguage = preferredLanguage;
    }
    if (typeof generalLocation === "string") {
      profile.generalLocation = generalLocation.trim().slice(0, 80);
    }
    if (Array.isArray(preferredGoals)) {
      profile.preferredGoals = preferredGoals.slice(0, 10).map((g) => String(g).slice(0, 100));
    }
    if (voluntaryIncomePKR === null || typeof voluntaryIncomePKR === "number" && voluntaryIncomePKR >= 0) {
      profile.voluntaryIncomePKR = voluntaryIncomePKR;
    }
    if (typeof incomeMilestoneNote === "string") {
      profile.incomeMilestoneNote = incomeMilestoneNote.trim().slice(0, 240);
    }
    profile.updatedAt = now;
    await saveDatabase(db);
    return res.json({ profile });
  });
  app.put("/api/beneficiary/assessment", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const body = req.body;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existingIndex = db.assessments.findIndex((a) => a.userId === userId);
    const record = {
      id: existingIndex >= 0 ? db.assessments[existingIndex].id : `assess-${Date.now()}`,
      userId,
      educationLevel: String(body.educationLevel || "Skipped / Prefer not to say"),
      generalLocation: String(body.generalLocation || "Pakistan"),
      dependentChildren: body.dependentChildren ? String(body.dependentChildren) : "",
      employmentStatus: String(body.employmentStatus || "Not specified"),
      dailyLearningHours: String(body.dailyLearningHours || "1\u20132 hours daily"),
      hasIndependentIncome: String(body.hasIndependentIncome || "Prefer not to say"),
      needsImmediateFinancialAid: String(body.needsImmediateFinancialAid || "Not specified"),
      hasSmartphone: String(body.hasSmartphone || "Yes"),
      internetAccess: String(body.internetAccess || "Mobile data"),
      supportTypesHelpful: Array.isArray(body.supportTypesHelpful) ? body.supportTypesHelpful.map(String) : [],
      existingSkills: Array.isArray(body.existingSkills) ? body.existingSkills.map(String) : [],
      otherSkillNote: body.otherSkillNote ? String(body.otherSkillNote).slice(0, 120) : "",
      learningInterests: Array.isArray(body.learningInterests) ? body.learningInterests.map(String) : [],
      supportRequirements: Array.isArray(body.supportRequirements) ? body.supportRequirements.map(String) : [],
      immediateSafetyFlag: Boolean(body.immediateSafetyFlag),
      updatedAt: now
    };
    if (existingIndex >= 0) {
      db.assessments[existingIndex] = record;
    } else {
      db.assessments.push(record);
    }
    await saveDatabase(db);
    return res.json({ assessment: record });
  });
  app.post("/api/beneficiary/plan/generate", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const assessment = db.assessments.find((a) => a.userId === userId);
    if (!assessment) {
      return res.status(400).json({
        error: "Please complete the Needs Assessment first so we can personalize your plan."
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
        title: "Learning plan refreshed",
        body: "Your updated learning recommendations are now saved.",
        category: "learning",
        read: false,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      await saveDatabase(db);
      return res.json({ plan });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to generate personalized plan right now.";
      return res.status(502).json({ error: message });
    }
  });
  app.patch("/api/beneficiary/plan/notes", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const plan = db.personalizedPlans.find((p) => p.userId === req.auth.userId);
    if (!plan) return res.status(404).json({ error: "Personalized plan not found." });
    plan.personalNotes = String(req.body.personalNotes || "").slice(0, 1e3);
    await saveDatabase(db);
    return res.json({ plan });
  });
  app.post("/api/beneficiary/applications", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const {
      preferredName,
      generalLocation,
      assistanceType,
      needsExplanation,
      dependentsCount,
      urgencyLevel,
      estimatedAmountPKR,
      preferredContactMethod,
      asDraft
    } = req.body;
    if (!preferredName || !assistanceType || !needsExplanation) {
      return res.status(400).json({ error: "Please complete the required assistance fields." });
    }
    const amount = Number(estimatedAmountPKR || 0);
    if (Number.isNaN(amount) || amount < 0 || amount > 1e6) {
      return res.status(400).json({ error: "Please enter a valid estimated PKR amount." });
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const application = {
      id: `app-${Date.now()}`,
      userId,
      preferredName: preferredName.trim().slice(0, 80),
      generalLocation: (generalLocation || "").trim().slice(0, 80),
      assistanceType: assistanceType.trim().slice(0, 100),
      needsExplanation: needsExplanation.trim().slice(0, 1200),
      dependentsCount: dependentsCount ? String(dependentsCount).slice(0, 10) : "",
      urgencyLevel: urgencyLevel === "Critical" || urgencyLevel === "Urgent" ? urgencyLevel : "Standard",
      estimatedAmountPKR: amount,
      preferredContactMethod: (preferredContactMethod || "In-app discreet messages only").slice(0, 80),
      status: asDraft ? "Draft" : "Submitted",
      adminMessages: [],
      createdAt: now,
      updatedAt: now,
      isDemoData: false
    };
    db.assistanceApplications.unshift(application);
    await saveDatabase(db);
    return res.status(201).json({ application });
  });
  app.patch("/api/beneficiary/applications/:id", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const appItem = db.assistanceApplications.find(
      (a) => a.id === req.params.id && a.userId === req.auth.userId
    );
    if (!appItem) return res.status(404).json({ error: "Application not found." });
    const { action, messageText, appealNote, estimatedAmountPKR, needsExplanation } = req.body;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (action === "submit" && appItem.status === "Draft") {
      appItem.status = "Submitted";
    } else if (action === "update_draft" && appItem.status === "Draft") {
      if (typeof needsExplanation === "string") appItem.needsExplanation = needsExplanation.slice(0, 1200);
      if (typeof estimatedAmountPKR === "number" && estimatedAmountPKR >= 0) {
        appItem.estimatedAmountPKR = estimatedAmountPKR;
      }
    } else if (action === "withdraw") {
      appItem.status = "Withdrawn";
    } else if (action === "reply" && messageText?.trim()) {
      appItem.adminMessages.push({
        id: `msg-${Date.now()}`,
        senderRole: "beneficiary",
        senderLabel: appItem.preferredName,
        text: messageText.trim().slice(0, 800),
        createdAt: now
      });
      if (appItem.status === "Additional Information Required") {
        appItem.status = "Under Review";
      }
    } else if (action === "appeal" && appealNote?.trim()) {
      appItem.appealNote = appealNote.trim().slice(0, 800);
      appItem.status = "Under Review";
    }
    appItem.updatedAt = now;
    await saveDatabase(db);
    return res.json({ application: appItem });
  });
  app.post("/api/beneficiary/enrollments", requireAuth, requireRole("beneficiary"), async (req, res) => {
    const db = loadDatabase();
    const userId = req.auth.userId;
    const { courseId } = req.body;
    const course = db.courses.find((c) => c.id === courseId && c.published);
    if (!course) return res.status(404).json({ error: "Course not found." });
    const existing = db.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
    if (existing) return res.json({ enrollment: existing });
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const enrollment = {
      id: `enr-${Date.now()}`,
      userId,
      courseId: course.id,
      completedLessonIds: [],
      quizPassed: false,
      enrolledAt: now,
      updatedAt: now
    };
    db.enrollments.push(enrollment);
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId,
      title: "Course started",
      body: `Enrolled in ${course.title}.`,
      category: "learning",
      read: false,
      createdAt: now
    });
    await saveDatabase(db);
    return res.status(201).json({ enrollment });
  });
  app.post(
    "/api/beneficiary/enrollments/:courseId/complete-lesson",
    requireAuth,
    requireRole("beneficiary"),
    async (req, res) => {
      const db = loadDatabase();
      const enrollment = db.enrollments.find(
        (e) => e.userId === req.auth.userId && e.courseId === req.params.courseId
      );
      if (!enrollment) return res.status(404).json({ error: "Please enroll in this course first." });
      const { lessonId } = req.body;
      if (!lessonId) return res.status(400).json({ error: "lessonId required." });
      if (!enrollment.completedLessonIds.includes(lessonId)) {
        enrollment.completedLessonIds.push(lessonId);
      }
      enrollment.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      await saveDatabase(db);
      return res.json({ enrollment });
    }
  );
  app.post(
    "/api/beneficiary/enrollments/:courseId/submit-quiz",
    requireAuth,
    requireRole("beneficiary"),
    async (req, res) => {
      const db = loadDatabase();
      const enrollment = db.enrollments.find(
        (e) => e.userId === req.auth.userId && e.courseId === req.params.courseId
      );
      if (!enrollment) return res.status(404).json({ error: "Please enroll in this course first." });
      const course = db.courses.find((c) => c.id === req.params.courseId);
      if (!course) return res.status(404).json({ error: "Course not found." });
      const { answers } = req.body;
      const total = course.quiz.length || 1;
      let correct = 0;
      for (const q of course.quiz) {
        if (answers && answers[q.id] === q.correctIndex) correct += 1;
      }
      const score = Math.round(correct / total * 100);
      const passed = score >= 60;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      enrollment.quizScore = score;
      enrollment.quizPassed = passed;
      if (passed && !enrollment.certificateIssuedAt) {
        enrollment.certificateIssuedAt = now;
        enrollment.certificateCode = `URAAN-CERT-${course.id.slice(-4).toUpperCase()}-${String(Date.now()).slice(-4)}`;
        db.notifications.push({
          id: `not-${Date.now()}`,
          userId: req.auth.userId,
          title: "Course completion recorded",
          body: `You completed ${course.title} and unlocked your Uraan certificate.`,
          category: "learning",
          read: false,
          createdAt: now
        });
      }
      enrollment.updatedAt = now;
      await saveDatabase(db);
      return res.json({ enrollment, score, passed });
    }
  );
  app.post(
    "/api/beneficiary/saved-opportunities/:oppId",
    requireAuth,
    requireRole("beneficiary"),
    async (req, res) => {
      const db = loadDatabase();
      const userId = req.auth.userId;
      const oppId = String(req.params.oppId);
      if (!db.savedOpportunities.some((s) => s.userId === userId && s.opportunityId === oppId)) {
        db.savedOpportunities.push({
          id: `sav-${Date.now()}`,
          userId,
          opportunityId: oppId,
          savedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
        await saveDatabase(db);
      }
      return res.json({ savedOpportunities: db.savedOpportunities.filter((s) => s.userId === userId) });
    }
  );
  app.delete(
    "/api/beneficiary/saved-opportunities/:oppId",
    requireAuth,
    requireRole("beneficiary"),
    async (req, res) => {
      const db = loadDatabase();
      const userId = req.auth.userId;
      db.savedOpportunities = db.savedOpportunities.filter(
        (s) => !(s.userId === userId && s.opportunityId === req.params.oppId)
      );
      await saveDatabase(db);
      return res.json({ savedOpportunities: db.savedOpportunities.filter((s) => s.userId === userId) });
    }
  );
  app.post(
    "/api/beneficiary/opportunities/:oppId/report",
    requireAuth,
    async (req, res) => {
      const db = loadDatabase();
      const opp = db.opportunities.find((o) => o.id === req.params.oppId);
      if (!opp) return res.status(404).json({ error: "Opportunity not found." });
      opp.reportedCount += 1;
      if (opp.reportedCount >= 2) {
        opp.verificationStatus = "Flagged for Review";
      }
      await saveDatabase(db);
      return res.json({ ok: true, opportunity: opp });
    }
  );
  app.patch("/api/beneficiary/notifications/:id/read", requireAuth, async (req, res) => {
    const db = loadDatabase();
    const note = db.notifications.find((n) => n.id === req.params.id && n.userId === req.auth.userId);
    if (note) {
      note.read = true;
      await saveDatabase(db);
    }
    return res.json({ ok: true });
  });
  app.get("/api/ai/chat/history", requireAuth, (req, res) => {
    const db = loadDatabase();
    const session = db.chatSessions.find((s) => s.userId === req.auth.userId);
    return res.json({ messages: session?.messages || [] });
  });
  app.post("/api/ai/chat", optionalAuth, async (req, res) => {
    const db = loadDatabase();
    if (!db.platformSettings.aiAssistantEnabled) {
      return res.status(503).json({ error: "Uraan Assistant is currently paused by an administrator." });
    }
    const { message, language, history } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Please write a question or topic." });
    }
    const userId = req.auth?.userId;
    let session = userId ? db.chatSessions.find((s) => s.userId === userId) : void 0;
    const recentHistory = session ? session.messages : (history || []).map((m, idx) => ({
      id: `guest-${idx}`,
      role: m.role,
      text: m.text,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    }));
    try {
      const { reply, safetyTriggered } = await chatWithUraanAssistant(
        message.trim(),
        recentHistory,
        language === "ur" ? "ur" : "en"
      );
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const userMsg = { id: `cm-u-${Date.now()}`, role: "user", text: message.trim(), createdAt: now };
      const aiMsg = {
        id: `cm-a-${Date.now() + 1}`,
        role: "assistant",
        text: reply,
        safetyTriggered,
        createdAt: now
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
      const errMsg = err instanceof Error ? err.message : "Unable to reach Uraan Assistant right now.";
      return res.status(502).json({ error: errMsg });
    }
  });
  app.get("/api/donor/workspace", requireAuth, requireRole("donor"), (req, res) => {
    const db = loadDatabase();
    const myPledges = db.pledges.filter((p) => p.donorId === req.auth.userId);
    return res.json({
      campaigns: db.campaigns,
      myPledges,
      impactStats: getAggregateImpactStats(db)
    });
  });
  app.post("/api/donor/pledges", requireAuth, requireRole("donor"), async (req, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.auth.userId);
    if (!user) return res.status(404).json({ error: "Donor account not found." });
    const { campaignId, amountPKR, note } = req.body;
    const campaign = db.campaigns.find((c) => c.id === campaignId && c.status === "Active");
    if (!campaign) return res.status(404).json({ error: "Active campaign not found." });
    const amount = Number(amountPKR || 0);
    if (Number.isNaN(amount) || amount < 500 || amount > 5e6) {
      return res.status(400).json({ error: "Simulated pledge amount must be between PKR 500 and 5,000,000." });
    }
    const pledge = {
      id: `plg-${Date.now()}`,
      donorId: user.id,
      donorDisplayName: user.displayName,
      campaignId: campaign.id,
      campaignTitle: campaign.title,
      amountPKR: amount,
      note: note?.trim().slice(0, 200),
      status: "Simulated Pledge Recorded",
      isSimulated: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    campaign.pledgedPKR += amount;
    db.pledges.unshift(pledge);
    await saveDatabase(db);
    return res.status(201).json({ pledge, campaign });
  });
  app.get("/api/ngo/workspace", requireAuth, requireRole("ngo"), (req, res) => {
    const db = loadDatabase();
    const organization = db.organizations.find((o) => o.ownerUserId === req.auth.userId) || null;
    return res.json({ organization });
  });
  app.put("/api/ngo/organization", requireAuth, requireRole("ngo"), async (req, res) => {
    const db = loadDatabase();
    const { name, registrationType, city, description, focusAreas, contactEmail, contactPhone, website } = req.body;
    if (!isValidUrl(website)) {
      return res.status(400).json({ error: "Website URL must start with http:// or https://." });
    }
    let org = db.organizations.find((o) => o.ownerUserId === req.auth.userId);
    if (!org) {
      org = {
        id: `org-${Date.now()}`,
        ownerUserId: req.auth.userId,
        name: String(name || "Partner Organization").slice(0, 120),
        registrationType: String(registrationType || "Non-Profit"),
        city: String(city || "Pakistan"),
        description: String(description || ""),
        focusAreas: Array.isArray(focusAreas) ? focusAreas.map(String) : [],
        contactEmail: String(contactEmail || ""),
        contactPhone: String(contactPhone || ""),
        website: website || "",
        verificationStatus: "Pending",
        programs: [],
        referrals: [],
        isDemoData: false,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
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
      if (typeof website === "string") org.website = website.trim();
    }
    await saveDatabase(db);
    return res.json({ organization: org });
  });
  app.post("/api/ngo/programs", requireAuth, requireRole("ngo"), async (req, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth.userId);
    if (!org) return res.status(404).json({ error: "Organization profile not found." });
    const { title, type, description, generalLocation, availability } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: "Program title and description are required." });
    }
    const program = {
      id: `prog-${Date.now()}`,
      title: title.trim().slice(0, 120),
      type: type === "Training" || type === "Service" ? type : "Assistance",
      description: description.trim().slice(0, 500),
      generalLocation: (generalLocation || org.city).trim().slice(0, 80),
      availability: availability === "Waitlist" || availability === "Closed" ? availability : "Open",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    org.programs.unshift(program);
    await saveDatabase(db);
    return res.status(201).json({ organization: org });
  });
  app.patch("/api/ngo/programs/:progId", requireAuth, requireRole("ngo"), async (req, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth.userId);
    if (!org) return res.status(404).json({ error: "Organization not found." });
    const prog = org.programs.find((p) => p.id === req.params.progId);
    if (!prog) return res.status(404).json({ error: "Program not found." });
    const { availability, description, title } = req.body;
    if (availability === "Open" || availability === "Waitlist" || availability === "Closed") {
      prog.availability = availability;
    }
    if (description) prog.description = description.trim().slice(0, 500);
    if (title) prog.title = title.trim().slice(0, 120);
    prog.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await saveDatabase(db);
    return res.json({ organization: org });
  });
  app.patch("/api/ngo/referrals/:refId", requireAuth, requireRole("ngo"), async (req, res) => {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.ownerUserId === req.auth.userId);
    if (!org) return res.status(404).json({ error: "Organization not found." });
    const referral = org.referrals.find((r) => r.id === req.params.refId);
    if (!referral) return res.status(404).json({ error: "Referral not found." });
    const { status, notes } = req.body;
    if (status) referral.status = status;
    if (typeof notes === "string") referral.notes = notes.trim().slice(0, 400);
    await saveDatabase(db);
    return res.json({ organization: org });
  });
  app.get("/api/admin/workspace", requireAuth, requireRole("admin"), (_req, res) => {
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
      impactStats: getAggregateImpactStats(db)
    });
  });
  app.patch("/api/admin/applications/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const appItem = db.assistanceApplications.find((a) => a.id === req.params.id);
    if (!appItem) return res.status(404).json({ error: "Application not found." });
    const { status, approvedAmountPKR, distributedAmountPKR, decisionReason, adminMessage } = req.body;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (status) appItem.status = status;
    if (typeof approvedAmountPKR === "number" && approvedAmountPKR >= 0) {
      appItem.approvedAmountPKR = approvedAmountPKR;
    }
    if (typeof distributedAmountPKR === "number" && distributedAmountPKR >= 0) {
      appItem.distributedAmountPKR = distributedAmountPKR;
    }
    if (typeof decisionReason === "string") {
      appItem.decisionReason = decisionReason.trim().slice(0, 500);
    }
    if (adminMessage?.trim()) {
      appItem.adminMessages.push({
        id: `msg-${Date.now()}`,
        senderRole: "admin",
        senderLabel: "Uraan Program Review",
        text: adminMessage.trim().slice(0, 800),
        createdAt: now
      });
    }
    appItem.updatedAt = now;
    db.notifications.push({
      id: `not-${Date.now()}`,
      userId: appItem.userId,
      title: "Request status updated",
      body: "There is a new update on one of your submitted requests. Open My Applications to view.",
      category: "assistance",
      read: false,
      createdAt: now
    });
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: `APPLICATION_${(status || "UPDATED").toUpperCase()}`,
      targetType: "AssistanceApplication",
      targetId: appItem.id,
      summary: `Updated application ${appItem.id} to ${appItem.status}${appItem.approvedAmountPKR ? ` (PKR ${appItem.approvedAmountPKR})` : ""}.`,
      createdAt: now
    });
    await saveDatabase(db);
    return res.json({ application: appItem });
  });
  app.patch("/api/admin/users/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: "User not found." });
    if (target.id === req.auth.userId) {
      return res.status(400).json({ error: "Cannot change your own active admin status here." });
    }
    const { role, accountStatus } = req.body;
    if (role && ["beneficiary", "donor", "ngo", "admin"].includes(role)) {
      target.role = role;
    }
    if (accountStatus === "active" || accountStatus === "suspended") {
      target.accountStatus = accountStatus;
    }
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "UPDATE_USER",
      targetType: "User",
      targetId: target.id,
      summary: `Updated user ${target.displayName} (${target.role}, ${target.accountStatus}).`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.json({ user: sanitizeUser(target) });
  });
  app.patch("/api/admin/organizations/:id/verify", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const org = db.organizations.find((o) => o.id === req.params.id);
    if (!org) return res.status(404).json({ error: "Organization not found." });
    const { verificationStatus, verificationNotes } = req.body;
    if (!verificationStatus) return res.status(400).json({ error: "verificationStatus required." });
    org.verificationStatus = verificationStatus;
    if (typeof verificationNotes === "string") org.verificationNotes = verificationNotes.trim().slice(0, 400);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: `ORG_${verificationStatus.toUpperCase()}`,
      targetType: "Organization",
      targetId: org.id,
      summary: `Set ${org.name} status to ${verificationStatus}.`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.json({ organization: org });
  });
  app.post("/api/admin/campaigns", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const { title, category, description, goalPKR, beneficiariesTarget } = req.body;
    if (!title || !description || !goalPKR) {
      return res.status(400).json({ error: "Title, description, and goal amount are required." });
    }
    const campaign = {
      id: `camp-${Date.now()}`,
      title: title.trim().slice(0, 120),
      category: (category || "General Support").trim(),
      description: description.trim().slice(0, 500),
      goalPKR: Number(goalPKR),
      pledgedPKR: 0,
      disbursedPKR: 0,
      beneficiariesTarget: Number(beneficiariesTarget || 10),
      status: "Active",
      isDemoData: db.platformSettings.demoModeEnabled,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.campaigns.unshift(campaign);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "CREATE_CAMPAIGN",
      targetType: "Campaign",
      targetId: campaign.id,
      summary: `Created campaign "${campaign.title}" (Goal PKR ${campaign.goalPKR}).`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.status(201).json({ campaign });
  });
  app.post("/api/admin/courses", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const { title, titleUr, category, subcategory, difficulty, estimatedDuration, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: "Course title and description are required." });
    }
    const courseId = `course-${Date.now()}`;
    const course = {
      id: courseId,
      title: title.trim().slice(0, 120),
      titleUr: (titleUr || title).trim().slice(0, 140),
      category: category === "Vocational Skills" || category === "Entrepreneurship" ? category : "Digital Skills",
      subcategory: (subcategory || "General").trim(),
      difficulty: difficulty === "Intermediate" ? "Intermediate" : "Beginner",
      estimatedDuration: (estimatedDuration || "3 hours").trim(),
      description: description.trim().slice(0, 500),
      descriptionUr: description.trim().slice(0, 500),
      learningObjectives: ["Build foundational confidence and practical readiness"],
      modules: [
        {
          id: `m-${Date.now()}`,
          title: "Getting Started",
          lessons: [
            {
              id: `l-${Date.now()}`,
              title: "Core Concepts & Practical Steps",
              titleUr: "\u0628\u0646\u06CC\u0627\u062F\u06CC \u062A\u0635\u0648\u0631\u0627\u062A \u0627\u0648\u0631 \u0639\u0645\u0644\u06CC \u0627\u0642\u062F\u0627\u0645\u0627\u062A",
              durationMinutes: 20,
              contentEn: description.trim(),
              contentUr: "\u0627\u0633 \u0633\u0628\u0642 \u0645\u06CC\u06BA \u0622\u067E \u0628\u0646\u06CC\u0627\u062F\u06CC \u0639\u0645\u0644\u06CC \u0645\u06C1\u0627\u0631\u062A\u0648\u06BA \u06A9\u0627 \u0622\u063A\u0627\u0632 \u06A9\u0631\u06CC\u06BA \u06AF\u06CC\u06D4",
              practicalExercise: "Write down 3 practical steps you can try this week.",
              practicalExerciseUr: "\u0627\u0633 \u06C1\u0641\u062A\u06D2 \u0622\u0632\u0645\u0627\u0646\u06D2 \u06A9\u06D2 \u0644\u06CC\u06D2 3 \u0639\u0645\u0644\u06CC \u0627\u0642\u062F\u0627\u0645\u0627\u062A \u062A\u062D\u0631\u06CC\u0631 \u06A9\u0631\u06CC\u06BA\u06D4"
            }
          ]
        }
      ],
      quiz: [
        {
          id: `q-${Date.now()}`,
          question: `What is the primary goal of ${title.trim()}?`,
          options: ["Building practical independent skills", "Skipping safety checks", "Paying upfront fees"],
          correctIndex: 0
        }
      ],
      published: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.courses.unshift(course);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "CREATE_COURSE",
      targetType: "Course",
      targetId: course.id,
      summary: `Published new course "${course.title}".`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.status(201).json({ course });
  });
  app.patch("/api/admin/courses/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: "Course not found." });
    if (typeof req.body.published === "boolean") course.published = req.body.published;
    await saveDatabase(db);
    return res.json({ course });
  });
  app.post("/api/admin/opportunities", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const body = req.body;
    if (!body.title || !body.employer || !body.description) {
      return res.status(400).json({ error: "Title, employer, and description are required." });
    }
    if (!isValidUrl(body.applicationLink)) {
      return res.status(400).json({ error: "Application link must be a valid http(s) URL." });
    }
    const opp = {
      id: `opp-${Date.now()}`,
      title: body.title.trim().slice(0, 120),
      employer: body.employer.trim().slice(0, 100),
      category: body.category || "Remote Jobs",
      description: body.description.trim().slice(0, 600),
      requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills.map(String) : ["Communication"],
      experienceLevel: body.experienceLevel || "Beginner",
      workType: body.workType || "Remote",
      location: (body.location || "Remote").trim(),
      compensationInfo: (body.compensationInfo || "Specified upon verification").trim(),
      applicationInstructions: (body.applicationInstructions || "Follow verified employer link.").trim(),
      applicationLink: body.applicationLink?.trim(),
      verificationStatus: "Admin Approved",
      isDemoData: Boolean(body.isDemoData),
      reportedCount: 0,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.opportunities.unshift(opp);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "CREATE_OPPORTUNITY",
      targetType: "Opportunity",
      targetId: opp.id,
      summary: `Published opportunity "${opp.title}" (${opp.verificationStatus}).`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.status(201).json({ opportunity: opp });
  });
  app.patch("/api/admin/opportunities/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const opp = db.opportunities.find((o) => o.id === req.params.id);
    if (!opp) return res.status(404).json({ error: "Opportunity not found." });
    if (req.body.verificationStatus) opp.verificationStatus = req.body.verificationStatus;
    await saveDatabase(db);
    return res.json({ opportunity: opp });
  });
  app.post("/api/admin/support-resources", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const body = req.body;
    if (!body.name || !body.description || !body.contactDetails) {
      return res.status(400).json({ error: "Name, description, and contact details are required." });
    }
    if (!isValidUrl(body.officialWebsite)) {
      return res.status(400).json({ error: "Official website must be http(s)." });
    }
    const resource = {
      id: `res-${Date.now()}`,
      name: body.name.trim().slice(0, 120),
      category: body.category || "Women's Protection",
      description: body.description.trim().slice(0, 600),
      servicesOffered: Array.isArray(body.servicesOffered) ? body.servicesOffered.map(String) : ["Guidance"],
      generalLocation: (body.generalLocation || "Pakistan").trim(),
      contactDetails: body.contactDetails.trim().slice(0, 160),
      officialWebsite: body.officialWebsite?.trim(),
      availabilityInfo: (body.availabilityInfo || "Admin verified listing").trim(),
      verificationStatus: body.verificationStatus || "Verified Partner",
      isEmergency: Boolean(body.isEmergency),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.supportResources.unshift(resource);
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "CREATE_RESOURCE",
      targetType: "SupportResource",
      targetId: resource.id,
      summary: `Added support resource "${resource.name}" (${resource.verificationStatus}).`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.status(201).json({ resource });
  });
  app.patch("/api/admin/support-resources/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const resItem = db.supportResources.find((r) => r.id === req.params.id);
    if (!resItem) return res.status(404).json({ error: "Support resource not found." });
    if (req.body.verificationStatus) resItem.verificationStatus = req.body.verificationStatus;
    if (typeof req.body.isEmergency === "boolean") resItem.isEmergency = req.body.isEmergency;
    await saveDatabase(db);
    return res.json({ resource: resItem });
  });
  app.delete("/api/admin/support-resources/:id", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    db.supportResources = db.supportResources.filter((r) => r.id !== req.params.id);
    await saveDatabase(db);
    return res.json({ ok: true });
  });
  app.patch("/api/admin/settings", requireAuth, requireRole("admin"), async (req, res) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.auth.userId);
    const { demoModeEnabled, aiAssistantEnabled, scamGuidanceNotice, announcementBanner } = req.body;
    if (typeof demoModeEnabled === "boolean") db.platformSettings.demoModeEnabled = demoModeEnabled;
    if (typeof aiAssistantEnabled === "boolean") db.platformSettings.aiAssistantEnabled = aiAssistantEnabled;
    if (typeof scamGuidanceNotice === "string") db.platformSettings.scamGuidanceNotice = scamGuidanceNotice.slice(0, 500);
    if (typeof announcementBanner === "string") db.platformSettings.announcementBanner = announcementBanner.slice(0, 400);
    db.platformSettings.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.adminActions.unshift({
      id: `act-${Date.now()}`,
      adminUserId: req.auth.userId,
      adminLabel: admin?.displayName || "Admin",
      actionType: "UPDATE_PLATFORM_SETTINGS",
      targetType: "PlatformSettings",
      targetId: "global",
      summary: "Updated platform settings and content notices.",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await saveDatabase(db);
    return res.json({ platformSettings: db.platformSettings });
  });
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distDir, "index.html"));
    });
  }
  const PORT = Number(process.env.PORT) || 3e3;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Uraan server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start Uraan server:", err);
  process.exit(1);
});
