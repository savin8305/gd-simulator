'use client';

import React from 'react';
import { motion } from 'framer-motion';

const InfoPages: React.FC<{ type: 'about' | 'services'; onAction: () => void }> = ({ type, onAction }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto px-6 py-16">
    <p className="text-sm font-medium text-blue-600 mb-2">{type === 'about' ? 'About' : 'Services'}</p>
    <h1 className="text-2xl font-bold text-gray-900 mb-4">{type === 'about' ? 'What is ArenaGD?' : 'What We Offer'}</h1>
    <p className="text-gray-600 leading-relaxed mb-8">
      {type === 'about'
        ? 'ArenaGD is an AI-powered group discussion platform. Practice with AI opponents that challenge your thinking, then get detailed performance analytics to track your improvement.'
        : 'Full-scale AI-powered group discussion practice, detailed performance reports, customizable AI personalities, and AI-generated discussion topics.'}
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      {[
        { t: 'Voice Discussions', d: 'Real-time speech with AI participants.', i: 'fa-microphone', c: 'text-blue-600 bg-blue-50' },
        { t: 'Smart AI', d: 'Four unique AI personalities.', i: 'fa-users', c: 'text-purple-600 bg-purple-50' },
        { t: '5-Axis Scoring', d: 'Logic, communication, confidence, listening, leadership.', i: 'fa-chart-pie', c: 'text-green-600 bg-green-50' },
        { t: 'Progress Tracking', d: 'XP, levels, achievements, session history.', i: 'fa-ranking-star', c: 'text-yellow-600 bg-yellow-50' },
      ].map((f, i) => (
        <div key={i} className="card p-5">
          <div className={`w-9 h-9 rounded-lg ${f.c} flex items-center justify-center mb-3`}><i className={`fa-solid ${f.i} text-sm`} /></div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">{f.t}</h3>
          <p className="text-sm text-gray-500">{f.d}</p>
        </div>
      ))}
    </div>
    <button onClick={onAction} className="btn-secondary px-5 py-2.5 text-sm"><i className="fa-solid fa-arrow-left mr-2 text-xs" />Back</button>
  </motion.div>
);

export default InfoPages;
