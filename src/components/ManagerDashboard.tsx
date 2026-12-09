import {
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  askHrAssistantAi,
  computeReviewAverage,
  formatMonthLabel,
} from '../lib/api.ts';
import type {
  AiHrAssistantResult,
  Department,
  Employee,
  Review,
} from '../types.ts';
import { ReviewDrawer } from './ReviewDrawer.tsx';

interface ManagerDashboardProps {
  employees: Employee[];
  reviews: Review[];
  currentMonth: string;
  loading: boolean;
  onReviewSaved: (review: Review) => void;
}

const DEPARTMENTS: Array<'All' | Department> = [
  'All',
  'Engineering',
  'Design',
  'Product',
  'Operations',
];

const SAMPLE_QUESTIONS = [
  "Who hasn't been reviewed this month?",
  'Who has the lowest teamwork score?',
  'Summarize team performance this month.',
];

export function ManagerDashboard({
  employees,
  reviews,
  currentMonth,
  loading,
  onReviewSaved,
}: ManagerDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<'All' | Department>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'reviewed'>('all');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<AiHrAssistantResult | null>(null);

  const currentMonthReviewByEmp = useMemo(() => {
    const map = new Map<string, Review>();
    for (const rev of reviews) {
      if (rev.review_month === currentMonth) {
        map.set(rev.employee_id, rev);
      }
    }
    return map;
  }, [reviews, currentMonth]);

  const metrics = useMemo(() => {
    const total = employees.length;
    const completedList = Array.from(currentMonthReviewByEmp.values());
    const completed = completedList.length;
    const pending = Math.max(0, total - completed);
    const avg =
      completed > 0
        ? completedList.reduce((acc, r) => acc + computeReviewAverage(r), 0) /
          completed
        : null;
    return { total, completed, pending, avg };
  }, [employees.length, currentMonthReviewByEmp]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const hasCurrent = currentMonthReviewByEmp.has(emp.id);
      if (statusFilter === 'reviewed' && !hasCurrent) return false;
      if (statusFilter === 'pending' && hasCurrent) return false;
      if (departmentFilter !== 'All' && emp.department !== departmentFilter) {
        return false;
      }
      if (
        q &&
        !emp.name.toLowerCase().includes(q) &&
        !emp.role_title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    employees,
    currentMonthReviewByEmp,
    statusFilter,
    departmentFilter,
    searchQuery,
  ]);

  const runHrQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setAiError(null);
    setAiLoading(true);
    try {
      const result = await askHrAssistantAi(trimmed);
      setAiResponse(result);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to reach HR AI assistant right now.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runHrQuery(question);
  };

  const handleDrawerSaved = (review: Review) => {
    const empName =
      employees.find((e) => e.id === review.employee_id)?.name ?? 'Employee';
    onReviewSaved(review);
    setSelectedEmployee(null);
    setSavedBanner(`Saved ${formatMonthLabel(review.review_month)} review for ${empName}.`);
  };

  return (
    <main id="top" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Page Header */}
      <section id="overview" className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-indigo-600">
            Manager Workspace · {formatMonthLabel(currentMonth)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Team Performance Check-Ins
          </h1>
        </div>
        <p className="text-sm text-slate-500">
          Alex Rivera · Team Lead across 4 departments
        </p>
      </section>

      {savedBanner && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedBanner(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Column Overview Cards */}
      <section aria-label="Monthly overview metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Team</div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900 font-mono-tabular">
            {loading ? '—' : metrics.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Active employees across 4 teams
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Reviewed This Month
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 font-mono-tabular">
            {loading ? '—' : metrics.completed}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {formatMonthLabel(currentMonth)} completed
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Pending This Month
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-amber-700 font-mono-tabular">
            {loading ? '—' : metrics.pending}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Awaiting monthly check-in
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Team Average Score
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-indigo-700 font-mono-tabular">
              {loading || metrics.avg === null ? '—' : metrics.avg.toFixed(2)}
            </span>
            <span className="text-sm text-slate-400 font-mono-tabular">/ 5.0</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across Quality, Attendance &amp; Teamwork
          </div>
        </div>
      </section>

      {/* Ask HR AI Bar */}
      <section
        id="hr-assistant"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Ask HR AI Assistant
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Grounded in live {formatMonthLabel(currentMonth)} &amp; 3-month check-in records
          </span>
        </div>

        <form onSubmit={handleAskSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about team scores, pending reviews, or trends..."
            aria-label="Ask HR AI Assistant"
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{aiLoading ? 'Analyzing...' : 'Ask HR AI'}</span>
          </button>
        </form>

        {/* Quick Question Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Try asking:</span>
          {SAMPLE_QUESTIONS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void runHrQuery(sample)}
              disabled={aiLoading}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {aiError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {aiError}
          </div>
        )}

        {aiLoading && (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
          </div>
        )}

        {!aiLoading && aiResponse && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 space-y-3">
            <p className="text-sm leading-relaxed text-slate-800">
              {aiResponse.answer}
            </p>
            {aiResponse.highlights.length > 0 && (
              <ul className="space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-700">
                {aiResponse.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-tabular font-semibold text-indigo-600">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Employee Review Table */}
      <section
        id="team-reviews"
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="border-b border-slate-200 p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Employee Check-In Roster
              </h2>
              <p className="text-xs text-slate-500">
                {filteredEmployees.length} of {employees.length} team members ·{' '}
                {formatMonthLabel(currentMonth)}
              </p>
            </div>

            {/* Status Segmented Control */}
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
              role="tablist"
              aria-label="Filter by review status"
            >
              {(
                [
                  { id: 'all', label: `All (${employees.length})` },
                  { id: 'pending', label: `Pending (${metrics.pending})` },
                  { id: 'reviewed', label: `Reviewed (${metrics.completed})` },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by employee name or title..."
                aria-label="Filter employee roster"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
              role="tablist"
              aria-label="Filter by department"
            >
              {DEPARTMENTS.map((dept) => {
                const active = departmentFilter === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDepartmentFilter(dept)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-4">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">Output</th>
                <th className="px-4 py-3 text-right">Attendance</th>
                <th className="px-4 py-3 text-right">Teamwork</th>
                <th className="px-4 py-3 text-right">Avg</th>
                <th className="px-4 py-3">Status</th>
                <th className="py-3 pl-4 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={8} className="px-5 py-4">
                      <div className="h-5 w-full animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      No employees match your current filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDepartmentFilter('All');
                        setStatusFilter('all');
                      }}
                      className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const currentReview = currentMonthReviewByEmp.get(emp.id);
                  const avg = currentReview
                    ? computeReviewAverage(currentReview).toFixed(1)
                    : null;

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 shrink-0">
                            {emp.avatar_initials}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {emp.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {emp.role_title}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {emp.department}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                        {currentReview ? `${currentReview.output_quality}/5` : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                        {currentReview ? `${currentReview.attendance}/5` : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                        {currentReview ? `${currentReview.teamwork}/5` : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                        {avg ?? '—'}
                      </td>

                      <td className="px-4 py-3.5">
                        {currentReview ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reviewed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 pl-4 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEmployee(emp)}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            currentReview
                              ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          {currentReview ? 'View / Edit' : 'Review'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ReviewDrawer
        employee={selectedEmployee}
        currentMonth={currentMonth}
        existingReviews={
          selectedEmployee
            ? reviews.filter((r) => r.employee_id === selectedEmployee.id)
            : []
        }
        onClose={() => setSelectedEmployee(null)}
        onSaved={handleDrawerSaved}
      />
    </main>
  );
}
