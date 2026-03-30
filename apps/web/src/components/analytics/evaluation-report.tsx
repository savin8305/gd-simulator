'use client';

import { motion } from 'framer-motion';
import {
  Award,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScoreCard } from './score-card';
import { SkillRadarChart } from './radar-chart';
import type { EvaluationReport as EvaluationReportType } from '@arenagd/shared';

interface EvaluationReportProps {
  report: EvaluationReportType;
}

export function EvaluationReport({ report }: EvaluationReportProps) {
  const overallOutOf10 = report.overallScore / 10;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Overall Score */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="text-center">
          <div className="flex flex-col items-center gap-4 py-4">
            <Award className="h-8 w-8 text-indigo-600" />
            <ScoreCard
              label="Overall Score"
              value={overallOutOf10}
              maxValue={10}
              size="lg"
            />
            <div className="space-y-1">
              <Badge
                variant={
                  overallOutOf10 >= 7
                    ? 'success'
                    : overallOutOf10 >= 5
                      ? 'warning'
                      : 'danger'
                }
                size="md"
              >
                {report.verdict}
              </Badge>
              <p className="text-sm text-slate-600 max-w-lg mx-auto mt-2">
                {report.summary}
              </p>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Radar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card>
          <CardHeader
            title="Skill Breakdown"
            description="Performance across five key dimensions."
          />
          <CardBody>
            <div className="flex flex-col lg:flex-row items-center gap-8">
              <SkillRadarChart
                scores={report.scores}
                className="flex-1 w-full"
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-4 shrink-0">
                <ScoreCard
                  label="Content & Logic"
                  value={report.scores.contentLogic}
                  size="sm"
                />
                <ScoreCard
                  label="Communication"
                  value={report.scores.communication}
                  size="sm"
                />
                <ScoreCard
                  label="Confidence"
                  value={report.scores.confidence}
                  size="sm"
                />
                <ScoreCard
                  label="Listening"
                  value={report.scores.listening}
                  size="sm"
                />
                <ScoreCard
                  label="Leadership"
                  value={report.scores.leadership}
                  size="sm"
                />
              </div>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className="h-full">
            <CardHeader title="Strengths" />
            <CardBody>
              <ul className="space-y-2.5">
                {report.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-700">{s}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card className="h-full">
            <CardHeader title="Areas for Improvement" />
            <CardBody>
              <ul className="space-y-2.5">
                {report.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <TrendingDown className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-700">{w}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </motion.div>
      </div>

      {/* Suggestions */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <Card>
          <CardHeader title="Suggestions for Next Time" />
          <CardBody>
            <ul className="space-y-2.5">
              {report.suggestions.map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{s}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </motion.div>

      {/* Missed Opportunities */}
      {report.missedOpportunities.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
        >
          <Card>
            <CardHeader title="Missed Opportunities" />
            <CardBody>
              <ul className="space-y-2.5">
                {report.missedOpportunities.map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-700">{m}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </motion.div>
      )}

      {/* Sentiment Analysis */}
      {report.sentimentAnalysis && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Card>
            <CardHeader title="Sentiment Analysis" />
            <CardBody>
              <div className="flex flex-wrap gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-indigo-500" />
                  <span className="text-sm text-slate-600">
                    Tone: <span className="font-medium text-slate-900">{report.sentimentAnalysis.tone}</span>
                  </span>
                </div>
                <div className="text-sm text-slate-600">
                  Dominant:{' '}
                  <span className="font-medium text-slate-900">
                    {report.sentimentAnalysis.dominantSentiment}
                  </span>
                </div>
                <div className="text-sm text-slate-600">
                  Emotional Stability:{' '}
                  <span className="font-medium text-slate-900">
                    {report.sentimentAnalysis.emotionalStability}/100
                  </span>
                </div>
              </div>

              {report.sentimentAnalysis.sentimentOverTime.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Sentiment Timeline
                  </h4>
                  <div className="flex items-end gap-1 h-16">
                    {report.sentimentAnalysis.sentimentOverTime.map(
                      (point, i) => {
                        const height = Math.max(
                          8,
                          ((point.score + 1) / 2) * 100,
                        );
                        return (
                          <div
                            key={i}
                            className="flex-1 bg-indigo-400 rounded-t transition-all hover:bg-indigo-600"
                            style={{ height: `${height}%` }}
                            title={`${point.label}: ${point.score.toFixed(2)}`}
                          />
                        );
                      },
                    )}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Start</span>
                    <span>End</span>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
