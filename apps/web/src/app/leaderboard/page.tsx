'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Medal, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { clsx } from 'clsx';
import { Header } from '@/components/layout/header';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/loading';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/api';
import type { LeaderboardEntry } from '@arenagd/shared';

const PAGE_SIZE = 20;

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all_time'>(
    'all_time',
  );

  useEffect(() => {
    async function fetchLeaderboard() {
      setLoading(true);
      try {
        const data = await api.get<{ entries: LeaderboardEntry[]; hasMore: boolean }>(
          `/leaderboard?timeRange=${timeRange}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`,
        );
        setEntries(data.entries);
        setHasMore(data.hasMore);
      } catch {
        setEntries([]);
      } finally {
        setLoading(false);
      }
    }

    fetchLeaderboard();
  }, [page, timeRange]);

  const getRankDisplay = (rank: number) => {
    if (rank === 1)
      return (
        <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
          <Trophy className="h-4 w-4 text-amber-600" />
        </div>
      );
    if (rank === 2)
      return (
        <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center">
          <Medal className="h-4 w-4 text-slate-500" />
        </div>
      );
    if (rank === 3)
      return (
        <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center">
          <Medal className="h-4 w-4 text-orange-600" />
        </div>
      );
    return (
      <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center">
        <span className="text-sm font-medium text-slate-600">{rank}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Leaderboard
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                See how you rank against other discussion practitioners.
              </p>
            </div>
            <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-1">
              {(['week', 'month', 'all_time'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => {
                    setTimeRange(range);
                    setPage(0);
                  }}
                  className={clsx(
                    'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                    timeRange === range
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {range === 'week'
                    ? 'This Week'
                    : range === 'month'
                      ? 'This Month'
                      : 'All Time'}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <Card noPadding>
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Spinner />
            </div>
          ) : entries.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-6 py-3 w-16">
                        Rank
                      </th>
                      <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-6 py-3">
                        User
                      </th>
                      <th className="text-center text-xs font-medium text-slate-500 uppercase tracking-wider px-6 py-3">
                        Avg Score
                      </th>
                      <th className="text-center text-xs font-medium text-slate-500 uppercase tracking-wider px-6 py-3 hidden sm:table-cell">
                        Sessions
                      </th>
                      <th className="text-center text-xs font-medium text-slate-500 uppercase tracking-wider px-6 py-3 hidden sm:table-cell">
                        Streak
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {entries.map((entry, idx) => {
                      const isCurrentUser = entry.userId === user?.id;
                      return (
                        <motion.tr
                          key={entry.userId}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: idx * 0.03 }}
                          className={clsx(
                            'transition-colors',
                            isCurrentUser
                              ? 'bg-indigo-50/60'
                              : 'hover:bg-slate-50/50',
                          )}
                        >
                          <td className="px-6 py-4">
                            {getRankDisplay(entry.rank)}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={entry.avatarUrl}
                                name={entry.userName}
                                size="sm"
                              />
                              <div>
                                <p className="text-sm font-medium text-slate-900">
                                  {entry.userName}
                                  {isCurrentUser && (
                                    <Badge
                                      variant="primary"
                                      size="sm"
                                      className="ml-2"
                                    >
                                      You
                                    </Badge>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span
                              className={clsx(
                                'text-sm font-semibold',
                                entry.avgScore >= 8
                                  ? 'text-emerald-600'
                                  : entry.avgScore >= 6
                                    ? 'text-indigo-600'
                                    : 'text-slate-700',
                              )}
                            >
                              {entry.avgScore.toFixed(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center hidden sm:table-cell">
                            <span className="text-sm text-slate-600">
                              {entry.totalSessions}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center hidden sm:table-cell">
                            <div className="inline-flex items-center gap-1">
                              {entry.streak > 0 && (
                                <Flame className="h-3.5 w-3.5 text-orange-500" />
                              )}
                              <span className="text-sm text-slate-600">
                                {entry.streak}d
                              </span>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <span className="text-xs text-slate-500">
                  Page {page + 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasMore}
                  onClick={() => setPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-16">
              <Trophy className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-sm text-slate-500">
                No leaderboard data yet. Complete sessions to appear here!
              </p>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
