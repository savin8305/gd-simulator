'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { PlayerProfile } from '../types';
import { getRankFromXP, getLevelFromXP } from '../constants';

interface LandingPageProps {
  onStart: () => void;
  onHistory: () => void;
  profile: PlayerProfile | null;
}

const fade = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const LandingPage: React.FC<LandingPageProps> = ({ onStart, onHistory, profile }) => {
  const rank = profile ? getRankFromXP(profile.xp) : null;
  const levelInfo = profile ? getLevelFromXP(profile.xp) : null;

  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[88vh] flex items-center justify-center px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50/30" />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          {profile && rank && levelInfo && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-3 px-4 py-2 card-elevated rounded-full mb-8">
              <img src={profile.avatar} crossOrigin="anonymous" className="w-8 h-8 rounded-full" alt="" />
              <span className="text-sm font-semibold text-gray-900">{profile.name}</span>
              <span className="chip-filled text-xs">{rank.label} · Lv.{levelInfo.level}</span>
            </motion.div>
          )}

          {!profile && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full mb-8 border border-blue-100">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-sm font-medium text-blue-700">AI-Powered Practice Platform</span>
            </motion.div>
          )}

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6 text-gray-900">
            Practice makes{' '}
            <span className="text-gradient">perfect.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-gray-500 max-w-xl mx-auto mb-10 leading-relaxed">
            Sharpen your group discussion skills with AI opponents that listen, argue, and challenge you in real time.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={onStart} className="btn-primary px-8 py-3.5 text-sm">
              Start Practicing
              <i className="fa-solid fa-arrow-right ml-2 text-xs" />
            </button>
            {profile && (
              <button onClick={onHistory} className="btn-secondary px-8 py-3.5 text-sm">
                <i className="fa-solid fa-clock-rotate-left mr-2 text-xs" />
                Session History
              </button>
            )}
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="flex justify-center gap-12 mt-16">
            {[
              { n: '4', l: 'AI Personas' },
              { n: '5', l: 'Score Axes' },
              { n: '10+', l: 'Topics' },
              { n: '4', l: 'Difficulty Levels' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl font-bold text-gray-900">{s.n}</div>
                <div className="text-xs font-medium text-gray-400 mt-1">{s.l}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-white border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-blue-600 mb-2">Features</p>
            <h2 className="text-3xl font-bold text-gray-900">Everything you need to excel.</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: 'fa-microphone', title: 'Voice Discussions', desc: 'Real-time voice interaction with AI participants using speech recognition and synthesis.', color: 'text-blue-600 bg-blue-50' },
              { icon: 'fa-users', title: 'Smart AI Personas', desc: 'Four distinct AI personalities — analytical, aggressive, empathetic, and pragmatic.', color: 'text-purple-600 bg-purple-50' },
              { icon: 'fa-chart-pie', title: 'Detailed Analytics', desc: 'Five-axis scoring with sentiment analysis and actionable improvement suggestions.', color: 'text-green-600 bg-green-50' },
              { icon: 'fa-sliders', title: 'Adjustable Difficulty', desc: 'From gentle practice to intense debate — AI adapts to your chosen challenge level.', color: 'text-orange-600 bg-orange-50' },
              { icon: 'fa-ranking-star', title: 'Progress Tracking', desc: 'Earn XP, level up, unlock achievements, and track your improvement over time.', color: 'text-yellow-600 bg-yellow-50' },
              { icon: 'fa-brain', title: 'Local AI Engine', desc: 'Runs entirely in your browser — no API keys required. Works offline after first load.', color: 'text-red-600 bg-red-50' },
            ].map((f, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                className="card p-6 hover:shadow-md">
                <div className={`w-10 h-10 rounded-lg ${f.color} flex items-center justify-center mb-4`}>
                  <i className={`fa-solid ${f.icon} text-sm`} />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1.5">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-blue-600 mb-2">How it works</p>
            <h2 className="text-3xl font-bold text-gray-900">Three simple steps.</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Set Up', desc: 'Enter your name, choose difficulty, and customize AI opponent traits.', icon: 'fa-user-pen' },
              { step: '2', title: 'Discuss', desc: 'Pick a topic and start speaking. AI opponents will respond in real time.', icon: 'fa-comments' },
              { step: '3', title: 'Improve', desc: 'Get a detailed performance report with scores, feedback, and tips.', icon: 'fa-chart-line' },
            ].map((s, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="text-center">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-4 text-lg font-bold">
                  {s.step}
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-blue-600">
        <motion.div initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to start?</h2>
          <p className="text-blue-100 mb-8">No sign-up required. Jump straight into your first practice session.</p>
          <button onClick={onStart} className="px-8 py-3.5 bg-white text-blue-600 rounded-lg font-semibold text-sm hover:bg-blue-50 transition-colors shadow-sm">
            Get Started Free
            <i className="fa-solid fa-arrow-right ml-2 text-xs" />
          </button>
        </motion.div>
      </section>
    </div>
  );
};

export default LandingPage;
