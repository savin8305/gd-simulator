import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  GDStage, EvaluationReport, GDMessage, Participant, AITraits,
  SimulationContext, DifficultyLevel, GameMode, PlayerProfile, SessionRecord, EngineMode
} from './types';
import { TOPICS, AI_PARTICIPANTS, calculateXP, getLevelFromXP, getRankFromXP, ACHIEVEMENTS, DIFFICULTY_CONFIGS } from './constants';
import LandingPage from './components/LandingPage';
import Lobby from './components/Lobby';
import TopicSelection from './components/TopicSelection';
import DiscussionView from './components/DiscussionView';
import FeedbackReport from './components/FeedbackReport';
import SessionHistory from './components/SessionHistory';
import AuthPages from './components/AuthPages';
import InfoPages from './components/InfoPages';
import { loadModel, getModelStatus, getModelProgress, getModelStatusText, getDeviceUsed } from './services/localLLM';
import ApiKeySetup from './components/ApiKeySetup';
import KeyManagement from './components/KeyManagement';
import RoomLobby from './components/RoomLobby';
import ErrorBoundary from './components/ErrorBoundary';
import { generateText, getBestProvider, isAnyProviderAvailable } from './services/aiService';
import { generateEvaluation as generateFastEvaluation } from './services/discussionEngine';

const AUTH_STORAGE_KEY = 'arena_gd_auth_status';
const PROFILE_STORAGE_KEY = 'arena_gd_profile';
const SESSIONS_STORAGE_KEY = 'arena_gd_sessions';

function loadProfile(): PlayerProfile | null {
  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch { return null; }
}

