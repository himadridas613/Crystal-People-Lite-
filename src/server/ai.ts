import { GoogleGenAI, Type } from '@google/genai';
import type {
  AiCheckResult,
  AiGrowthSummaryResult,
  AiHrAssistantResult,
  Employee,
  Review,
} from '../types.ts';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

export class GeminiApiHttpError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function formatGeminiError(error: unknown): GeminiApiHttpError {
  if (error instanceof GeminiApiHttpError) {
    return error;
  }

  const raw = error instanceof Error ? error.message : String(error);
  let parsedMessage = raw;
  let statusCode = 500;

  try {
    const jsonStart = raw.indexOf('{');
    if (jsonStart >= 0) {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        parsedMessage = parsed.error.message;
      }
      if (typeof parsed?.error?.code === 'number') {
        statusCode = parsed.error.code;
      }
    }
  } catch {
    // Keep original message if not JSON
  }

  if (
    statusCode === 403 ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('free tier is not available')
  ) {
    return new GeminiApiHttpError(
      'The Gemini API free tier is not available for the current project. Please set GROQ_API_KEY or a billing-enabled GEMINI_API_KEY in Settings > Secrets.',
      403,
    );
  }

  if (statusCode === 401) {
    return new GeminiApiHttpError(
      'Your AI API key was rejected (401 Unauthorized). Please verify GROQ_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
      401,
    );
  }

  if (statusCode === 400 || raw.includes('API_KEY_INVALID')) {
    return new GeminiApiHttpError(
      'Your AI API key appears invalid. Please verify GROQ_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
      400,
    );
  }

  if (statusCode === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return new GeminiApiHttpError(
      'AI API rate limit reached. Wait a moment and retry, or check your quota in Settings > Secrets.',
      429,
    );
  }

  return new GeminiApiHttpError(parsedMessage, statusCode);
}

function getGroqApiKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === 'MY_GROQ_API_KEY') {
    return null;
  }
  return key;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiApiHttpError(
      'No AI API key configured. Please set GROQ_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
      400,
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

function parseJsonObject<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

async function callGroqJson<T>(
  groqKey: string,
  systemInstruction: string,
  userPrompt: string,
): Promise<T> {
  const res = await fetch(GROQ_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: 'system',
          content: `${systemInstruction} Always respond with a single valid JSON object and no markdown wrapper.`,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new GeminiApiHttpError(
      payload?.error?.message || `Groq API request failed with status ${res.status}`,
      res.status,
    );
  }

  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new GeminiApiHttpError('Groq API returned an empty response.', 502);
  }

  return parseJsonObject<T>(content);
}

