'use client';

import { clsx } from 'clsx';

interface ScoreCardProps {
  label: string;
  value: number;
  maxValue?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ScoreCard({
  label,
  value,
  maxValue = 10,
  size = 'md',
  className,
}: ScoreCardProps) {
  const percentage = Math.min((value / maxValue) * 100, 100);

  const sizeConfig = {
    sm: { ring: 64, stroke: 5, text: 'text-lg', label: 'text-[10px]' },
    md: { ring: 80, stroke: 6, text: 'text-2xl', label: 'text-xs' },
    lg: { ring: 100, stroke: 7, text: 'text-3xl', label: 'text-sm' },
  };

  const config = sizeConfig[size];
  const radius = (config.ring - config.stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const color =
    value >= 8
      ? 'text-emerald-500'
      : value >= 6
        ? 'text-indigo-500'
        : value >= 4
          ? 'text-amber-500'
          : 'text-red-500';

  const trackColor =
    value >= 8
      ? 'text-emerald-100'
      : value >= 6
        ? 'text-indigo-100'
        : value >= 4
          ? 'text-amber-100'
          : 'text-red-100';

  return (
    <div className={clsx('flex flex-col items-center gap-2', className)}>
      <div className="relative" style={{ width: config.ring, height: config.ring }}>
        <svg
          className="transform -rotate-90"
          width={config.ring}
          height={config.ring}
        >
          <circle
            cx={config.ring / 2}
            cy={config.ring / 2}
            r={radius}
            fill="none"
            strokeWidth={config.stroke}
            className={clsx('stroke-current', trackColor)}
          />
          <circle
            cx={config.ring / 2}
            cy={config.ring / 2}
            r={radius}
            fill="none"
            strokeWidth={config.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={clsx('stroke-current transition-all duration-700 ease-out', color)}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={clsx('font-bold text-slate-900', config.text)}>
            {value.toFixed(1)}
          </span>
        </div>
      </div>
      <span className={clsx('font-medium text-slate-600 text-center', config.label)}>
        {label}
      </span>
    </div>
  );
}
