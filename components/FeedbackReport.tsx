'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { EvaluationReport, DifficultyLevel, PlayerProfile } from '../types';
import { DIFFICULTY_CONFIGS, ACHIEVEMENTS, getRankFromXP, getLevelFromXP } from '../constants';
import RadarChart from './RadarChart';

interface FeedbackReportProps {
  report: EvaluationReport;
  difficulty: DifficultyLevel;
  profile: PlayerProfile | null;
  xpEarned: number;
  newAchievements: string[];
  onRestart: () => void;
}

const CountUp: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(ref.current, { innerText: 0 }, {
      innerText: value, duration: 1.2, ease: 'power2.out', snap: { innerText: 0.1 },
      onUpdate() { if (ref.current) ref.current.textContent = Math.round(parseFloat(ref.current.textContent || '0') * 10) / 10 + suffix; }
    });
  }, [value, suffix]);
  return <span ref={ref}>0{suffix}</span>;
};

type Tab = 'analytics' | 'sentiment' | 'strategy';

const FeedbackReport: React.FC<FeedbackReportProps> = ({ report, difficulty, profile, xpEarned, newAchievements, onRestart }) => {
  const [activeTab, setActiveTab] = useState<Tab>('analytics');
  const diffConfig = DIFFICULTY_CONFIGS[difficulty];
  const rank = profile ? getRankFromXP(profile.xp) : null;
  const levelInfo = profile ? getLevelFromXP(profile.xp) : null;
  const scores = report?.scores || { contentLogic: 0, communicationSkills: 0, confidenceAssertiveness: 0, listeningResponse: 0, leadershipPotential: 0 };
  const radarData = [
    { label: 'Logic', value: scores.contentLogic }, { label: 'Communication', value: scores.communicationSkills },
    { label: 'Confidence', value: scores.confidenceAssertiveness }, { label: 'Listening', value: scores.listeningResponse },
    { label: 'Leadership', value: scores.leadershipPotential },
  ];
  const avgScore = radarData.reduce((s, d) => s + d.value, 0) / radarData.length;
  const isWin = avgScore >= 7;

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'analytics', label: 'Analytics', icon: 'fa-chart-pie' },
    { id: 'sentiment', label: 'Sentiment', icon: 'fa-face-smile' },
    { id: 'strategy', label: 'Strategy', icon: 'fa-lightbulb' },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className={`text-sm font-semibold px-3 py-1 rounded-full ${isWin ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                  <i className={`fa-solid ${isWin ? 'fa-trophy' : 'fa-bullseye'} mr-1.5`} />
                  {isWin ? 'Great Performance' : 'Room to Improve'}
                </span>
                <span className="chip"><i className={`fa-solid ${diffConfig.icon} text-[9px] mr-1`} />{diffConfig.label}</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Performance Report</h1>
              <p className="text-sm text-gray-500 italic max-w-lg">"{report?.executiveVerdict || 'No summary available.'}"</p>
              {profile && rank && levelInfo && (
                <div className="flex items-center gap-4 mt-4">
                  <span className="chip chip-filled">+{xpEarned} XP</span>
                  <span className="text-xs text-gray-400">{rank.label} · Lv.{levelInfo.level}</span>
                  <div className="xp-bar w-24"><div className="xp-bar-fill" style={{ width: `${(levelInfo.currentXP / levelInfo.xpToNext) * 100}%` }} /></div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {tabs.map(t => (
                <button key={t.id} onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === t.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}>
                  <i className={`fa-solid ${t.icon} text-xs mr-1.5`} />{t.label}
                </button>
              ))}
              <button onClick={onRestart} className="btn-secondary px-4 py-2 text-sm">
                <i className="fa-solid fa-arrow-rotate-left text-xs mr-1.5" />New Session
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements */}
      {newAchievements.length > 0 && (
        <div className="bg-yellow-50 border-b border-yellow-100">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4 flex-wrap">
            <span className="text-xs font-semibold text-yellow-700"><i className="fa-solid fa-trophy mr-1" />Achievements Unlocked:</span>
            {newAchievements.map(id => {
              const a = ACHIEVEMENTS.find(x => x.id === id);
              return a ? <span key={id} className="chip text-[11px] bg-yellow-100 border-yellow-200 text-yellow-700"><i className={`fa-solid ${a.icon} text-[9px]`} />{a.name}</span> : null;
            })}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          {activeTab === 'analytics' && (
            <motion.div key="a" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 card p-8">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-6">Competency Radar</h3>
                <div className="max-w-[380px] mx-auto"><RadarChart data={radarData} size={380} color="#1a73e8" /></div>
                <div className="grid grid-cols-5 gap-3 mt-6 pt-6 border-t border-gray-100">
                  {radarData.map((d, i) => (
                    <div key={i} className="text-center">
                      <div className="text-lg font-bold text-gray-900"><CountUp value={d.value} /></div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{d.label}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5 space-y-5">
                <div className={`rounded-xl p-6 ${isWin ? 'bg-blue-600' : 'bg-gray-800'} text-white flex items-center justify-between`}>
                  <div><p className="text-xs text-white/60 mb-1">Overall Score</p><div className="text-4xl font-bold"><CountUp value={avgScore} /><span className="text-lg text-white/40">/10</span></div></div>
                  <div className="w-14 h-14 rounded-xl bg-white/10 flex items-center justify-center"><i className={`fa-solid ${isWin ? 'fa-trophy' : 'fa-bullseye'} text-xl text-white/80`} /></div>
                </div>
                <div className="card p-6"><h3 className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-4"><i className="fa-solid fa-check-circle text-[10px] mr-1" />Strengths</h3>
                  <ul className="space-y-2">{(report?.strengths || []).map((s, i) => (<li key={i} className="flex items-start gap-2 text-sm text-gray-700"><span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />{s}</li>))}</ul>
                </div>
                <div className="card p-6"><h3 className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-4"><i className="fa-solid fa-circle-xmark text-[10px] mr-1" />Improve</h3>
                  <ul className="space-y-2">{(report?.weaknesses || []).map((w, i) => (<li key={i} className="flex items-start gap-2 text-sm text-gray-700"><span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />{w}</li>))}</ul>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'sentiment' && (
            <motion.div key="s" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
              {report?.sentimentAnalysis && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="card p-6"><p className="text-xl font-bold text-blue-600 capitalize">{report.sentimentAnalysis.dominantSentiment}</p><p className="text-xs text-gray-400 mt-1">Dominant Sentiment</p></div>
                  <div className="card p-6"><p className="text-xl font-bold text-gray-900">{report.sentimentAnalysis.emotionalStability}<span className="text-sm text-gray-400">/10</span></p><p className="text-xs text-gray-400 mt-1">Emotional Stability</p></div>
                  <div className="card p-6"><p className="text-sm font-medium text-gray-700 italic">"{report.sentimentAnalysis.tone}"</p><p className="text-xs text-gray-400 mt-1">Overall Tone</p></div>
                </div>
              )}
              <div className="card p-6">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Turn-by-Turn</h3>
                <div className="flex flex-wrap gap-2">
                  {(report?.sentimentAnalysis?.sentimentOverTime || []).map((t, i) => (
                    <div key={i} className="chip"><span className="text-[10px] text-gray-400">T{t.turn || i + 1}</span> <span className="text-sm font-medium text-blue-600 capitalize">{t.sentiment}</span></div>
                  ))}
                  {!report?.sentimentAnalysis?.sentimentOverTime?.length && <p className="text-sm text-gray-400 italic">No turn data available.</p>}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'strategy' && (
            <motion.div key="st" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-6"><h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Analysis</h3><p className="text-sm text-gray-700 italic leading-relaxed">"{report?.overallSummary}"</p></div>
                <div className="card p-6"><h3 className="text-xs font-semibold text-yellow-600 uppercase tracking-wider mb-3">Missed Opportunities</h3>
                  <ul className="space-y-2">{(report?.missedOpportunities || []).map((m, i) => (<li key={i} className="flex items-start gap-2 text-sm text-gray-600"><span className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0" />{m}</li>))}</ul>
                </div>
              </div>
              {(report?.sampleResponses?.length || 0) > 0 && (
                <div className="card p-6"><h3 className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-4">Better Responses</h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {report.sampleResponses.map((s, i) => (<div key={i} className="p-4 bg-blue-50 rounded-lg"><p className="text-sm text-blue-900 italic">"{s}"</p></div>))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default FeedbackReport;
