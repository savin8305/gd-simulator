'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  GDStage, EvaluationReport, GDMessage, Participant, AITraits,
  SimulationContext, DifficultyLevel, GameMode, PlayerProfile, SessionRecord, EngineMode
} from '@/types';
import { AI_PARTICIPANTS, calculateXP, getLevelFromXP, getRankFromXP, DIFFICULTY_CONFIGS } from '@/constants';
import { loadModel } from '@/services/localLLM';
import { generateText, getBestProvider } from '@/services/aiService';
import { generateEvaluation as generateFastEvaluation } from '@/services/discussionEngine';
import { STAGE_ROUTES } from '@/lib/navigation';

const PROFILE_STORAGE_KEY = 'arena_gd_profile';
const SESSIONS_STORAGE_KEY = 'arena_gd_sessions';

function loadProfile(): PlayerProfile | null {
  if (typeof window === 'undefined') return null;
  try { const s = localStorage.getItem(PROFILE_STORAGE_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}
function saveProfile(p: PlayerProfile) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)); }
function loadSessions(): SessionRecord[] {
  if (typeof window === 'undefined') return [];
  try { const s = localStorage.getItem(SESSIONS_STORAGE_KEY); return s ? JSON.parse(s) : []; } catch { return []; }
}
function saveSessions(s: SessionRecord[]) { localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(s)); }

function checkNewAchievements(
  profile: PlayerProfile, report: EvaluationReport, difficulty: DifficultyLevel, sessions: SessionRecord[],
): string[] {
  const newIds: string[] = [];
  const scores = report.scores;
  const avgScore = (scores.contentLogic + scores.communicationSkills + scores.confidenceAssertiveness + scores.listeningResponse + scores.leadershipPotential) / 5;
  if (!profile.achievements.includes('first-blood') && sessions.length >= 1) newIds.push('first-blood');
  if (!profile.achievements.includes('warming-up') && sessions.length >= 5) newIds.push('warming-up');
  if (!profile.achievements.includes('sharp-tongue') && scores.communicationSkills >= 8) newIds.push('sharp-tongue');
  if (!profile.achievements.includes('iron-logic') && scores.contentLogic >= 8) newIds.push('iron-logic');
  if (!profile.achievements.includes('natural-leader') && scores.leadershipPotential >= 8) newIds.push('natural-leader');
  if (!profile.achievements.includes('unshakeable') && scores.confidenceAssertiveness >= 8) newIds.push('unshakeable');
  if (!profile.achievements.includes('perfect-score') && avgScore >= 9) newIds.push('perfect-score');
  if (!profile.achievements.includes('nightmare-survivor') && difficulty === 'EXTREME') newIds.push('nightmare-survivor');
  if (!profile.achievements.includes('all-rounder') && scores.contentLogic >= 7 && scores.communicationSkills >= 7 && scores.confidenceAssertiveness >= 7 && scores.listeningResponse >= 7 && scores.leadershipPotential >= 7) newIds.push('all-rounder');
  if (!profile.achievements.includes('streak-master') && profile.streak >= 5) newIds.push('streak-master');
  const rankInfo = getRankFromXP(profile.xp);
  if (!profile.achievements.includes('legend') && rankInfo.label === 'Legend') newIds.push('legend');
  const hardWins = sessions.filter(s => (s.difficulty === 'HARD' || s.difficulty === 'EXTREME') && s.avgScore >= 7).length;
  if (!profile.achievements.includes('debate-king') && hardWins >= 10) newIds.push('debate-king');
  return newIds;
}

interface AppState {
  userProfile: { name: string; avatar: string } | null;
  setUserProfile: (p: { name: string; avatar: string } | null) => void;
  simulationContext: SimulationContext;
  setSimulationContext: (c: SimulationContext) => void;
  selectedTopic: { title: string; context: string } | null;
  setSelectedTopic: (t: { title: string; context: string } | null) => void;
  customAIParticipants: Participant[];
  setCustomAIParticipants: (p: Participant[]) => void;
  evaluation: EvaluationReport | null;
  setEvaluation: (e: EvaluationReport | null) => void;
  isEvaluating: boolean;
  retryStatus: { delay: number; attempt: number } | null;
  isGeneratingTopic: boolean;
  error: string | null;
  setError: (e: string | null) => void;
  difficulty: DifficultyLevel;
  setDifficulty: (d: DifficultyLevel) => void;
  gameMode: GameMode;
  setGameMode: (m: GameMode) => void;
  playerProfile: PlayerProfile | null;
  sessions: SessionRecord[];
  xpEarned: number;
  newAchievements: string[];
  engineMode: EngineMode;
  modelProgress: number;
  modelStatusText: string;
  modelLoaded: boolean;
  sessionStartTime: number;

