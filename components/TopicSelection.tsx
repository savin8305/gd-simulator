'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { TOPICS, DIFFICULTY_CONFIGS } from '../constants';
import { DifficultyLevel } from '../types';

interface TopicSelectionProps {
  onSelect: (topic: { title: string; context: string }) => void;
  onGenerateDynamic: (keywords: string) => void;
  isGenerating: boolean;
}

const TopicSelection: React.FC<TopicSelectionProps> = ({ onSelect, onGenerateDynamic, isGenerating }) => {
  const [keywords, setKeywords] = useState('');
  const [filter, setFilter] = useState('All');

  const categories = ['All', ...Array.from(new Set(TOPICS.map(t => t.category)))];
  const filtered = filter === 'All' ? TOPICS : TOPICS.filter(t => t.category === filter);

  const diffColors: Record<DifficultyLevel, string> = { EASY: 'text-green-600 bg-green-50', MEDIUM: 'text-blue-600 bg-blue-50', HARD: 'text-orange-600 bg-orange-50', EXTREME: 'text-red-600 bg-red-50' };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-sm font-medium text-blue-600 mb-1">Step 2 of 3</p>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Choose a topic</h1>
          <p className="text-sm text-gray-500">Select a discussion prompt or generate one with AI.</p>
        </div>

        <div className="w-full md:w-[340px] card p-4">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">AI Topic Generator</label>
          <div className="flex gap-2">
            <input type="text" value={keywords} onChange={e => setKeywords(e.target.value)}
              placeholder="Keywords (e.g. AI, India)" className="input-field text-sm flex-1" />
            <button onClick={() => onGenerateDynamic(keywords)} disabled={isGenerating || !keywords.trim()}
              className="btn-primary w-10 h-10 flex items-center justify-center shrink-0 disabled:opacity-30">
              {isGenerating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <i className="fa-solid fa-wand-magic-sparkles text-sm" />}
            </button>
          </div>
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {categories.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`chip whitespace-nowrap ${filter === c ? 'chip-filled' : ''}`}>
            {c}
          </button>
        ))}
      </div>

      {/* Topic grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((topic, i) => {
          const dc = diffColors[topic.difficulty];
          const label = DIFFICULTY_CONFIGS[topic.difficulty].label;
          return (
            <motion.button key={topic.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              onClick={() => onSelect(topic)}
              className="card p-5 text-left group hover:border-blue-200 hover:shadow-md transition-all">
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${dc}`}>{label}</span>
                <span className="text-xs text-gray-400">{topic.category}</span>
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{topic.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{topic.context}</p>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};

export default TopicSelection;
