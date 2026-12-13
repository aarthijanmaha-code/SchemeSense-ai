import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function safeJsonCall<T>(prompt: string, systemInstruction: string, responseSchema: any, fallback: () => T): Promise<{ data: T; aiPowered: boolean }> {
  const ai = getClient();
  if (!ai) {
    return { data: fallback(), aiPowered: false };
  }
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const raw = (response.text ?? '').trim();
    if (!raw) return { data: fallback(), aiPowered: false };
    const parsed = JSON.parse(raw) as T;
    return { data: parsed, aiPowered: true };
  } catch (err) {
    console.warn('[GeminiService] Falling back due to API error:', err instanceof Error ? err.message : String(err));
    return { data: fallback(), aiPowered: false };
  }
}

async function safeTextCall(prompt: string, systemInstruction: string, fallback: () => string): Promise<{ text: string; aiPowered: boolean }> {
  const ai = getClient();
  if (!ai) {
    return { text: fallback(), aiPowered: false };
  }
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const text = (response.text ?? '').trim();
    return text ? { text, aiPowered: true } : { text: fallback(), aiPowered: false };
  } catch (err) {
    console.warn('[GeminiService] Text fallback triggered:', err instanceof Error ? err.message : String(err));
    return { text: fallback(), aiPowered: false };
  }
}

// 1. Personalized Study Timetable Generation
export async function generateStudyTimetableAI(params: {
  examName: string;
  dailyHours: number;
  preparationLevel: string;
  subjects: { name: string; topics: { title: string; difficulty: string }[] }[];
}) {
  const fallback = () => {
    const totalMinutes = params.dailyHours * 60;
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const subList = params.subjects.length > 0 ? params.subjects : [{ name: 'General Studies', topics: [{ title: 'Core Fundamentals', difficulty: 'Medium' }] }];
    const weeklySchedule = days.map((day, idx) => {
      const sub = subList[idx % subList.length];
      const topicNames = sub.topics.slice(0, 2).map((t) => t.title);
      return {
        day,
        focusSubject: sub.name,
        topics: topicNames.length ? topicNames : ['Consolidated Practice & Revision'],
        allocatedMinutes: Math.round(totalMinutes * 0.75),
        revisionMinutes: Math.round(totalMinutes * 0.25),
      };
    });
    return {
      strategySummary: `Balanced ${params.dailyHours}-hour/day ${params.preparationLevel} roadmap for ${params.examName}. Allocates 75% of daily time to core syllabus mastery and 25% to active recall quizzes and spaced revision.`,
      weeklySchedule,
    };
  };

  const schema = {
    type: Type.OBJECT,
    properties: {
      strategySummary: { type: Type.STRING },
      weeklySchedule: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.STRING },
            focusSubject: { type: Type.STRING },
            topics: { type: Type.ARRAY, items: { type: Type.STRING } },
            allocatedMinutes: { type: Type.INTEGER },
            revisionMinutes: { type: Type.INTEGER },
          },
          required: ['day', 'focusSubject', 'topics', 'allocatedMinutes', 'revisionMinutes'],
        },
      },
    },
    required: ['strategySummary', 'weeklySchedule'],
  };

  const prompt = `Create a 7-day study timetable for an Indian student preparing for "${params.examName}".
Daily available hours: ${params.dailyHours} hours (${params.dailyHours * 60} mins/day).
Preparation level: ${params.preparationLevel}.
Verified syllabus subjects & topics: ${JSON.stringify(params.subjects)}.
Return exactly 7 entries (Monday through Sunday) allocating minutes realistically.`;

  return safeJsonCall(
    prompt,
    'You are an expert Indian competitive exam mentor. Keep strategy concise (2-3 sentences) and strictly use the provided syllabus subjects/topics.',
    schema,
    fallback
  );
}