export interface CheckReviewInput {
  employeeName: string;
  roleTitle: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

export async function checkReviewConsistency(
  input: CheckReviewInput,
): Promise<AiCheckResult> {
  const avg = (
    (input.outputQuality + input.attendance + input.teamwork) /
    3
  ).toFixed(2);

  const systemInstruction =
    'You are a thoughtful HR performance coach helping engineering and product managers write fair, consistent, actionable monthly check-in feedback.';

  const prompt = `Analyze this monthly performance review draft for consistency and actionability:
Employee: ${input.employeeName} (${input.roleTitle})
Scores (1=Needs Focus, 2=Developing, 3=Solid, 4=Strong, 5=Exceptional):
- Output Quality: ${input.outputQuality}/5
- Attendance: ${input.attendance}/5
- Teamwork: ${input.teamwork}/5
- Average: ${avg}/5

Manager Draft Comment:
"""
${input.comment}
"""

Tasks:
1. Check if the written comment matches the 1-5 scores. Flag if:
   - Any score is low (1 or 2) while the comment is purely positive, vague, or omits that low-scoring dimension.
   - All scores are high (4 or 5) while the comment sounds critical, dissatisfied, or highlights severe issues.
   - The comment is overly brief/vague (< 12 words) and lacks specific examples or next steps.
2. Set severity to "mismatch" if there is a clear score-sentiment contradiction or an unaddressed 1-2 score, "minor" if it is simply too vague/short, or "consistent" if scores and feedback align well.
3. Provide a concise flagMessage (1 sentence, or null if consistent) suitable to store in the database ai_flag field.
4. Provide a brief reasoning (1-2 sentences) explaining your finding to the manager.
5. Write suggestedComment: a polished, constructive, specific, actionable 2-3 sentence manager review comment that accurately reflects all three scores and gives clear guidance.

Return JSON matching:
{
  "hasInconsistency": boolean,
  "severity": "consistent" | "minor" | "mismatch",
  "flagMessage": string | null,
  "reasoning": string,
  "suggestedComment": string
}`;

  const groqKey = getGroqApiKey();
  let parsed: Partial<AiCheckResult>;

  if (groqKey) {
    parsed = await callGroqJson<Partial<AiCheckResult>>(
      groqKey,
      systemInstruction,
      prompt,
    );
  } else {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hasInconsistency: { type: Type.BOOLEAN },
            severity: {
              type: Type.STRING,
              enum: ['consistent', 'minor', 'mismatch'],
            },
            flagMessage: { type: Type.STRING, nullable: true },
            reasoning: { type: Type.STRING },
            suggestedComment: { type: Type.STRING },
          },
          required: [
            'hasInconsistency',
            'severity',
            'reasoning',
            'suggestedComment',
          ],
        },
      },
    });
    parsed = parseJsonObject<Partial<AiCheckResult>>(response.text ?? '{}');
  }

  return {
    hasInconsistency: Boolean(parsed.hasInconsistency),
    severity:
      parsed.severity === 'mismatch' ||
      parsed.severity === 'minor' ||
      parsed.severity === 'consistent'
        ? parsed.severity
        : 'consistent',
    flagMessage: parsed.flagMessage ?? null,
    reasoning:
      parsed.reasoning ||
      'Review feedback was evaluated against the selected ratings.',
    suggestedComment: parsed.suggestedComment || input.comment,
  };
}

export async function askHrAssistant(params: {
  question: string;
  currentMonth: string;
  employees: Employee[];
  reviews: Review[];
}): Promise<AiHrAssistantResult> {
  const currentMonthReviews = params.reviews.filter(
    (r) => r.review_month === params.currentMonth,
  );
  const reviewedIds = new Set(currentMonthReviews.map((r) => r.employee_id));

  const pendingEmployees = params.employees
    .filter((e) => !reviewedIds.has(e.id))
    .map((e) => `${e.name} (${e.role_title}, ${e.department})`);

  const employeeSummaries = params.employees.map((emp) => {
    const empReviews = params.reviews
      .filter((r) => r.employee_id === emp.id)
      .sort((a, b) => b.review_month.localeCompare(a.review_month));
    const current = empReviews.find(
      (r) => r.review_month === params.currentMonth,
    );
    return {
      name: emp.name,
      role: emp.role_title,
      department: emp.department,
      status_this_month: current ? 'Reviewed' : 'Pending',
      current_month_scores: current
        ? {
            output_quality: current.output_quality,
            attendance: current.attendance,
            teamwork: current.teamwork,
            avg: Number(
              (
                (current.output_quality +
                  current.attendance +
                  current.teamwork) /
                3
              ).toFixed(2),
            ),
            comment: current.comment,
            ai_flag: current.ai_flag,
          }
        : null,
      historical_reviews: empReviews.map((r) => ({
        month: r.review_month,
        output_quality: r.output_quality,
        attendance: r.attendance,
        teamwork: r.teamwork,
        comment: r.comment,
      })),
    };
  });

  const systemInstruction =
    'You are a precise HR operations analyst. Never fabricate scores, employees, or reviews not present in the dataset.';

  const prompt = `You are the HR Analytics Assistant for Crystal People (Lite).
Current Review Month: ${params.currentMonth}
Total Employees: ${params.employees.length}
Reviewed in ${params.currentMonth}: ${currentMonthReviews.length}
Pending in ${params.currentMonth} (${pendingEmployees.length}): ${pendingEmployees.join('; ') || 'None'}

Full Team Dataset (JSON):
${JSON.stringify(employeeSummaries)}

Manager's Question:
"${params.question}"

Instructions:
- Answer directly, accurately, and concisely using ONLY the provided dataset.
- Cite exact employee names, departments, and numeric scores where relevant.
- Provide 2-4 crisp bullet highlights summarizing key findings or names.

Return JSON matching:
{
  "answer": string,
  "highlights": string[]
}`;

  const groqKey = getGroqApiKey();
  let parsed: Partial<AiHrAssistantResult>;

  if (groqKey) {
    parsed = await callGroqJson<Partial<AiHrAssistantResult>>(
      groqKey,
      systemInstruction,
      prompt,
    );
  } else {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            highlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['answer', 'highlights'],
        },
      },
    });
    parsed = parseJsonObject<Partial<AiHrAssistantResult>>(
      response.text ?? '{}',
    );
  }

  return {
    answer: parsed.answer || 'No summary could be generated.',
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
  };
}

