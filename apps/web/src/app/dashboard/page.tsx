'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  TrendingUp,
  Zap,
  Flame,
  BarChart3,
  ArrowRight,
  Crown,
} from 'lucide-react';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SkeletonCard } from '@/components/ui/loading';
import { SessionCard } from '@/components/session/session-card';
import { useAuthStore } from '@/stores/auth.store';
import api from '@/lib/api';
import type { SessionSummary, UsageSummary } from '@arenagd/shared';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [recentSessions, setRecentSessions] = useState<SessionSummary[]>([]);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [stats, setStats] = useState({
    totalSessions: 0,
    avgScore: 0,
    streak: 0,
  });
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [sessionsRes, usageRes, analyticsRes] = await Promise.allSettled([
          api.get<{ sessions: SessionSummary[] }>('/sessions?limit=5'),
          api.get<UsageSummary>('/subscriptions/usage'),
          api.get<{ totalSessions: number; avgScore: number; streak: number }>(
            '/analytics/summary',
          ),
        ]);

        if (sessionsRes.status === 'fulfilled') {
          setRecentSessions(sessionsRes.value.sessions);
        }
        if (usageRes.status === 'fulfilled') {
          setUsage(usageRes.value);
        }
        if (analyticsRes.status === 'fulfilled') {
          setStats(analyticsRes.value);
        }
      } catch {
        // silently handle
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="rounded-2xl gradient-brand p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-white/5 rounded-full translate-y-1/3" />
          <div className="relative">
            <h1 className="text-2xl font-bold">
              Welcome back, {firstName}!
            </h1>
            <p className="mt-2 text-indigo-100 max-w-md">
              Ready to sharpen your discussion skills? Start a new session or
              review your recent performance.
            </p>
            <div className="mt-6">
              <Link href="/session/new">
                <Button
                  variant="secondary"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Start New Session
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Sessions',
            value: stats.totalSessions,
            icon: Zap,
            color: 'text-indigo-600 bg-indigo-50',
          },
          {
            label: 'Average Score',
            value: `${stats.avgScore.toFixed(1)}/10`,
            icon: TrendingUp,
            color: 'text-emerald-600 bg-emerald-50',
          },
          {
            label: 'Current Streak',
            value: `${stats.streak} days`,
            icon: Flame,
            color: 'text-amber-600 bg-amber-50',
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + i * 0.05 }}
          >
            <Card>
              <div className="flex items-center gap-4">
                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center ${stat.color}`}
                >
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            href: '/session/new',
            label: 'Start New Session',
            desc: 'Begin a new group discussion',
            icon: Plus,
            color: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
          },
          {
            href: '/session/new',
            label: 'Browse Sessions',
            desc: 'Join public discussions',
            icon: Search,
            color: 'bg-violet-50 text-violet-600 group-hover:bg-violet-100',
          },
          {
            href: '/analytics',
            label: 'View Progress',
            desc: 'Check your analytics',
            icon: BarChart3,
            color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100',
          },
        ].map((action, i) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 + i * 0.05 }}
          >
            <Link href={action.href}>
              <Card className="group cursor-pointer hover:shadow-md hover:border-slate-300/60 transition-all">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center transition-colors ${action.color}`}
                  >
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {action.label}
                    </p>
                    <p className="text-xs text-slate-500">{action.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Sessions */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Recent Sessions"
              action={
                <Link href="/session/new">
                  <Button variant="ghost" size="sm">
                    View all
                  </Button>
                </Link>
              }
            />
            <CardBody>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : recentSessions.length > 0 ? (
                <div className="space-y-3">
                  {recentSessions.map((session) => (
                    <SessionCard key={session.id} session={session} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-500 mb-4">
                    No sessions yet. Start your first discussion!
                  </p>
                  <Link href="/session/new">
                    <Button
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                    >
                      Create Session
                    </Button>
                  </Link>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Subscription Status */}
        <div>
          <Card>
            <CardHeader title="Subscription" />
            <CardBody className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Crown className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {usage?.plan || 'Free'} Plan
                  </p>
                  <Badge
                    variant={usage?.status === 'ACTIVE' ? 'success' : 'default'}
                    size="sm"
                    dot
                  >
                    {usage?.status || 'Active'}
                  </Badge>
                </div>
              </div>

              {usage && (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Sessions</span>
                      <span>
                        {usage.sessionsUsed} /{' '}
                        {usage.sessionsLimit === -1
                          ? 'Unlimited'
                          : usage.sessionsLimit}
                      </span>
                    </div>
                    {usage.sessionsLimit !== -1 && (
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all"
                          style={{
                            width: `${Math.min(
                              (usage.sessionsUsed / usage.sessionsLimit) * 100,
                              100,
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Days remaining</span>
                      <span>{usage.daysRemaining} days</span>
                    </div>
                  </div>
                </div>
              )}

              {usage?.plan === 'FREE' && (
                <Link href="/settings">
                  <Button variant="outline" size="sm" className="w-full mt-2">
                    Upgrade to Pro
                  </Button>
                </Link>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
