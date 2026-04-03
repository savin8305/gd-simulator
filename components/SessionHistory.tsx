'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { SessionRecord, PlayerProfile } from '../types';
import { DIFFICULTY_CONFIGS, getRankFromXP, getLevelFromXP, ACHIEVEMENTS } from '../constants';

const SessionHistory: React.FC<{ sessions: SessionRecord[]; profile: PlayerProfile | null; onBack: () => void }> = ({ sessions, profile, onBack }) => {
  const rank = profile ? getRankFromXP(profile.xp) : null;
  const levelInfo = profile ? getLevelFromXP(profile.xp) : null;
  const wins = sessions.filter(s => s.avgScore >= 7).length;
  const winRate = sessions.length > 0 ? Math.round((wins / sessions.length) * 100) : 0;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto px-6 py-10 pb-24">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Session History</h1>
          <p className="text-sm text-gray-500">Track your progress over time.</p>
        </div>
        <button onClick={onBack} className="btn-secondary px-4 py-2 text-sm"><i className="fa-solid fa-arrow-left mr-1.5" />Back</button>
      </div>

      {profile && rank && levelInfo && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
          {[
            { label: 'Level', value: levelInfo.level, color: 'text-blue-600' },
            { label: 'Rank', value: rank.label, color: 'text-purple-600' },
            { label: 'Total XP', value: profile.xp, color: 'text-yellow-600' },
            { label: 'Win Rate', value: `${winRate}%`, color: 'text-green-600' },
            { label: 'Streak', value: profile.streak, color: 'text-orange-600' },
          ].map((s, i) => (
            <div key={i} className="card p-4 text-center">
              <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-gray-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {profile && profile.achievements.length > 0 && (
        <div className="card p-5 mb-8">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Achievements ({profile.achievements.length}/{ACHIEVEMENTS.length})</h3>
          <div className="flex flex-wrap gap-2">
            {ACHIEVEMENTS.map(a => (
              <span key={a.id} className={`chip text-[11px] ${profile.achievements.includes(a.id) ? 'chip-filled' : 'opacity-30'}`}>
                <i className={`fa-solid ${a.icon} text-[9px]`} />{a.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {sessions.length === 0 && <div className="card p-12 text-center text-gray-400"><i className="fa-regular fa-folder-open text-3xl mb-3 block" />No sessions yet.</div>}
        {sessions.map((s, i) => {
          const isWin = s.avgScore >= 7;
          const dc = DIFFICULTY_CONFIGS[s.difficulty];
          const d = new Date(s.date);
          return (
            <motion.div key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className="card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isWin ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                <i className={`fa-solid ${isWin ? 'fa-trophy' : 'fa-bullseye'} text-sm`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{s.topic}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-gray-400">{d.toLocaleDateString()}</span>
                  <span className={`text-[10px] font-medium ${isWin ? 'text-green-600' : 'text-orange-600'}`}>{dc.label}</span>
                  <span className="text-[10px] text-gray-400">{Math.floor(s.duration / 60)}m</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-lg font-bold ${isWin ? 'text-green-600' : 'text-orange-600'}`}>{s.avgScore.toFixed(1)}</div>
                <div className="text-[10px] text-blue-500 font-medium">+{s.xpEarned} XP</div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default SessionHistory;