export async function summarizeEmployeeGrowth(params: {
  employee: Employee;
  reviews: Review[];
}): Promise<AiGrowthSummaryResult> {
  const ordered = [...params.reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month),
  );

  if (ordered.length === 0) {
    return {
      trajectorySummary: `No monthly check-ins have been recorded for ${params.employee.name} yet. Once your manager submits your first monthly check-in, your 3-month trajectory and tailored coaching tips will appear here.`,
      trendDirection: 'insufficient_data',
      tips: [
        'Keep concise weekly notes of shipped work and cross-team wins to bring into your next check-in.',
        'Ask your team lead for one focus area across Output Quality, Attendance, or Teamwork this month.',
      ],
    };
  }

  const systemInstruction =
    'You are a supportive career growth coach writing directly to the employee ("you/your"). Be concrete, encouraging, and strictly grounded in the review records.';

  const prompt = `Summarize the performance trajectory for this employee based on their monthly check-ins and provide exactly 2 concrete, actionable improvement tips grounded in their manager feedback.

Employee: ${params.employee.name} (${params.employee.role_title}, ${params.employee.department})
Chronological Reviews:
${JSON.stringify(
  ordered.map((r) => ({
    month: r.review_month,
    output_quality: r.output_quality,
    attendance: r.attendance,
    teamwork: r.teamwork,
    comment: r.comment,
  })),
  null,
  2,
)}

Instructions:
- trajectorySummary: 2-3 clear sentences describing score movement across Output Quality, Attendance, and Teamwork and highlighting strengths or shifts over the available months.
- trendDirection: one of "improving", "steady", or "needs_attention".
- tips: array of exactly 2 specific, practical improvement tips directly referencing patterns or suggestions from the review comments.

Return JSON matching:
{
  "trajectorySummary": string,
  "trendDirection": "improving" | "steady" | "needs_attention",
  "tips": [string, string]
}`;

  const groqKey = getGroqApiKey();
  let parsed: Partial<AiGrowthSummaryResult>;

  if (groqKey) {
    parsed = await callGroqJson<Partial<AiGrowthSummaryResult>>(
      groqKey,
      systemInstruction,
      prompt,
    );
  } else {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trajectorySummary: { type: Type.STRING },
            trendDirection: {
              type: Type.STRING,
              enum: ['improving', 'steady', 'needs_attention'],
            },
            tips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['trajectorySummary', 'trendDirection', 'tips'],
        },
      },
    });
    parsed = parseJsonObject<Partial<AiGrowthSummaryResult>>(
      response.text ?? '{}',
    );
  }

  const rawTips = Array.isArray(parsed.tips) ? parsed.tips : [];
  const tip1 =
    rawTips[0] ||
    'Continue sharing progress updates early during cross-team reviews.';
  const tip2 =
    rawTips[1] ||
    'Prioritize clear documentation and small incremental deliverables.';

  const dir =
    parsed.trendDirection === 'improving' ||
    parsed.trendDirection === 'steady' ||
    parsed.trendDirection === 'needs_attention'
      ? parsed.trendDirection
      : 'steady';

  return {
    trajectorySummary:
      parsed.trajectorySummary ||
      'Your recent reviews reflect consistent contributions across core dimensions.',
    trendDirection: dir,
    tips: [tip1, tip2],
  };
}
