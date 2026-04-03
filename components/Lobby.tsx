'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AI_PARTICIPANTS, DIFFICULTY_CONFIGS, CONTEXT_INFO } from '../constants';
import { AITraits, SimulationContext, Participant, VoiceName, DifficultyLevel, GameMode } from '../types';
import { getBestProvider, getKeysForProvider } from '../services/aiService';
import { isModelReady, getModelStatus, getModelProgress } from '../services/localLLM';

interface LobbyProps {
  onStart: (name: string, aiStances: Record<string, string>, aiTraits: Record<string, AITraits>, context: SimulationContext, updatedAIs: Participant[], difficulty: DifficultyLevel, mode: GameMode) => void;
  onMultiplayer?: () => void;
  modelLoaded: boolean;
}

const Lobby: React.FC<LobbyProps> = ({ onStart, onMultiplayer, modelLoaded }) => {
  const [name, setName] = useState('');
  const [context, setContext] = useState<SimulationContext>('UG_PLACEMENT');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [currentAIs, setCurrentAIs] = useState<Participant[]>(AI_PARTICIPANTS);
  const [expandedAI, setExpandedAI] = useState<string | null>(null);
  const [aiCoParticipant, setAiCoParticipant] = useState<'none' | 'claude' | 'local'>('none');

  const [stances, setStances] = useState<Record<string, string>>(Object.fromEntries(AI_PARTICIPANTS.map(p => [p.id, ''])));
  const [traits, setTraits] = useState<Record<string, AITraits>>(Object.fromEntries(AI_PARTICIPANTS.map(p => [p.id, {
    aggression: p.id === 'ai-2' ? 85 : p.id === 'ai-1' ? 30 : 50,
    talkativeness: 60,
    logicVsEmotion: p.id === 'ai-1' ? 10 : p.id === 'ai-3' ? 80 : 50,
    formality: 70
  }])));

  const voiceOptions: { name: VoiceName; label: string }[] = [
    { name: 'Puck', label: 'Puck' }, { name: 'Charon', label: 'Charon' },
    { name: 'Fenrir', label: 'Fenrir' }, { name: 'Kore', label: 'Kore' }, { name: 'Zephyr', label: 'Zephyr' },
  ];

  const contexts = Object.entries(CONTEXT_INFO).slice(0, 6).map(([id, info]) => ({ id: id as SimulationContext, ...info }));
  const difficulties = Object.entries(DIFFICULTY_CONFIGS) as [DifficultyLevel, typeof DIFFICULTY_CONFIGS[DifficultyLevel]][];

  const traitDefs: { key: keyof AITraits; label: string; low: string; high: string }[] = [
    { key: 'aggression', label: 'Aggression', low: 'Calm', high: 'Intense' },
    { key: 'talkativeness', label: 'Talkativeness', low: 'Quiet', high: 'Dominant' },
    { key: 'logicVsEmotion', label: 'Logic vs Emotion', low: 'Logic', high: 'Emotion' },
    { key: 'formality', label: 'Formality', low: 'Casual', high: 'Formal' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let finalAIs = [...currentAIs];

    // Add AI co-participant if selected
    if (aiCoParticipant === 'claude') {
      const claudeParticipant: Participant = {
        id: 'ai-claude',
        name: 'Claude (AI)',
        role: 'Intelligent Analyst',
        description: 'A highly capable AI that provides nuanced, well-reasoned perspectives. Balanced between logic and empathy.',
        isAI: true,
        gender: 'MALE',
        voiceName: 'Zephyr',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Claude&eyebrows=default&mouth=smile&eyes=default&skinColor=light',
        speaking: false,
        stance: 'Provide thoughtful, balanced analysis. Engage with other participants\' points directly.',
      };
      finalAIs.push(claudeParticipant);
      stances['ai-claude'] = claudeParticipant.stance || '';
      traits['ai-claude'] = { aggression: 25, talkativeness: 65, logicVsEmotion: 35, formality: 75 };
    } else if (aiCoParticipant === 'local') {
      const localParticipant: Participant = {
        id: 'ai-local',
        name: 'Nova (AI)',
        role: 'Local AI Thinker',
        description: 'A browser-based AI participant that provides quick, context-aware responses using local inference.',
        isAI: true,
        gender: 'FEMALE',
        voiceName: 'Kore',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nova&eyebrows=raisedExcited&mouth=default&eyes=happy',
        speaking: false,
        stance: 'Engage naturally in the discussion. Share perspectives and build on others\' points.',
      };
      finalAIs.push(localParticipant);
      stances['ai-local'] = localParticipant.stance || '';
      traits['ai-local'] = { aggression: 40, talkativeness: 55, logicVsEmotion: 50, formality: 60 };
    }

    onStart(name, stances, traits, context, finalAIs, difficulty, 'GROUP_DISCUSSION');
  };

  const cloudProvider = getBestProvider();
  const aiReady = !!cloudProvider || modelLoaded;
  const aiLabel = cloudProvider ? `${cloudProvider.toUpperCase()} API` : modelLoaded ? 'Local AI (Browser)' : 'Loading AI...';
  const modelProgress = getModelProgress();

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto px-6 py-10 pb-24">
      <div className="mb-8">
        <p className="text-sm font-medium text-blue-600 mb-1">Step 1 of 3</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Set up your session</h1>
        <p className="text-sm text-gray-500">Configure your profile, context, and difficulty level.</p>
      </div>

      {/* AI Engine Status Card */}
      <div className="card p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${aiReady ? 'bg-green-50' : 'bg-yellow-50'}`}>
            <i className={`fa-solid ${cloudProvider ? 'fa-cloud' : modelLoaded ? 'fa-microchip' : 'fa-spinner fa-spin'} text-sm ${aiReady ? 'text-green-600' : 'text-yellow-600'}`} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">AI Engine: {aiLabel}</p>
            <p className="text-xs text-gray-400">
              {cloudProvider ? 'Fast cloud responses (<1s). Free tier.' :
               modelLoaded ? 'Running in your browser. No API key needed.' :
               `Downloading local model... ${modelProgress}%`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!cloudProvider && !modelLoaded && (
            <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${modelProgress}%` }} />
            </div>
          )}
          {!cloudProvider && (
            <a href="#" onClick={e => { e.preventDefault(); /* navigate to API keys via parent */ }}
              className="text-xs text-blue-600 font-medium hover:underline whitespace-nowrap">
              Add Groq key (free, faster)
            </a>
          )}
        </div>
      </div>

      {/* AI Co-Participant — Claude or Local LLM joins the GD */}
      <div className="card p-4 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
            <i className="fa-solid fa-brain text-purple-600 text-sm" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">AI Co-Participant</p>
            <p className="text-xs text-gray-400">Add Claude or Local LLM as an active GD participant</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => setAiCoParticipant('none')}
            className={`px-3 py-2.5 rounded-lg text-sm font-medium border transition-all ${
              aiCoParticipant === 'none' ? 'bg-gray-100 border-gray-300 text-gray-800' : 'border-gray-100 text-gray-500 hover:bg-gray-50'
            }`}>
            <i className="fa-solid fa-xmark mr-1.5 text-xs" />None
          </button>
          <button type="button" onClick={() => setAiCoParticipant('claude')}
            disabled={!getKeysForProvider('claude').length}
            className={`px-3 py-2.5 rounded-lg text-sm font-medium border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
              aiCoParticipant === 'claude' ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-gray-100 text-gray-500 hover:bg-purple-50/50'
            }`}>
            <i className="fa-solid fa-brain mr-1.5 text-xs" />Claude
          </button>
          <button type="button" onClick={() => setAiCoParticipant('local')}
            disabled={!modelLoaded}
            className={`px-3 py-2.5 rounded-lg text-sm font-medium border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
              aiCoParticipant === 'local' ? 'bg-green-50 border-green-300 text-green-700' : 'border-gray-100 text-gray-500 hover:bg-green-50/50'
            }`}>
            <i className="fa-solid fa-microchip mr-1.5 text-xs" />Local LLM
          </button>
        </div>
        {aiCoParticipant !== 'none' && (
          <div className={`mt-2 px-3 py-2 rounded-lg text-xs ${
            aiCoParticipant === 'claude' ? 'bg-purple-50 text-purple-600' : 'bg-green-50 text-green-600'
          }`}>
            <i className="fa-solid fa-circle-info mr-1" />
            {aiCoParticipant === 'claude'
              ? 'Claude will join as "Claude (AI)" — an intelligent, balanced participant using Anthropic API.'
              : 'Local LLM will join as "Nova (AI)" — a browser-based AI participant. Responses may be slower.'}
          </div>
        )}
        {aiCoParticipant === 'claude' && !getKeysForProvider('claude').length && (
          <p className="mt-2 text-xs text-red-500">
            <i className="fa-solid fa-triangle-exclamation mr-1" />Add a Claude API key in API Keys to enable this.
          </p>
        )}
      </div>

      {/* Play Mode Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <div className="card p-4 border-blue-200 bg-blue-50/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <i className="fa-solid fa-user text-blue-600 text-sm" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">Solo Practice</p>
            <p className="text-xs text-gray-500">You + 4 AI opponents</p>
          </div>
          <span className="chip chip-filled text-[10px]">Active</span>
        </div>
        <button onClick={onMultiplayer} disabled={!name.trim()}
          className="card p-4 text-left flex items-center gap-3 hover:border-purple-200 hover:bg-purple-50/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
          <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
            <i className="fa-solid fa-users text-purple-600 text-sm" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">Team / Multiplayer</p>
            <p className="text-xs text-gray-500">Create or join a room with real players</p>
          </div>
          <i className="fa-solid fa-arrow-right text-xs text-gray-300" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Name */}
          <div className="card p-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Your Profile</h3>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Display Name</label>
            <input autoFocus type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="Enter your name" className="input-field" required />
            {name && (
              <div className="flex items-center gap-3 mt-4 p-3 bg-gray-50 rounded-lg">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`} crossOrigin="anonymous" className="w-10 h-10 rounded-full" alt="" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{name}</p>
                  <p className="text-xs text-gray-400">Candidate</p>
                </div>
              </div>
            )}
          </div>

          {/* Context */}
          <div className="card p-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Simulation Context</h3>
            <div className="grid grid-cols-2 gap-2">
              {contexts.map(ctx => (
                <button key={ctx.id} type="button" onClick={() => setContext(ctx.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left text-sm transition-all border ${
                    context === ctx.id ? 'bg-blue-50 border-blue-200 text-blue-700' : 'border-gray-100 text-gray-600 hover:bg-gray-50'
                  }`}>
                  <i className={`fa-solid ${ctx.icon} text-xs ${context === ctx.id ? 'text-blue-500' : 'text-gray-400'}`} />
                  <span className="font-medium truncate">{ctx.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div className="card p-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Difficulty</h3>
            <div className="space-y-2">
              {difficulties.map(([key, config]) => (
                <button key={key} type="button" onClick={() => setDifficulty(key)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all border ${
                    difficulty === key ? 'bg-blue-50 border-blue-200' : 'border-gray-100 hover:bg-gray-50'
                  }`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${difficulty === key ? 'bg-blue-100' : 'bg-gray-100'}`}>
                    <i className={`fa-solid ${config.icon} text-xs ${difficulty === key ? 'text-blue-600' : 'text-gray-400'}`} />
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${difficulty === key ? 'text-blue-700' : 'text-gray-700'}`}>{config.label}</p>
                    <p className="text-xs text-gray-400">{config.description}</p>
                  </div>
                  <span className="text-xs font-medium text-gray-400">{config.xpMultiplier}x XP</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" disabled={!name.trim()} className="w-full btn-primary py-3.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed">
            Continue to Topics <i className="fa-solid fa-arrow-right ml-2 text-xs" />
          </button>
        </div>

        {/* Right column — AI personas */}
        <div className="lg:col-span-7">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Participants</h3>
              <span className="text-xs text-gray-400">{currentAIs.length} active</span>
            </div>

            <div className="space-y-3">
              {currentAIs.map(p => {
                const isExpanded = expandedAI === p.id;
                return (
                  <div key={p.id} className="border border-gray-100 rounded-lg overflow-hidden hover:border-gray-200 transition-colors">
                    <button type="button" onClick={() => setExpandedAI(isExpanded ? null : p.id)}
                      className="w-full flex items-center gap-3 p-3.5 text-left">
                      <img src={p.avatar} crossOrigin="anonymous" className="w-10 h-10 rounded-lg bg-gray-100" alt="" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400 truncate">{p.role}</p>
                      </div>
                      <div className="flex gap-1">
                        {traitDefs.map(t => (
                          <div key={t.key} className="w-8 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div className="h-full bg-blue-400 rounded-full" style={{ width: `${traits[p.id][t.key]}%` }} />
                          </div>
                        ))}
                      </div>
                      <i className={`fa-solid fa-chevron-down text-xs text-gray-300 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                          <div className="px-4 pb-4 pt-1 space-y-4 border-t border-gray-50">
                            <p className="text-xs text-gray-500">{p.description}</p>
                            <div>
                              <label className="text-xs font-medium text-gray-500 mb-1 block">Voice</label>
                              <select value={p.voiceName} onChange={e => setCurrentAIs(prev => prev.map(x => x.id === p.id ? { ...x, voiceName: e.target.value as VoiceName } : x))}
                                className="input-field text-sm py-2">
                                {voiceOptions.map(v => <option key={v.name} value={v.name}>{v.label}</option>)}
                              </select>
                            </div>
                            {traitDefs.map(t => (
                              <div key={t.key}>
                                <div className="flex justify-between mb-1">
                                  <span className="text-xs text-gray-500">{t.label}</span>
                                  <span className="text-xs font-semibold text-blue-600">{traits[p.id][t.key]}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-gray-400 w-10">{t.low}</span>
                                  <input type="range" min="0" max="100" value={traits[p.id][t.key]}
                                    onChange={e => setTraits(prev => ({ ...prev, [p.id]: { ...prev[p.id], [t.key]: parseInt(e.target.value) } }))}
                                    className="flex-1" />
                                  <span className="text-[10px] text-gray-400 w-12 text-right">{t.high}</span>
                                </div>
                              </div>
                            ))}
                            <div>
                              <label className="text-xs font-medium text-gray-500 mb-1 block">Custom instructions</label>
                              <textarea placeholder="e.g. Always disagree with the candidate..."
                                className="input-field text-sm h-16 resize-none" value={stances[p.id]}
                                onChange={e => setStances(prev => ({ ...prev, [p.id]: e.target.value }))} />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </form>
    </motion.div>
  );
};

export default Lobby;