// 2. Daily Quiz Question Generation (Strictly JSON, clearly labeled AI-generated)
export async function generateDailyQuizQuestionsAI(params: {
  examName: string;
  subject: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  count: number;
  studyNotes?: string;
}) {
  const fallback = () => {
    const items = [];
    for (let i = 0; i < params.count; i++) {
      items.push({
        question: `[Practice ${i + 1}] Which key principle directly governs "${params.topic}" in ${params.subject} for ${params.examName}?`,
        options: [
          `Core constitutional/statutory framework of ${params.topic}`,
          'Unrelated discretionary executive practice',
          'Non-binding international advisory note',
          'Repealed pre-1947 provincial regulation',
        ],
        correctIndex: 0,
        explanation: `Under ${params.subject}, ${params.topic} is governed by its foundational constitutional or analytical framework covered in your daily study notes.`,
        subject: params.subject,
        topic: params.topic,
        difficulty: params.difficulty,
      });
    }
    return items;
  };

  const schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        options: { type: Type.ARRAY, items: { type: Type.STRING } },
        correctIndex: { type: Type.INTEGER },
        explanation: { type: Type.STRING },
        subject: { type: Type.STRING },
        topic: { type: Type.STRING },
        difficulty: { type: Type.STRING },
      },
      required: ['question', 'options', 'correctIndex', 'explanation', 'subject', 'topic', 'difficulty'],
    },
  };

  const prompt = `Generate ${params.count} accurate multiple-choice practice questions for an Indian student preparing for ${params.examName}.
Subject: ${params.subject}
Topic studied today: ${params.topic}
Difficulty: ${params.difficulty}
Reference Notes: ${params.studyNotes || 'Standard Indian competitive exam syllabus.'}
Rules:
- Each question must have exactly 4 distinct options.
- correctIndex must be 0, 1, 2, or 3.
- Provide a clear, factual explanation for the correct answer.
- Never claim these are official past-year questions.`;

  const res = await safeJsonCall<any[]>(
    prompt,
    'You are an Indian competitive exam question author. Output only factual, unambiguous MCQs with exactly 4 options and valid 0-3 correctIndex.',
    schema,
    fallback
  );

  // Validate Gemini response strictly before returning
  const validated = (Array.isArray(res.data) ? res.data : []).filter(
    (q) =>
      q &&
      typeof q.question === 'string' &&
      q.question.trim().length > 10 &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      typeof q.correctIndex === 'number' &&
      q.correctIndex >= 0 &&
      q.correctIndex <= 3 &&
      typeof q.explanation === 'string'
  );

  return {
    questions: validated.length > 0 ? validated : fallback(),
    aiPowered: res.aiPowered && validated.length > 0,
  };
}

// 3. Topic Explanation & 10. Study Material Summarization
export async function explainTopicOrSummarizeAI(params: {
  mode: 'explain' | 'summarize';
  subject: string;
  topic: string;
  content: string;
  language?: string;
}) {
  const fallback = () =>
    params.mode === 'summarize'
      ? `Summary of ${params.topic} (${params.subject}): Focus on core definitions, statutory/constitutional provisions, and high-frequency exam concepts highlighted in your notes.`
      : `${params.topic} in ${params.subject} connects foundational rules with practical exam applications. Review the key articles/formulas carefully and test recall immediately with the daily quiz.`;

  const prompt =
    params.mode === 'summarize'
      ? `Summarize this study material for "${params.topic}" (${params.subject}) in 4 crisp bullet points for quick exam revision (Language: ${params.language || 'English'}):\n\n${params.content}`
      : `Explain "${params.topic}" (${params.subject}) in simple, crystal-clear language with 1 concrete Indian exam example (Language: ${params.language || 'English'}):\n\n${params.content}`;

  return safeTextCall(
    prompt,
    'You are an encouraging Indian exam tutor. Be concise, factual, and easy to revise.',
    fallback
  );
}

