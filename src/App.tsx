import { useCallback, useEffect, useState } from 'react';
import { EmployeeDashboard } from './components/EmployeeDashboard.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { ManagerDashboard } from './components/ManagerDashboard.tsx';
import { TopNav } from './components/TopNav.tsx';
import { fetchEmployees, fetchReviews } from './lib/api.ts';
import type { Employee, Review, SessionState } from './types.ts';

const SESSION_STORAGE_KEY = 'crystal_people_session_v1';

function loadStoredSession(): SessionState | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState;
    if (
      parsed &&
      (parsed.role === 'manager' ||
        (parsed.role === 'employee' && typeof parsed.employeeId === 'string'))
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState<SessionState | null>(() =>
    loadStoredSession(),
  );
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [currentMonth, setCurrentMonth] = useState<string>('2026-12');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, revRes] = await Promise.all([
        fetchEmployees(),
        fetchReviews(),
      ]);
      setEmployees(empRes.employees);
      setReviews(revRes.reviews);
      setCurrentMonth(empRes.currentMonth || revRes.currentMonth || '2026-12');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load Crystal People workspace data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleSelectSession = (next: SessionState) => {
    setSession(next);
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLogout = () => {
    setSession(null);
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleReviewSaved = (saved: Review) => {
    setReviews((prev) => {
      const idx = prev.findIndex((r) => r.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
  };

  if (!session) {
    return (
      <LoginScreen
        employees={employees}
        loading={loading}
        error={error}
        onRetry={() => void loadWorkspaceData()}
        onSelectSession={handleSelectSession}
      />
    );
  }

  const activeEmployee =
    session.role === 'employee'
      ? employees.find((e) => e.id === session.employeeId) ?? null
      : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopNav session={session} onLogout={handleLogout} />

      {error && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {session.role === 'manager' ? (
        <ManagerDashboard
          employees={employees}
          reviews={reviews}
          currentMonth={currentMonth}
          loading={loading}
          onReviewSaved={handleReviewSaved}
        />
      ) : activeEmployee ? (
        <EmployeeDashboard
          employee={activeEmployee}
          reviews={reviews.filter((r) => r.employee_id === activeEmployee.id)}
          loadingReviews={loading}
        />
      ) : (
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-3">
              <p className="text-sm font-medium text-slate-700">
                Selected employee profile could not be found.
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Return to User Selector
              </button>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