function saveProfile(profile: PlayerProfile) {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

function loadSessions(): SessionRecord[] {
  try {
    const stored = localStorage.getItem(SESSIONS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
}

function saveSessions(sessions: SessionRecord[]) {
  localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
}

function checkNewAchievements(
  profile: PlayerProfile,
  report: EvaluationReport,
  difficulty: DifficultyLevel,
  sessions: SessionRecord[],
): string[] {
  const newIds: string[] = [];
  const scores = report.scores;
  const avgScore = (scores.contentLogic + scores.communicationSkills + scores.confidenceAssertiveness + scores.listeningResponse + scores.leadershipPotential) / 5;

  // First Blood
  if (!profile.achievements.includes('first-blood') && sessions.length >= 1) newIds.push('first-blood');
  // Warming Up
  if (!profile.achievements.includes('warming-up') && sessions.length >= 5) newIds.push('warming-up');
  // Sharp Tongue
  if (!profile.achievements.includes('sharp-tongue') && scores.communicationSkills >= 8) newIds.push('sharp-tongue');
  // Iron Logic
  if (!profile.achievements.includes('iron-logic') && scores.contentLogic >= 8) newIds.push('iron-logic');
  // Natural Leader
  if (!profile.achievements.includes('natural-leader') && scores.leadershipPotential >= 8) newIds.push('natural-leader');
  // Unshakeable
  if (!profile.achievements.includes('unshakeable') && scores.confidenceAssertiveness >= 8) newIds.push('unshakeable');
  // Perfect Score
  if (!profile.achievements.includes('perfect-score') && avgScore >= 9) newIds.push('perfect-score');
  // Nightmare Survivor
  if (!profile.achievements.includes('nightmare-survivor') && difficulty === 'EXTREME') newIds.push('nightmare-survivor');
  // All-Rounder
  if (!profile.achievements.includes('all-rounder') &&
    scores.contentLogic >= 7 && scores.communicationSkills >= 7 &&
    scores.confidenceAssertiveness >= 7 && scores.listeningResponse >= 7 && scores.leadershipPotential >= 7) {
    newIds.push('all-rounder');
  }
  // Streak Master
  if (!profile.achievements.includes('streak-master') && profile.streak >= 5) newIds.push('streak-master');
  // Legend
  const rankInfo = getRankFromXP(profile.xp);
  if (!profile.achievements.includes('legend') && rankInfo.label === 'Legend') newIds.push('legend');
  // Debate King
  const hardWins = sessions.filter(s => (s.difficulty === 'HARD' || s.difficulty === 'EXTREME') && s.avgScore >= 7).length;
  if (!profile.achievements.includes('debate-king') && hardWins >= 10) newIds.push('debate-king');

  return newIds;
}

const App: React.FC = () => {
  const [stage, setStage] = useState<GDStage>(GDStage.LANDING);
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
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(loadProfile);
  const [sessions, setSessions] = useState<SessionRecord[]>(loadSessions);
  const [xpEarned, setXpEarned] = useState(0);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState(0);
  const [engineMode, setEngineMode] = useState<EngineMode>('local');
  const [modelProgress, setModelProgress] = useState(0);
  const [modelStatusText, setModelStatusText] = useState('');
  const [modelLoaded, setModelLoaded] = useState(false);

  // Load local model in background — non-blocking, app works without it
  useEffect(() => {
    // Small delay so the UI renders first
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

  const steps = [
    { id: GDStage.LOBBY, label: 'Config', icon: 'fa-sliders' },
    { id: GDStage.TOPIC_SELECTION, label: 'Mission', icon: 'fa-crosshairs' },
    { id: GDStage.DISCUSSION, label: 'Battle', icon: 'fa-microphone' },
    { id: GDStage.FEEDBACK, label: 'Report', icon: 'fa-chart-pie' },
  ];

  const checkKeyOnStart = async () => {
    // Migrate old keys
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

    // Auto-detect best engine mode
    const provider = getBestProvider();
    setEngineMode(provider ? 'cloud' : 'local');

    // Always go to lobby — discussion engine has built-in fallback
    setStage(GDStage.LOBBY);
  };

  const handleStartLobby = (
    name: string,
    aiStances: Record<string, string>,
    aiTraits: Record<string, AITraits>,
    context: SimulationContext,
    updatedAIs: Participant[],
    diff: DifficultyLevel,
    mode: GameMode,
  ) => {
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`;
    setUserProfile({ name, avatar });
    setSimulationContext(context);
    setDifficulty(diff);
    setGameMode(mode);

    // Apply difficulty multipliers to AI traits
    const diffConfig = DIFFICULTY_CONFIGS[diff];
    setCustomAIParticipants(updatedAIs.map(p => ({
      ...p,
      stance: aiStances[p.id] || p.description,
      traits: {
        ...aiTraits[p.id],
        aggression: Math.min(100, Math.round(aiTraits[p.id].aggression * diffConfig.aiTraitMultipliers.aggression)),
        talkativeness: Math.min(100, Math.round(aiTraits[p.id].talkativeness * diffConfig.aiTraitMultipliers.talkativeness)),
        formality: Math.min(100, Math.round(aiTraits[p.id].formality * diffConfig.aiTraitMultipliers.formality)),
      }
    })));

    // Create or update player profile
    if (!playerProfile || playerProfile.name !== name) {
      const newProfile: PlayerProfile = {
        name, avatar, level: 1, xp: 0, xpToNextLevel: 200,
        totalSessions: 0, totalWins: 0, streak: 0, bestScore: 0,
        rank: 'ROOKIE', achievements: [],
      };
      setPlayerProfile(newProfile);
      saveProfile(newProfile);
    }

    setStage(GDStage.TOPIC_SELECTION);
  };

  const handleGenerateDynamicTopic = async (keywords: string) => {
    setIsGeneratingTopic(true); setError(null);
    try {
      const prompt = `Generate a high-stakes GD topic for ${simulationContext} based on keywords: "${keywords}". Respond ONLY with valid JSON: { "title": "...", "context": "..." }`;
      const result = await generateText({ prompt, onRetry: (delay, attempt) => setRetryStatus({ delay, attempt }) });
      const generated = JSON.parse(result || '{}');
      setSelectedTopic(generated);
      setSessionStartTime(Date.now());
      setStage(GDStage.DISCUSSION);
    } catch (err: any) {
      if (err?.message?.includes("key") || err?.message?.includes("not found")) setStage(GDStage.API_KEY_SETUP);
      setError(`Failed to generate topic: ${err.message}`);
    } finally {
      setIsGeneratingTopic(false); setRetryStatus(null);
    }
  };

  const handleSelectTopic = (topic: { title: string; context: string }) => {
    setSelectedTopic(topic);
    setSessionStartTime(Date.now());
    setStage(GDStage.DISCUSSION);
  };

  const generateFeedback = async (history: GDMessage[], sessionMetrics: any) => {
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
        userProfile?.name || 'User',
        selectedTopic?.title || '',
        simulationContext,
        difficulty,
        history.map(m => ({ sender: m.sender, text: m.text, isUser: m.isUser })),
        metrics.userTotalWords,
        metrics.userTurnCount,
        metrics.interruptionCount,
      );
      const report: EvaluationReport = JSON.parse(result || '{}');
      report.interruptionCount = metrics.interruptionCount;

      // Calculate XP and update profile
      const avgScore = ((report.scores?.contentLogic || 0) + (report.scores?.communicationSkills || 0) +
        (report.scores?.confidenceAssertiveness || 0) + (report.scores?.listeningResponse || 0) +
        (report.scores?.leadershipPotential || 0)) / 5;
      const earnedXP = calculateXP(avgScore, difficulty);
      const isWin = avgScore >= 7;

      // Create session record
      const sessionRecord: SessionRecord = {
        id: crypto.randomUUID(),
        date: Date.now(),
        topic: selectedTopic?.title || 'Unknown',
        context: simulationContext,
        difficulty,
        mode: gameMode,
        avgScore: Math.round(avgScore * 10) / 10,
        scores: report.scores,
        xpEarned: earnedXP,
        duration,
        messageCount: history.length,
        verdict: report.executiveVerdict || '',
      };

      const updatedSessions = [sessionRecord, ...sessions];
      setSessions(updatedSessions);
      saveSessions(updatedSessions);

      // Update player profile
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

        // Check achievements
        const newAch = checkNewAchievements(updatedProfile, report, difficulty, updatedSessions);
        updatedProfile.achievements = [...updatedProfile.achievements, ...newAch];

        setPlayerProfile(updatedProfile);
        saveProfile(updatedProfile);
        setNewAchievements(newAch);
      }

      setXpEarned(earnedXP);
      setEvaluation(report);
      setStage(GDStage.FEEDBACK);
    } catch (err: any) {
      if (err?.message?.includes("key") || err?.message?.includes("not found")) setStage(GDStage.API_KEY_SETUP);
      setError(`Evaluation failed: ${err.message}`);
    } finally {
      setIsEvaluating(false); setRetryStatus(null);
    }
  };

  const handleRestart = () => {
    setStage(GDStage.LOBBY);
    setEvaluation(null);
    setSelectedTopic(null);
    setError(null);
    setNewAchievements([]);
    setXpEarned(0);
  };

  const isSimActive = [GDStage.LOBBY, GDStage.TOPIC_SELECTION, GDStage.DISCUSSION, GDStage.FEEDBACK].includes(stage);
  const currentStepIdx = steps.findIndex(s => s.id === stage);
  const activeProvider = getBestProvider();

  return (
    <ErrorBoundary>
    <div className="flex flex-col min-h-screen bg-white">
      {/* ── Header ── */}
      <header className="h-14 bg-white/95 backdrop-blur border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-[100]">
        <button onClick={() => setStage(GDStage.LANDING)} className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
            <i className="fa-solid fa-bolt-lightning text-white text-xs" />
          </div>
          <span className="text-base font-bold text-gray-900">Arena<span className="text-blue-600">GD</span></span>
        </button>

        {/* Step indicator */}
        {isSimActive && (
          <div className="hidden md:flex items-center gap-1">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all ${
                  idx === currentStepIdx ? 'bg-blue-50 text-blue-600' : idx < currentStepIdx ? 'text-blue-400' : 'text-gray-300'
                }`}>
                  <i className={`fa-solid ${step.icon} text-xs`} />
                  <span className="text-xs font-medium">{step.label}</span>
                </div>
                {idx < steps.length - 1 && <i className="fa-solid fa-chevron-right text-[8px] text-gray-300 mx-1" />}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <nav className="hidden md:flex items-center gap-1">
            {/* AI Engine indicator */}
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 mr-1">
              <div className={`w-1.5 h-1.5 rounded-full ${modelLoaded ? 'bg-green-500' : getBestProvider() ? 'bg-blue-500' : 'bg-yellow-500'} animate-pulse`} />
              <span className="text-[10px] font-medium text-gray-500">
                {getBestProvider()?.toUpperCase() || (modelLoaded ? 'LOCAL AI' : 'LOADING...')}
              </span>
            </div>
            {/* Multiplayer */}
            {userProfile && (
              <button onClick={() => setStage(GDStage.MULTIPLAYER_LOBBY)}
                className="px-3 py-1.5 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-all border border-purple-100">
                <i className="fa-solid fa-users mr-1.5 text-[10px]" />Multiplayer
              </button>
            )}
            <button onClick={() => setStage(GDStage.SESSION_HISTORY)}
              className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
              <i className="fa-solid fa-clock-rotate-left mr-1.5 text-[10px]" />History
            </button>
            <button onClick={() => setStage(GDStage.KEY_MANAGEMENT)}
              className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
              <i className="fa-solid fa-key mr-1.5 text-[10px]" />API Keys
            </button>
            <button onClick={() => setStage(GDStage.ABOUT)}
              className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
              About
            </button>
          </nav>
          {userProfile ? (
            <div className="flex items-center gap-2.5 pl-3 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-gray-900 leading-none">{userProfile.name}</p>
                {playerProfile && <p className="text-[10px] text-blue-500 font-medium">{getRankFromXP(playerProfile.xp).label}</p>}
              </div>
              <img src={userProfile.avatar} className="w-7 h-7 rounded-full border border-gray-200" alt="" />
            </div>
          ) : (
            <button onClick={() => setStage(GDStage.LOGIN)} className="btn-primary px-4 py-2 text-xs">Sign In</button>
          )}
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="flex-1 relative">
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="max-w-xl mx-auto mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
              <i className="fa-solid fa-circle-exclamation text-red-400 shrink-0" />
              <p className="text-sm font-medium text-red-700">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600"><i className="fa-solid fa-xmark" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {stage === GDStage.API_KEY_SETUP && <ApiKeySetup onSuccess={() => setStage(GDStage.LOBBY)} />}
        {stage === GDStage.KEY_MANAGEMENT && <KeyManagement onBack={() => setStage(GDStage.LOBBY)} />}
        {stage === GDStage.LANDING && <LandingPage onStart={checkKeyOnStart} onHistory={() => setStage(GDStage.SESSION_HISTORY)} profile={playerProfile} />}
        {stage === GDStage.LOBBY && <Lobby onStart={handleStartLobby} onMultiplayer={() => setStage(GDStage.MULTIPLAYER_LOBBY)} modelLoaded={modelLoaded} />}
        {stage === GDStage.TOPIC_SELECTION && (
          <TopicSelection onSelect={handleSelectTopic} onGenerateDynamic={handleGenerateDynamicTopic} isGenerating={isGeneratingTopic} />
        )}
        {stage === GDStage.DISCUSSION && selectedTopic && (
          <DiscussionView topic={selectedTopic} user={userProfile!} aiParticipants={customAIParticipants} difficulty={difficulty} engineMode={engineMode} onEnd={generateFeedback} />
        )}
        {stage === GDStage.FEEDBACK && evaluation && (
          <FeedbackReport report={evaluation} difficulty={difficulty} profile={playerProfile} xpEarned={xpEarned} newAchievements={newAchievements} onRestart={handleRestart} />
        )}
        {stage === GDStage.SESSION_HISTORY && (
          <SessionHistory sessions={sessions} profile={playerProfile} onBack={() => setStage(GDStage.LANDING)} />
        )}
        {stage === GDStage.MULTIPLAYER_LOBBY && (
          <RoomLobby
            userName={userProfile?.name || 'Player'}
            userAvatar={userProfile?.avatar || ''}
            onStartSolo={() => setStage(GDStage.LOBBY)}
            onRoomReady={(room) => {
              if (room.topic) {
                setSelectedTopic(room.topic);
                setSessionStartTime(Date.now());
                setStage(GDStage.DISCUSSION);
              } else {
                setStage(GDStage.TOPIC_SELECTION);
              }
            }}
          />
        )}
        {(stage === GDStage.LOGIN || stage === GDStage.SIGN_IN) && (
          <AuthPages mode={stage === GDStage.LOGIN ? 'login' : 'signin'} onAuthSuccess={() => setStage(GDStage.LOBBY)} onToggle={() => setStage(stage === GDStage.LOGIN ? GDStage.SIGN_IN : GDStage.LOGIN)} />
        )}
        {(stage === GDStage.ABOUT || stage === GDStage.SERVICES) && (
          <InfoPages type={stage === GDStage.ABOUT ? 'about' : 'services'} onAction={() => setStage(GDStage.LANDING)} />
        )}

        {/* Loading overlay */}
        <AnimatePresence>
          {(isEvaluating || retryStatus) && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-8 text-center bg-white/90 backdrop-blur-sm">
              <div className="w-12 h-12 border-[3px] border-gray-200 border-t-blue-600 rounded-full animate-spin mb-6" />
              {retryStatus ? (
                <>
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Rate Limited</h2>
                  <p className="text-sm text-gray-500">Retrying in {Math.round(retryStatus.delay / 1000)}s (attempt {retryStatus.attempt})...</p>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Generating Report</h2>
                  <p className="text-sm text-gray-500">Analyzing your discussion performance...</p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Model loading bar */}
      {!modelLoaded && modelProgress > 0 && modelProgress < 100 && (
        <div className="fixed bottom-0 left-0 right-0 z-[300] bg-white border-t border-gray-200 shadow-lg">
          <div className="max-w-xl mx-auto px-6 py-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-gray-600"><i className="fa-solid fa-microchip mr-1.5 text-blue-500" />Loading local AI...</span>
              <span className="text-xs text-gray-400">{modelProgress}%</span>
            </div>
            <div className="xp-bar"><div className="xp-bar-fill" style={{ width: `${modelProgress}%` }} /></div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-5 text-center border-t border-gray-100">
        <p className="text-xs text-gray-400">ArenaGD &middot; AI-Powered Group Discussion Platform</p>
      </footer>
    </div>
    </ErrorBoundary>
  );
};

export default App;
