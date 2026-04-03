'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import gsap from 'gsap';

interface RadarData { label: string; value: number; }

const RadarChart: React.FC<{ data: RadarData[]; size?: number; color?: string }> = ({ data, size = 380, color = '#1a73e8' }) => {
  const levels = 5;
  const padding = 60;
  const center = size / 2;
  const radius = (size / 2) - padding;
  const angleStep = (Math.PI * 2) / data.length;
  const polyRef = useRef<SVGPolygonElement>(null);
  const dotsRef = useRef<SVGGElement>(null);

  const points = useMemo(() => data.map((d, i) => ({
    x: center + (d.value / 10) * radius * Math.cos(angleStep * i - Math.PI / 2),
    y: center + (d.value / 10) * radius * Math.sin(angleStep * i - Math.PI / 2),
  })), [data, radius, center, angleStep]);

  const pointsStr = points.map(p => `${p.x},${p.y}`).join(' ');
  const zeroPoints = useMemo(() => data.map((_, i) => `${center},${center}`).join(' '), [data, center]);

  useEffect(() => {
    if (!polyRef.current) return;
    gsap.fromTo(polyRef.current, { attr: { points: zeroPoints } }, { attr: { points: pointsStr }, duration: 1, ease: 'power2.out', delay: 0.2 });
    if (dotsRef.current) gsap.from(dotsRef.current.children, { scale: 0, opacity: 0, duration: 0.4, stagger: 0.08, delay: 0.6, ease: 'back.out(2)', transformOrigin: 'center' });
  }, [pointsStr, zeroPoints]);

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="max-w-full h-auto">
      <defs>
        <linearGradient id="rf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0.03" />
        </linearGradient>
      </defs>
      {[...Array(levels)].map((_, l) => {
        const r = ((l + 1) / levels) * radius;
        const ring = data.map((_, i) => `${center + r * Math.cos(angleStep * i - Math.PI / 2)},${center + r * Math.sin(angleStep * i - Math.PI / 2)}`).join(' ');
        return <polygon key={l} points={ring} fill="none" stroke="#e8eaed" strokeWidth={l === levels - 1 ? 1 : 0.5} />;
      })}
      {data.map((d, i) => {
        const ex = center + radius * Math.cos(angleStep * i - Math.PI / 2);
        const ey = center + radius * Math.sin(angleStep * i - Math.PI / 2);
        const lx = center + (radius + 28) * Math.cos(angleStep * i - Math.PI / 2);
        const ly = center + (radius + 28) * Math.sin(angleStep * i - Math.PI / 2);
        return (<g key={i}><line x1={center} y1={center} x2={ex} y2={ey} stroke="#e8eaed" strokeWidth="0.5" />
          <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="text-[11px] font-medium" fill="#5f6368" style={{ fontFamily: 'Inter, sans-serif' }}>{d.label}</text></g>);
      })}
      <polygon ref={polyRef} points={zeroPoints} fill="url(#rf)" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <g ref={dotsRef}>{points.map((p, i) => (<circle key={i} cx={p.x} cy={p.y} r="4" fill="white" stroke={color} strokeWidth="2"><title>{data[i].label}: {data[i].value}/10</title></circle>))}</g>
    </svg>
  );
};

export default RadarChart;