  navigateTo: (stage: GDStage) => void;
  checkKeyOnStart: () => void;
  handleStartLobby: (name: string, aiStances: Record<string, string>, aiTraits: Record<string, AITraits>, context: SimulationContext, updatedAIs: Participant[], diff: DifficultyLevel, mode: GameMode) => void;
  handleSelectTopic: (topic: { title: string; context: string }) => void;
  handleGenerateDynamicTopic: (keywords: string) => void;
  generateFeedback: (history: GDMessage[], sessionMetrics: any) => void;
  handleRestart: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function useAppState(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [userProfile, setUserProfile] = useState<{ name: string; avatar: string } | null>(null);
  const [simulationContext, setSimulationContext] = useState<SimulationContext>('UG_PLACEMENT');
  const [selectedTopic, setSelectedTopic] = useState<{ title: string; context: string } | null>(null);
  const [customAIParticipants, setCustomAIParticipants] = useState<Participant[]>(AI_PARTICIPANTS);
  const [evaluation, setEvaluation] = useState<EvaluationReport | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [retryStatus, setRetryStatus] = useState<{ delay: number; attempt: number } | null>(null);
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [gameMode, setGameMode] = useState<GameMode>('GROUP_DISCUSSION');
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [xpEarned, setXpEarned] = useState(0);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState(0);
  const [engineMode, setEngineMode] = useState<EngineMode>('local');
  const [modelProgress, setModelProgress] = useState(0);
  const [modelStatusText, setModelStatusText] = useState('');
  const [modelLoaded, setModelLoaded] = useState(false);

  // Load persisted state on mount
  useEffect(() => {
    setPlayerProfile(loadProfile());
    setSessions(loadSessions());
  }, []);

  // Load local model in background
  useEffect(() => {
    const timer = setTimeout(() => {
      loadModel((progress, status) => {
        setModelProgress(progress);
        setModelStatusText(status);
        if (progress >= 100) setModelLoaded(true);
      }).catch((err) => {
        console.warn('Local model load failed (app still works):', err);
        setModelStatusText('Local AI unavailable — using cloud or fallback');
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const navigateTo = useCallback((stage: GDStage) => {
    router.push(STAGE_ROUTES[stage]);
  }, [router]);

  const checkKeyOnStart = useCallback(() => {
    try {
      const stored = localStorage.getItem('arena_user_keys');
      if (stored) {
        const keys = JSON.parse(stored);
        if (keys.length > 0 && !keys[0].provider) {
          const migrated = keys.map((k: any) => ({ ...k, provider: 'gemini' }));
          localStorage.setItem('arena_user_keys', JSON.stringify(migrated));
        }
      }
    } catch (_) {}
    const provider = getBestProvider();
    setEngineMode(provider ? 'cloud' : 'local');
    navigateTo(GDStage.LOBBY);
  }, [navigateTo]);

  const handleStartLobby = useCallback((
    name: string, aiStances: Record<string, string>, aiTraits: Record<string, AITraits>,
    context: SimulationContext, updatedAIs: Participant[], diff: DifficultyLevel, mode: GameMode,
  ) => {
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`;
    setUserProfile({ name, avatar });
    setSimulationContext(context);
    setDifficulty(diff);
    setGameMode(mode);

    const diffConfig = DIFFICULTY_CONFIGS[diff];
    setCustomAIParticipants(updatedAIs.map(p => ({
      ...p,
      stance: aiStances[p.id] || p.description,
      traits: {
        ...aiTraits[p.id],
        aggression: Math.min(100, Math.round((aiTraits[p.id]?.aggression || 50) * diffConfig.aiTraitMultipliers.aggression)),
        talkativeness: Math.min(100, Math.round((aiTraits[p.id]?.talkativeness || 60) * diffConfig.aiTraitMultipliers.talkativeness)),
        formality: Math.min(100, Math.round((aiTraits[p.id]?.formality || 70) * diffConfig.aiTraitMultipliers.formality)),
      }
    })));

    if (!playerProfile || playerProfile.name !== name) {
      const newProfile: PlayerProfile = {
        name, avatar, level: 1, xp: 0, xpToNextLevel: 200,
        totalSessions: 0, totalWins: 0, streak: 0, bestScore: 0,
        rank: 'ROOKIE', achievements: [],
      };
      setPlayerProfile(newProfile);
      saveProfile(newProfile);
    }

    navigateTo(GDStage.TOPIC_SELECTION);
  }, [playerProfile, navigateTo]);

  const handleSelectTopic = useCallback((topic: { title: string; context: string }) => {
    setSelectedTopic(topic);
    setSessionStartTime(Date.now());
    navigateTo(GDStage.DISCUSSION);
  }, [navigateTo]);

  const handleGenerateDynamicTopic = useCallback(async (keywords: string) => {
    setIsGeneratingTopic(true); setError(null);
    try {
      const prompt = `Generate a high-stakes GD topic for ${simulationContext} based on keywords: "${keywords}". Respond ONLY with valid JSON: { "title": "...", "context": "..." }`;
      const result = await generateText({ prompt, onRetry: (delay, attempt) => setRetryStatus({ delay, attempt }) });
      const generated = JSON.parse(result || '{}');
      setSelectedTopic(generated);
      setSessionStartTime(Date.now());
      navigateTo(GDStage.DISCUSSION);
    } catch (err: any) {
      if (err?.message?.includes("key") || err?.message?.includes("not found")) navigateTo(GDStage.API_KEY_SETUP);
      setError(`Failed to generate topic: ${err.message}`);
    } finally {
      setIsGeneratingTopic(false); setRetryStatus(null);
    }
  }, [simulationContext, navigateTo]);

  const generateFeedback = useCallback(async (history: GDMessage[], sessionMetrics: any) => {
    setIsEvaluating(true); setError(null); setRetryStatus(null);
    const userMessages = history.filter(m => m.isUser);
    const metrics = {
      userTotalWords: userMessages.reduce((acc, m) => acc + m.text.split(/\s+/).length, 0),
      userTurnCount: userMessages.length,
      interruptionCount: sessionMetrics?.interruptionCount || 0,
    };
    const duration = sessionMetrics?.duration || Math.floor((Date.now() - sessionStartTime) / 1000);

    try {
      const result = await generateFastEvaluation(
        userProfile?.name || 'User', selectedTopic?.title || '', simulationContext, difficulty,
        history.map(m => ({ sender: m.sender, text: m.text, isUser: m.isUser })),
        metrics.userTotalWords, metrics.userTurnCount, metrics.interruptionCount,
      );
      const report: EvaluationReport = JSON.parse(result || '{}');
      report.interruptionCount = metrics.interruptionCount;

      const avgScore = ((report.scores?.contentLogic || 0) + (report.scores?.communicationSkills || 0) +
        (report.scores?.confidenceAssertiveness || 0) + (report.scores?.listeningResponse || 0) +
        (report.scores?.leadershipPotential || 0)) / 5;
      const earnedXP = calculateXP(avgScore, difficulty);
      const isWin = avgScore >= 7;

      const sessionRecord: SessionRecord = {
        id: crypto.randomUUID(), date: Date.now(), topic: selectedTopic?.title || 'Unknown',
        context: simulationContext, difficulty, mode: gameMode,
        avgScore: Math.round(avgScore * 10) / 10, scores: report.scores,
        xpEarned: earnedXP, duration, messageCount: history.length,
        verdict: report.executiveVerdict || '',
      };

      const updatedSessions = [sessionRecord, ...sessions];
      setSessions(updatedSessions);
      saveSessions(updatedSessions);

      if (playerProfile) {
        const updatedProfile: PlayerProfile = {
          ...playerProfile,
          xp: playerProfile.xp + earnedXP,
          totalSessions: playerProfile.totalSessions + 1,
          totalWins: playerProfile.totalWins + (isWin ? 1 : 0),
          streak: isWin ? playerProfile.streak + 1 : 0,
          bestScore: Math.max(playerProfile.bestScore, avgScore),
          level: getLevelFromXP(playerProfile.xp + earnedXP).level,
          xpToNextLevel: getLevelFromXP(playerProfile.xp + earnedXP).xpToNext,
          rank: getRankFromXP(playerProfile.xp + earnedXP).rank as any,
        };
        const newAch = checkNewAchievements(updatedProfile, report, difficulty, updatedSessions);
        updatedProfile.achievements = [...updatedProfile.achievements, ...newAch];
        setPlayerProfile(updatedProfile);
        saveProfile(updatedProfile);
        setNewAchievements(newAch);
      }

      setXpEarned(earnedXP);
      setEvaluation(report);
      navigateTo(GDStage.FEEDBACK);
    } catch (err: any) {
      if (err?.message?.includes("key") || err?.message?.includes("not found")) navigateTo(GDStage.API_KEY_SETUP);
      setError(`Evaluation failed: ${err.message}`);
    } finally {
      setIsEvaluating(false); setRetryStatus(null);
    }
  }, [userProfile, selectedTopic, simulationContext, difficulty, gameMode, sessions, playerProfile, sessionStartTime, navigateTo]);

  const handleRestart = useCallback(() => {
    setEvaluation(null);
    setSelectedTopic(null);
    setError(null);
    setNewAchievements([]);
    setXpEarned(0);
    navigateTo(GDStage.LOBBY);
  }, [navigateTo]);

  return (
    <AppContext.Provider value={{
      userProfile, setUserProfile,
      simulationContext, setSimulationContext,
      selectedTopic, setSelectedTopic,
      customAIParticipants, setCustomAIParticipants,
      evaluation, setEvaluation,
      isEvaluating, retryStatus, isGeneratingTopic,
      error, setError,
      difficulty, setDifficulty,
      gameMode, setGameMode,
      playerProfile, sessions,
      xpEarned, newAchievements,
      engineMode, modelProgress, modelStatusText, modelLoaded,
      sessionStartTime,
      navigateTo, checkKeyOnStart, handleStartLobby,
      handleSelectTopic, handleGenerateDynamicTopic,
      generateFeedback, handleRestart,
    }}>
      {children}
    </AppContext.Provider>
  );
}
