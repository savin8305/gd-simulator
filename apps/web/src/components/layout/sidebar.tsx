'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  Trophy,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  Database,
} from 'lucide-react';
import { clsx } from 'clsx';

const sidebarItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/session/new', label: 'Sessions', icon: MessageSquare },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  sessionsUsed?: number;
  sessionsLimit?: number;
  tokensUsed?: number;
  tokensLimit?: number;
}

export function Sidebar({
  sessionsUsed = 0,
  sessionsLimit = 5,
  tokensUsed = 0,
  tokensLimit = 10000,
}: SidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setCollapsed] = useState(false);

  const sessionsPercent =
    sessionsLimit > 0 ? Math.min((sessionsUsed / sessionsLimit) * 100, 100) : 0;
  const tokensPercent =
    tokensLimit > 0 ? Math.min((tokensUsed / tokensLimit) * 100, 100) : 0;

  return (
    <aside
      className={clsx(
        'hidden lg:flex flex-col h-[calc(100vh-4rem)] bg-white border-r border-slate-200/60 transition-all duration-200',
        isCollapsed ? 'w-16' : 'w-64',
      )}
    >
      <nav className="flex-1 px-3 py-4 space-y-1">
        {sidebarItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                isCollapsed && 'justify-center',
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <AnimatePresence mode="wait">
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.15 }}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="px-4 py-4 border-t border-slate-100 space-y-3"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  <span>Sessions</span>
                </div>
                <span>
                  {sessionsUsed} / {sessionsLimit === -1 ? 'Unlimited' : sessionsLimit}
                </span>
              </div>
              {sessionsLimit !== -1 && (
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={clsx(
                      'h-full rounded-full transition-all',
                      sessionsPercent > 80
                        ? 'bg-red-500'
                        : sessionsPercent > 50
                          ? 'bg-amber-500'
                          : 'bg-indigo-500',
                    )}
                    style={{ width: `${sessionsPercent}%` }}
                  />
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <div className="flex items-center gap-1">
                  <Database className="h-3 w-3" />
                  <span>Tokens</span>
                </div>
                <span>
                  {(tokensUsed / 1000).toFixed(1)}k /{' '}
                  {tokensLimit === -1 ? 'Unlimited' : `${(tokensLimit / 1000).toFixed(0)}k`}
                </span>
              </div>
              {tokensLimit !== -1 && (
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={clsx(
                      'h-full rounded-full transition-all',
                      tokensPercent > 80
                        ? 'bg-red-500'
                        : tokensPercent > 50
                          ? 'bg-amber-500'
                          : 'bg-indigo-500',
                    )}
                    style={{ width: `${tokensPercent}%` }}
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-3 py-3 border-t border-slate-100">
        <button
          onClick={() => setCollapsed(!isCollapsed)}
          className="flex items-center justify-center w-full rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
