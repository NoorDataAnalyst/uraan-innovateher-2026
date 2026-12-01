import { GoogleGenAI, Type } from '@google/genai';
import type {
  ChatMessage,
  Course,
  NeedsAssessment,
  PersonalizedPlan,
} from '../src/types/uraan.js';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets to run AI features.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateEmpowermentPlanWithGemini(
  assessment: NeedsAssessment,
  courses: Course[],
  userId: string
): Promise<PersonalizedPlan> {
  const ai = getAiClient();

  const publishedCourses = courses
    .filter((c) => c.published)
    .map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      difficulty: c.difficulty,
      duration: c.estimatedDuration,
    }));

  // Send ONLY minimal non-identifying context — never names, emails, or personal abuse disclosures
  const minimalContext = {
    educationLevel: assessment.educationLevel,
    generalRegion: assessment.generalLocation || 'Pakistan',
    dependentChildrenCount: assessment.dependentChildren || 'Not specified',
    currentEmploymentStatus: assessment.employmentStatus,
    availableDailyTime: assessment.dailyLearningHours,
    independentIncomeStatus: assessment.hasIndependentIncome,
    deviceAccess: assessment.hasSmartphone,
    internetAccess: assessment.internetAccess,
    existingSkills: assessment.existingSkills,
    learningInterests: assessment.learningInterests,
    supportInterests: assessment.supportRequirements,
    availablePlatformCourses: publishedCourses,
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
    model: 'gemini-4-hydrogen',
    contents: `Create a practical, realistic personalized empowerment plan for this learner profile:\n${JSON.stringify(minimalContext, null, 2)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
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
                reason: { type: Type.STRING },
              },
            },
          },
          estimatedDuration: { type: Type.STRING },
          requiredResources: { type: Type.ARRAY, items: { type: Type.STRING } },
          employmentPathways: { type: Type.ARRAY, items: { type: Type.STRING } },
          homeBasedBusinessIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
          incomeGeneratingOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
          relevantAssistancePrograms: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          suitabilityExplanations: { type: Type.ARRAY, items: { type: Type.STRING } },
          disclaimer: { type: Type.STRING },
        },
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response while generating your empowerment plan.');
  }

  const parsed = JSON.parse(rawText) as Omit<
    PersonalizedPlan,
    'id' | 'userId' | 'generatedAt' | 'source'
  >;

  // Ground courseIds strictly to real courses
  const validCourseMap = new Map(courses.map((c) => [c.id, c]));
  const groundedCourses = (parsed.recommendedCourses || [])
    .filter((rc) => validCourseMap.has(rc.courseId))
    .map((rc) => ({
      courseId: rc.courseId,
      title: validCourseMap.get(rc.courseId)!.title,
      reason: rc.reason,
    }));

  return {
    id: `plan-${Date.now()}`,
    userId,
    generatedAt: new Date().toISOString(),
    source: 'gemini-4-hydrogen',
    summaryEn: parsed.summaryEn || 'Personalized pathway ready.',
    summaryUr: parsed.summaryUr || 'آپ کا ذاتی تعلیمی اور معاشی منصوبہ تیار ہے۔',
    recommendedSkills: parsed.recommendedSkills || [],
    recommendedCourses:
      groundedCourses.length > 0
        ? groundedCourses
        : courses.slice(0, 3).map((c) => ({
            courseId: c.id,
            title: c.title,
            reason: 'Beginner-friendly foundation matching your learning schedule.',
          })),
    estimatedDuration: parsed.estimatedDuration || '6–8 weeks',
    requiredResources: parsed.requiredResources || [],
    employmentPathways: parsed.employmentPathways || [],
    homeBasedBusinessIdeas: parsed.homeBasedBusinessIdeas || [],
    incomeGeneratingOpportunities: parsed.incomeGeneratingOpportunities || [],
    relevantAssistancePrograms: parsed.relevantAssistancePrograms || [],
    suggestedNextSteps: parsed.suggestedNextSteps || [],
    suitabilityExplanations: parsed.suitabilityExplanations || [],
    disclaimer:
      parsed.disclaimer ||
      'This AI-assisted plan offers educational guidance only. It does not guarantee income, employment, or financial assistance approval.',
  };
}

const CRISIS_KEYWORDS = [
  'hit me',
  'beating',
  'abuse',
  'abusing',
  'domestic violence',
  'hurt me',
  'kill me',
  'unsafe at home',
  'immediate danger',
  'threatened',
  'suicide',
  'self harm',
  'مارتا',
  'تشدد',
  'خطرہ',
];

export function detectCrisisDisclosure(text: string): boolean {
  const lower = text.toLowerCase();
  return CRISIS_KEYWORDS.some((kw) => lower.includes(kw));
}

export async function chatWithUraanAssistant(
  userMessage: string,
  recentHistory: ChatMessage[],
  preferredLanguage: 'en' | 'ur'
): Promise<{ reply: string; safetyTriggered: boolean }> {
  const ai = getAiClient();
  const safetyTriggered = detectCrisisDisclosure(userMessage);

  const systemInstruction = `You are Uraan Assistant, a calm, respectful, non-judgmental AI learning and economic empowerment companion for women in Pakistan.
Capabilities:
- Help users understand Uraan features (Learn to Earn courses, Needs Assessment, Financial Assistance applications, Find Opportunities, Support Resources).
- Explain beginner skills, how freelancing works safely, how to start a small home-based business, interview/resume tips, and simple household/business budgeting.
- Support both simple English and Urdu clearly (the user's interface preference is ${preferredLanguage === 'ur' ? 'Urdu (provide Urdu or clear bilingual Urdu/English)' : 'English (respond in simple English, or Urdu if user writes in Urdu)'}).

STRICT ETHICAL & SAFETY BOUNDARIES:
1. NEVER diagnose medical or mental health conditions.
2. NEVER provide definitive legal advice.
3. NEVER tell a woman to leave or stay in an abusive household — protect her agency and informed choice.
4. NEVER make emergency risk decisions for the user or promise an automated rescue.
5. NEVER guarantee financial assistance approval, jobs, or specific income.
6. NEVER invent NGOs, phone numbers, addresses, or legal provisions. When referencing verified Pakistan emergency helplines, ONLY mention Punjab Women's Helpline 1043, Ministry of Human Rights Helpline 1099, Police 15, and Rescue 1122, and direct the user to Uraan's Emergency Resources page (/support-resources/emergency).
7. Always keep responses clear, concise, beginner-friendly, and clarify when helpful that you are an AI guide, not a substitute for qualified human professionals.`;

  const historyContents = recentHistory.slice(-8).map((m) => ({
    role: m.role === 'user' ? ('user' as const) : ('model' as const),
    parts: [{ text: m.text }],
  }));

  const chat = ai.chats.create({
    model: 'gemini-4-hydrogen',
    history: historyContents,
    config: {
      systemInstruction,
    },
  });

  const promptText = safetyTriggered
    ? `${userMessage}\n\n[System note: The user may be describing abuse or safety concerns. Respond with calm empathy first, do not tell them what decision to make, prioritize immediate human safety, and direct them to verified helplines (1043, 1099, 15, 1122) and human support in Uraan's Emergency Resources section.]`
    : userMessage;

  const response = await chat.sendMessage({ message: promptText });
  const reply = response.text?.trim();
  if (!reply) {
    throw new Error('Uraan Assistant received an empty response.');
  }

  return { reply, safetyTriggered };
}
