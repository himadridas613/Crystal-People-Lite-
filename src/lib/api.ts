import type {
  AiCheckResult,
  AiGrowthSummaryResult,
  AiHrAssistantResult,
  Employee,
  Review,
} from '../types.ts';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchEmployees(): Promise<{
  employees: Employee[];
  currentMonth: string;
}> {
  const res = await fetch('/api/employees');
  return parseJsonResponse(res);
}

export async function fetchReviews(employeeId?: string): Promise<{
  reviews: Review[];
  currentMonth: string;
}> {
  const url = employeeId
    ? `/api/reviews?employeeId=${encodeURIComponent(employeeId)}`
    : '/api/reviews';
  const res = await fetch(url);
  return parseJsonResponse(res);
}

export async function saveReview(payload: {
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  ai_flag: string | null;
}): Promise<{ review: Review }> {
  const res = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function checkReviewWithAi(payload: {
  employeeId: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}): Promise<AiCheckResult> {
  const res = await fetch('/api/ai/check-review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function askHrAssistantAi(
  question: string,
): Promise<AiHrAssistantResult> {
  const res = await fetch('/api/ai/hr-assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  return parseJsonResponse(res);
}

export async function fetchEmployeeGrowthSummary(
  employeeId: string,
): Promise<AiGrowthSummaryResult> {
  const res = await fetch('/api/ai/employee-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employeeId }),
  });
  return parseJsonResponse(res);
}

export function formatMonthLabel(ym: string): string {
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const date = new Date(Date.UTC(year, monthIdx, 1));
  if (Number.isNaN(date.getTime())) return ym;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function computeReviewAverage(review: Pick<Review, 'output_quality' | 'attendance' | 'teamwork'>): number {
  return (review.output_quality + review.attendance + review.teamwork) / 3;
}

export const SCORE_LABELS: Record<number, string> = {
  1: 'Needs Focus',
  2: 'Developing',
  3: 'Solid',
  4: 'Strong',
  5: 'Exceptional',
};
