import { LogOut } from 'lucide-react';
import type { SessionState } from '../types.ts';

interface TopNavProps {
  session: SessionState;
  onLogout: () => void;
}

export function TopNav({ session, onLogout }: TopNavProps) {
  const navItems =
    session.role === 'manager'
      ? [
          { label: 'Overview', href: '#overview' },
          { label: 'HR Assistant', href: '#hr-assistant' },
          { label: 'Team Reviews', href: '#team-reviews' },
        ]
      : [
          { label: 'My Scores', href: '#my-scores' },
          { label: 'Growth Summary', href: '#growth-summary' },
          { label: 'Monthly Timeline', href: '#monthly-timeline' },
        ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 rounded"
        >
          Crystal People
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 rounded"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-4 shrink-0">
          <span className="hidden sm:inline text-xs text-slate-500 truncate max-w-[200px]">
            {session.name} · {session.role === 'manager' ? 'Manager' : session.roleTitle}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Switch User</span>
          </button>
        </div>
      </div>
    </header>
  );
}