// 4. Simple-Language Answer Explanation
export async function explainAnswerAI(params: {
  question: string;
  correctOption: string;
  officialExplanation: string;
}) {
  const fallback = () => params.officialExplanation;
  const prompt = `Explain why "${params.correctOption}" is the right answer to this question in simple terms:\nQuestion: ${params.question}\nReference: ${params.officialExplanation}`;
  return safeTextCall(
    prompt,
    'Explain exam answers clearly in 2-3 sentences for an Indian student.',
    fallback
  );
}

// 5 & 6 & 9. Weak-Topic, Personalized Learning & Revision Recommendations
export async function generateAdaptiveRecommendationsAI(params: {
  examName: string;
  weakTopics: { topic: string; subject: string; masteryPercent: number }[];
  strongTopics: { topic: string; subject: string; masteryPercent: number }[];
  averageScore: number;
}) {
  const fallback = () => {
    const weakList = params.weakTopics.map((w) => `${w.topic} (${w.masteryPercent}%)`).join(', ') || 'None identified yet';
    return {
      summary: `Your current average quiz score is ${params.averageScore}%. Focus tomorrow's first study block on revising weak areas: ${weakList}.`,
      actionItems: [
        params.weakTopics[0]
          ? `Revise ${params.weakTopics[0].topic} notes for 30 minutes and retake a 5-question topic quiz.`
          : 'Complete today’s scheduled topic and unlock your daily quiz.',
        'Attempt spaced revision tasks due today to lock in long-term retention.',
        'Practice 10 previous-year questions on your target exam syllabus.',
      ],
    };
  };

  const schema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING },
      actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ['summary', 'actionItems'],
  };

  const prompt = `Analyze this student's adaptive learning telemetry for ${params.examName}:
Average Quiz Score: ${params.averageScore}%
Weak Topics (<40% or needing practice): ${JSON.stringify(params.weakTopics)}
Strong Topics (>70%): ${JSON.stringify(params.strongTopics)}
Provide a brief summary and 3 concrete next-day study & revision action items.`;

  return safeJsonCall(
    prompt,
    'You are an adaptive learning coach for Indian competitive exams. Keep recommendations actionable and specific.',
    schema,
    fallback
  );
}

// 7 & 8. Deterministic Rule-Engine Explanation for Exams & Scholarships
export async function explainEligibilityResultAI(params: {
  opportunityType: 'exam' | 'scholarship';
  opportunityName: string;
  deterministicStatus: 'Eligible' | 'Needs Verification' | 'Not Eligible';
  checks: { criterion: string; result: string; detail: string }[];
  studentSummary: string;
}) {
  const fallback = () => {
    const failed = params.checks.filter((c) => c.result === 'failed').map((c) => c.detail);
    const warnings = params.checks.filter((c) => c.result === 'warning').map((c) => c.detail);
    if (params.deterministicStatus === 'Eligible') {
      return `Based on verified official rules, you meet all core criteria for ${params.opportunityName}. Keep your supporting documents ready before the application deadline.`;
    }
    if (params.deterministicStatus === 'Needs Verification') {
      return `You are provisionally aligned with ${params.opportunityName}, but verify the following condition(s): ${warnings.join('; ')}.`;
    }
    return `You currently do not meet the official eligibility criteria for ${params.opportunityName}: ${failed.join('; ')}.`;
  };

  const prompt = `Explain this verified deterministic eligibility assessment in simple, helpful language for an Indian student.
CRITICAL: Do NOT alter, override, or invent any rule. Only explain the exact rule-engine outcome below.
Opportunity (${params.opportunityType}): ${params.opportunityName}
Verified Final Status: ${params.deterministicStatus}
Rule Checks: ${JSON.stringify(params.checks)}
Student Context: ${params.studentSummary}`;

  return safeTextCall(
    prompt,
    'Explain verified official government exam/scholarship eligibility rules clearly in 2-3 sentences. Never invent rules or override the given Final Status.',
    fallback
  );
}
