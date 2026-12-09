import {
  AlertCircle,
  Calendar,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  computeReviewAverage,
  fetchEmployeeGrowthSummary,
  formatMonthLabel,
  SCORE_LABELS,
} from '../lib/api.ts';
import type { AiGrowthSummaryResult, Employee, Review } from '../types.ts';

interface EmployeeDashboardProps {
  employee: Employee;
  reviews: Review[];
  loadingReviews: boolean;
}

function DimensionBar({ label, score }: { label: string; score: number }) {
  const widthPct = `${(score / 5) * 100}%`;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono-tabular font-semibold text-slate-900">
          {score}/5 · {SCORE_LABELS[score]}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: widthPct }}
        />
      </div>
    </div>
  );
}

export function EmployeeDashboard({
  employee,
  reviews,
  loadingReviews,
}: EmployeeDashboardProps) {
  const sortedReviews = useMemo(
    () =>
      [...reviews].sort((a, b) => b.review_month.localeCompare(a.review_month)),
    [reviews],
  );

  const averages = useMemo(() => {
    if (sortedReviews.length === 0) {
      return null;
    }
    const count = sortedReviews.length;
    const output =
      sortedReviews.reduce((sum, r) => sum + r.output_quality, 0) / count;
    const attendance =
      sortedReviews.reduce((sum, r) => sum + r.attendance, 0) / count;
    const teamwork =
      sortedReviews.reduce((sum, r) => sum + r.teamwork, 0) / count;
    const overall = (output + attendance + teamwork) / 3;
    return { output, attendance, teamwork, overall, count };
  }, [sortedReviews]);

  const [growthSummary, setGrowthSummary] =
    useState<AiGrowthSummaryResult | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await fetchEmployeeGrowthSummary(employee.id);
      setGrowthSummary(data);
    } catch (err) {
      setSummaryError(
        err instanceof Error
          ? err.message
          : 'Unable to load 3-month growth summary.',
      );
    } finally {
      setSummaryLoading(false);
    }
  }, [employee.id]);

  useEffect(() => {
    if (!loadingReviews) {
      void loadSummary();
    }
  }, [loadSummary, loadingReviews]);

  const trendLabel = (dir: AiGrowthSummaryResult['trendDirection']) => {
    if (dir === 'improving') return 'Positive Trajectory';
    if (dir === 'needs_attention') return 'Focus Opportunity';
    if (dir === 'insufficient_data') return 'Awaiting Check-Ins';
    return 'Steady Performance';
  };

  return (
    <main id="top" className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Personal Header */}
      <section
        id="my-scores"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-900 text-base font-bold text-white shrink-0">
              {employee.avatar_initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {employee.name}
              </h1>
              <p className="text-sm text-slate-500">
                {employee.department} · {employee.role_title}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs font-medium text-slate-500">
              Overall Average
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 sm:justify-end">
              <span className="text-3xl font-bold tracking-tight text-indigo-700 font-mono-tabular">
                {averages ? averages.overall.toFixed(2) : '—'}
              </span>
              <span className="text-sm text-slate-400 font-mono-tabular">
                / 5.0
              </span>
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular">
              Across {sortedReviews.length} monthly{' '}
              {sortedReviews.length === 1 ? 'review' : 'reviews'}
            </div>
          </div>
        </div>

        {/* 3 Dimension Averages */}
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">
              Output Quality Avg
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 font-mono-tabular">
              {averages ? averages.output.toFixed(2) : '—'}
              <span className="ml-1 text-xs font-normal text-slate-400">
                / 5
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">
              Attendance Avg
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 font-mono-tabular">
              {averages ? averages.attendance.toFixed(2) : '—'}
              <span className="ml-1 text-xs font-normal text-slate-400">
                / 5
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="text-xs font-medium text-slate-500">
              Teamwork Avg
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 font-mono-tabular">
              {averages ? averages.teamwork.toFixed(2) : '—'}
              <span className="ml-1 text-xs font-normal text-slate-400">
                / 5
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* AI 3-Month Growth Summary Card */}
      <section
        id="growth-summary"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                AI 3-Month Growth Summary
              </h2>
              <p className="text-xs text-slate-500">
                Personalized trajectory analysis and coaching focus areas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadSummary()}
            disabled={summaryLoading}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${summaryLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Summary</span>
          </button>
        </div>

        {summaryLoading ? (
          <div className="space-y-3 rounded-lg border border-slate-100 bg-slate-50 p-5">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          </div>
        ) : summaryError ? (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{summaryError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadSummary()}
              className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : growthSummary ? (
          <div className="space-y-5">
            <div className="rounded-lg bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{trendLabel(growthSummary.trendDirection)}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {growthSummary.trajectorySummary}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                2 Concrete Growth Tips
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {growthSummary.tips.map((tip, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-white p-4 space-y-1.5"
                  >
                    <div className="text-xs font-mono-tabular font-semibold text-indigo-600">
                      0{idx + 1}. Actionable Focus
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {tip}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Vertical Monthly Timeline */}
      <section id="monthly-timeline" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Check-In Timeline
            </h2>
            <p className="text-xs text-slate-500">
              Chronological record of scores and manager feedback
            </p>
          </div>
        </div>

        {loadingReviews ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : sortedReviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Calendar
              className="mx-auto h-8 w-8 text-slate-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No monthly reviews recorded yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Once Alex Rivera submits your monthly check-in, your scores and
              written feedback will appear here chronologically.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {sortedReviews.map((rev) => {
              const monthlyAvg = computeReviewAverage(rev).toFixed(2);
              return (
                <article
                  key={rev.id}
                  className="relative rounded-xl border border-slate-200 bg-white p-6 space-y-5"
                >
                  {/* Timeline Marker */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] sm:-left-[26px] top-7 h-3 w-3 rounded-full border-2 border-indigo-600 bg-white"
                  />

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {formatMonthLabel(rev.review_month)}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono-tabular">
                        Submitted {new Date(rev.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-xs text-slate-500">Monthly Avg </span>
                      <span className="text-lg font-bold text-slate-900 font-mono-tabular">
                        {monthlyAvg}
                      </span>
                      <span className="text-xs text-slate-400 font-mono-tabular">
                        /5.00
                      </span>
                    </div>
                  </div>

                  {/* 3 Dimension Bars */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <DimensionBar
                      label="Output Quality"
                      score={rev.output_quality}
                    />
                    <DimensionBar label="Attendance" score={rev.attendance} />
                    <DimensionBar label="Teamwork" score={rev.teamwork} />
                  </div>

                  {/* Written Feedback */}
                  <div className="rounded-lg bg-slate-50 p-4 space-y-1.5">
                    <div className="text-xs font-semibold text-slate-500">
                      Manager Feedback · Alex Rivera
                    </div>
                    <p className="text-sm leading-relaxed text-slate-800">
                      {rev.comment}
                    </p>
                  </div>

                  {rev.ai_flag && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                      <span className="font-semibold">Coaching Alignment Note: </span>
                      <span>{rev.ai_flag}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
