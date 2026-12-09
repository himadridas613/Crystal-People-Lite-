import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  checkReviewWithAi,
  computeReviewAverage,
  formatMonthLabel,
  saveReview,
  SCORE_LABELS,
} from '../lib/api.ts';
import type { AiCheckResult, Employee, Review } from '../types.ts';

interface ReviewDrawerProps {
  employee: Employee | null;
  currentMonth: string;
  existingReviews: Review[];
  onClose: () => void;
  onSaved: (review: Review) => void;
}

function ScoreSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-800">{label}</span>
        <span className="text-xs font-mono-tabular text-slate-500">
          {value}/5 · {SCORE_LABELS[value]}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          return (
            <button
              key={num}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(num)}
              className={`h-10 rounded-lg border text-sm font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ReviewDrawer({
  employee,
  currentMonth,
  existingReviews,
  onClose,
  onSaved,
}: ReviewDrawerProps) {
  const currentReview = existingReviews.find(
    (r) => r.review_month === currentMonth,
  );
  const pastReviews = existingReviews
    .filter((r) => r.review_month !== currentMonth)
    .sort((a, b) => b.review_month.localeCompare(a.review_month));

  const [outputQuality, setOutputQuality] = useState<number>(4);
  const [attendance, setAttendance] = useState<number>(4);
  const [teamwork, setTeamwork] = useState<number>(4);
  const [comment, setComment] = useState<string>('');
  const [aiFlag, setAiFlag] = useState<string | null>(null);

  const [aiChecking, setAiChecking] = useState(false);
  const [aiResult, setAiResult] = useState<AiCheckResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!employee) return;
    setOutputQuality(currentReview?.output_quality ?? 4);
    setAttendance(currentReview?.attendance ?? 4);
    setTeamwork(currentReview?.teamwork ?? 4);
    setComment(currentReview?.comment ?? '');
    setAiFlag(currentReview?.ai_flag ?? null);
    setAiResult(null);
    setAiError(null);
    setSaveError(null);
  }, [employee, currentReview]);

  useEffect(() => {
    if (!employee) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [employee, onClose]);

  if (!employee) return null;

  const handleAiCheck = async () => {
    setAiError(null);
    if (!comment.trim()) {
      setAiError('Enter a draft comment first so AI can evaluate consistency.');
      return;
    }

    setAiChecking(true);
    try {
      const result = await checkReviewWithAi({
        employeeId: employee.id,
        outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
      });
      setAiResult(result);
      setAiFlag(result.hasInconsistency ? result.flagMessage : null);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to run AI check right now.',
      );
    } finally {
      setAiChecking(false);
    }
  };

  const handleApplySuggestion = () => {
    if (!aiResult) return;
    setComment(aiResult.suggestedComment);
    setAiFlag(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (comment.trim().length < 3) {
      setSaveError('Please write a brief feedback comment before saving.');
      return;
    }

    setSaving(true);
    try {
      const { review } = await saveReview({
        employee_id: employee.id,
        review_month: currentMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
        ai_flag: aiFlag,
      });
      onSaved(review);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save review.',
      );
    } finally {
      setSaving(false);
    }
  };

  const draftAvg = ((outputQuality + attendance + teamwork) / 3).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white shrink-0">
              {employee.avatar_initials}
            </div>
            <div className="min-w-0">
              <h2
                id="drawer-title"
                className="truncate text-lg font-bold text-slate-900"
              >
                {employee.name}
              </h2>
              <p className="truncate text-xs text-slate-500">
                {employee.department} · {employee.role_title} ·{' '}
                {formatMonthLabel(currentMonth)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close review panel"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
          <form id="review-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {currentReview ? 'Update Monthly Check-In' : 'New Monthly Check-In'}
              </span>
              <span className="text-xs font-mono-tabular font-semibold text-slate-800">
                Draft Avg: {draftAvg} / 5.00
              </span>
            </div>

            <div className="space-y-5">
              <ScoreSelector
                label="Output Quality"
                value={outputQuality}
                onChange={setOutputQuality}
              />
              <ScoreSelector
                label="Attendance"
                value={attendance}
                onChange={setAttendance}
              />
              <ScoreSelector
                label="Teamwork"
                value={teamwork}
                onChange={setTeamwork}
              />
            </div>

            {/* Written Comment & AI Check */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="review-comment"
                  className="text-sm font-medium text-slate-800"
                >
                  Manager Feedback
                </label>
                <button
                  type="button"
                  onClick={handleAiCheck}
                  disabled={aiChecking}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {aiChecking ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{aiChecking ? 'Analyzing...' : 'AI Check & Polish'}</span>
                </button>
              </div>

              <textarea
                id="review-comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write specific, actionable feedback referencing deliverables, collaboration, and growth areas..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Stored in {formatMonthLabel(currentMonth)} record</span>
                <span className="font-mono-tabular">{comment.length} / 4000</span>
              </div>
            </div>

            {/* AI Error */}
            {aiError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                {aiError}
              </div>
            )}

            {/* AI Check Result */}
            {aiResult && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  aiResult.severity === 'mismatch'
                    ? 'border-amber-300 bg-amber-50/70'
                    : aiResult.severity === 'minor'
                      ? 'border-slate-300 bg-slate-50'
                      : 'border-emerald-200 bg-emerald-50/60'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {aiResult.hasInconsistency ? (
                    <AlertTriangle
                      className="h-4 w-4 text-amber-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-slate-900">
                      {aiResult.severity === 'mismatch'
                        ? 'Score–Comment Mismatch Detected'
                        : aiResult.severity === 'minor'
                          ? 'Feedback Could Be More Specific'
                          : 'Scores & Feedback Are Consistent'}
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      {aiResult.reasoning}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Suggested Actionable Comment
                  </div>
                  <p className="text-xs leading-relaxed text-slate-800">
                    {aiResult.suggestedComment}
                  </p>
                  <button
                    type="button"
                    onClick={handleApplySuggestion}
                    className="inline-flex items-center rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Use Suggested Comment
                  </button>
                </div>
              </div>
            )}

            {saveError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                {saveError}
              </div>
            )}
          </form>

          {/* Historical Context */}
          <div className="border-t border-slate-200 pt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Previous Check-Ins ({pastReviews.length})
            </h3>
            {pastReviews.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No prior monthly check-ins recorded for {employee.name}.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {pastReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {formatMonthLabel(rev.review_month)}
                      </span>
                      <span className="font-mono-tabular text-slate-600">
                        Out {rev.output_quality} · Att {rev.attendance} · Team{' '}
                        {rev.teamwork} · Avg {computeReviewAverage(rev).toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="review-form"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {saving
                ? 'Saving...'
                : currentReview
                  ? 'Update Review'
                  : 'Submit Review'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
