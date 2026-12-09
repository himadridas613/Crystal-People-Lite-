export type Department = 'Engineering' | 'Design' | 'Product' | 'Operations';

export interface Employee {
  id: string;
  name: string;
  role_title: string;
  department: Department;
  avatar_initials: string;
}

export interface Review {
  id: string;
  employee_id: string;
  review_month: string; // Format: YYYY-MM, e.g. "2026-12"
  output_quality: number; // 1-5
  attendance: number; // 1-5
  teamwork: number; // 1-5
  comment: string;
  ai_flag: string | null;
  created_at: string;
}

export type SessionRole = 'manager' | 'employee';

export interface SessionState {
  role: SessionRole;
  employeeId?: string;
  name: string;
  roleTitle: string;
}

export interface AiCheckResult {
  hasInconsistency: boolean;
  severity: 'consistent' | 'minor' | 'mismatch';
  flagMessage: string | null;
  reasoning: string;
  suggestedComment: string;
}

export interface AiHrAssistantResult {
  answer: string;
  highlights: string[];
}

export interface AiGrowthSummaryResult {
  trajectorySummary: string;
  trendDirection: 'improving' | 'steady' | 'needs_attention' | 'insufficient_data';
  tips: [string, string];
}
