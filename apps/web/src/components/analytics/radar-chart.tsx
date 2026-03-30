'use client';

import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { DetailedScores } from '@arenagd/shared';

interface RadarChartProps {
  scores: DetailedScores;
  className?: string;
}

const SKILL_LABELS: Record<keyof DetailedScores, string> = {
  contentLogic: 'Content & Logic',
  communication: 'Communication',
  confidence: 'Confidence',
  listening: 'Listening',
  leadership: 'Leadership',
};

export function SkillRadarChart({ scores, className }: RadarChartProps) {
  const data = (Object.keys(SKILL_LABELS) as Array<keyof DetailedScores>).map(
    (key) => ({
      skill: SKILL_LABELS[key],
      value: scores[key],
      fullMark: 10,
    }),
  );

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={300}>
        <RechartsRadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fontSize: 11, fill: '#64748b' }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 10]}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(val: number) => [val.toFixed(1), 'Score']}
          />
          <Radar
            name="Score"
            dataKey="value"
            stroke="#4f46e5"
            fill="#4f46e5"
            fillOpacity={0.2}
            strokeWidth={2}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
