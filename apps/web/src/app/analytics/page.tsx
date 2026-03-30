'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Calendar, Award } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner, SkeletonCard } from '@/components/ui/loading';
import { ScoreCard } from '@/components/analytics/score-card';
import { SkillRadarChart } from '@/components/analytics/radar-chart';
import { EvaluationReport } from '@/components/analytics/evaluation-report';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/api';
import type {
  UserAnalytics,
  EvaluationReport as EvaluationReportType,
  DetailedScores,
} from '@arenagd/shared';

export default function AnalyticsPage() {
  useAuth();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [evaluations, setEvaluations] = useState<EvaluationReportType[]>([]);
  const [selectedEval, setSelectedEval] = useState<EvaluationReportType | null>(
    null,
  );
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [analyticsRes, evalsRes] = await Promise.allSettled([
          api.get<UserAnalytics>('/analytics/me'),
          api.get<{ evaluations: EvaluationReportType[] }>(
            '/analytics/evaluations?limit=10',
          ),
        ]);

        if (analyticsRes.status === 'fulfilled') {
          setAnalytics(analyticsRes.value);
        }
        if (evalsRes.status === 'fulfilled') {
          setEvaluations(evalsRes.value.evaluations);
        }

        if (sessionId) {
          try {
            const report = await api.get<EvaluationReportType>(
              `/analytics/evaluations/${sessionId}`,
            );
            setSelectedEval(report);
          } catch {
            // session eval not found
          }
        }
      } catch {
        // silently handle
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [sessionId]);

  if (selectedEval) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
          <button
            onClick={() => setSelectedEval(null)}
            className="text-sm text-indigo-600 hover:text-indigo-700 mb-6 transition-colors"
          >
            &larr; Back to Analytics
          </button>
          <EvaluationReport report={selectedEval} />
        </main>
      </div>
    );
  }

  const defaultScores: DetailedScores = {
    contentLogic: 0,
    communication: 0,
    confidence: 0,
    listening: 0,
    leadership: 0,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Analytics</h1>
          <p className="text-sm text-slate-600 mb-8">
            Track your progress and review session evaluations.
          </p>
        </motion.div>

        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Sessions',
                  value: analytics?.totalSessions || 0,
                  icon: Calendar,
                  color: 'bg-indigo-50 text-indigo-600',
                },
                {
                  label: 'Avg Score',
                  value: `${(analytics?.averageOverallScore || 0).toFixed(1)}`,
                  icon: TrendingUp,
                  color: 'bg-emerald-50 text-emerald-600',
                },
                {
                  label: 'Best Score',
                  value: `${(analytics?.bestOverallScore || 0).toFixed(1)}`,
                  icon: Award,
                  color: 'bg-amber-50 text-amber-600',
                },
                {
                  label: 'Trend',
                  value: analytics?.recentTrend || 'N/A',
                  icon: BarChart3,
                  color: 'bg-violet-50 text-violet-600',
                },
              ].map((stat) => (
                <Card key={stat.label}>
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 rounded-lg flex items-center justify-center ${stat.color}`}
                    >
                      <stat.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{stat.label}</p>
                      <p className="text-lg font-bold text-slate-900 capitalize">
                        {stat.value}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Skill Breakdown */}
            <Card>
              <CardHeader
                title="Skill Breakdown"
                description="Your average scores across all sessions."
              />
              <CardBody>
                <div className="flex flex-col lg:flex-row items-center gap-8">
                  <SkillRadarChart
                    scores={analytics?.averageScores || defaultScores}
                    className="flex-1 w-full"
                  />
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                    {(
                      Object.entries(
                        analytics?.averageScores || defaultScores,
                      ) as [keyof DetailedScores, number][]
                    ).map(([key, value]) => (
                      <ScoreCard
                        key={key}
                        label={
                          key === 'contentLogic'
                            ? 'Content & Logic'
                            : key === 'communication'
                              ? 'Communication'
                              : key === 'confidence'
                                ? 'Confidence'
                                : key === 'listening'
                                  ? 'Listening'
                                  : 'Leadership'
                        }
                        value={value}
                        size="sm"
                      />
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Recent Evaluations */}
            <Card>
              <CardHeader title="Recent Evaluations" />
              <CardBody>
                {evaluations.length > 0 ? (
                  <div className="space-y-3">
                    {evaluations.map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => setSelectedEval(ev)}
                        className="w-full flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 hover:border-slate-300 transition-all text-left"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            Session: {ev.sessionId.slice(0, 8)}...
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {new Date(ev.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              ev.overallScore >= 70
                                ? 'success'
                                : ev.overallScore >= 50
                                  ? 'warning'
                                  : 'danger'
                            }
                            size="md"
                          >
                            {(ev.overallScore / 10).toFixed(1)}/10
                          </Badge>
                          <Badge variant="default" size="sm">
                            {ev.verdict}
                          </Badge>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-sm text-slate-500">
                      No evaluations yet. Complete a session to see your
                      results.
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
