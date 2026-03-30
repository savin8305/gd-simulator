import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/60 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-8">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-brand">
              <Zap className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-slate-900">
              ArenaGD
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <Link href="/" className="hover:text-slate-700 transition-colors">
              Home
            </Link>
            <Link
              href="/dashboard"
              className="hover:text-slate-700 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/leaderboard"
              className="hover:text-slate-700 transition-colors"
            >
              Leaderboard
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} ArenaGD. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
