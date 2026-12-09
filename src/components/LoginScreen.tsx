import { ArrowRight, Search, ShieldCheck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Department, Employee, SessionState } from '../types.ts';

interface LoginScreenProps {
  employees: Employee[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectSession: (session: SessionState) => void;
}

const DEPARTMENTS: Array<'All' | Department> = [
  'All',
  'Engineering',
  'Design',
  'Product',
  'Operations',
];

export function LoginScreen({
  employees,
  loading,
  error,
  onRetry,
  onSelectSession,
}: LoginScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<'All' | Department>('All');

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept =
        selectedDepartment === 'All' || emp.department === selectedDepartment;
      const matchesQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.role_title.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });
  }, [employees, searchQuery, selectedDepartment]);

  const handleManagerLogin = () => {
    onSelectSession({
      role: 'manager',
      name: 'Alex Rivera',
      roleTitle: 'Team Lead',
    });
  };

  const handleEmployeeLogin = (employee: Employee) => {
    onSelectSession({
      role: 'employee',
      employeeId: employee.id,
      name: employee.name,
      roleTitle: employee.role_title,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Clean Editorial Header */}
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-indigo-600">
            Crystal People (Lite) · December 2026 Cycle
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Monthly performance check-ins built for clarity and coaching
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Choose a role below to explore the workspace immediately. Sign in as
            the team lead to review all 20 employees, or step into any team
            member&apos;s personal growth timeline.
          </p>
        </div>

        {/* Two-column Access Layout */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Manager Access Panel */}
          <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shrink-0">
                AR
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Alex Rivera
                </h2>
                <p className="text-xs text-slate-500">
                  Team Lead · Manager View
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5 space-y-2.5 text-sm text-slate-600">
              <p>Access the full 20-person monthly review tracker.</p>
              <ul className="space-y-1.5 text-xs text-slate-500">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
                  <span>Score Output Quality, Attendance &amp; Teamwork</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
                  <span>Run AI Consistency Check &amp; Ask HR Assistant</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleManagerLogin}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <span>Sign in as Manager</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>

          {/* Employee Access Selector */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Sign in as an Employee</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select any of the 20 team members to inspect their scores,
                  timeline, and AI growth summary.
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                {filteredEmployees.length} of {employees.length} shown
              </span>
            </div>

            {/* Search & Department Segmented Filter */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or role..."
                  aria-label="Search employees"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
                role="tablist"
                aria-label="Filter by department"
              >
                {DEPARTMENTS.map((dept) => {
                  const active = selectedDepartment === dept;
                  return (
                    <button
                      key={dept}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedDepartment(dept)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

            {/* Employee Grid */}
            <div className="mt-5">
              {error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center justify-between gap-4">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    Retry
                  </button>
                </div>
              ) : loading ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-16 animate-pulse rounded-lg border border-slate-200 bg-slate-100"
                    />
                  ))}
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No matching employees found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedDepartment('All');
                    }}
                    className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    Clear search filters
                  </button>
                </div>
              ) : (
                <div className="grid max-h-[420px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredEmployees.map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => handleEmployeeLogin(emp)}
                      className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-left hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-700 shrink-0">
                          {emp.avatar_initials}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {emp.name}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            {emp.department} · {emp.role_title}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
