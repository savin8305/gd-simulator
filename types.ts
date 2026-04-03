
export enum GDStage {
  LANDING = 'LANDING',
  API_KEY_SETUP = 'API_KEY_SETUP',
  KEY_MANAGEMENT = 'KEY_MANAGEMENT',
  LOGIN = 'LOGIN',
  SIGN_IN = 'SIGN_IN',
  ABOUT = 'ABOUT',
  SERVICES = 'SERVICES',
  LOBBY = 'LOBBY',
  TOPIC_SELECTION = 'TOPIC_SELECTION',
  DISCUSSION = 'DISCUSSION',
  FEEDBACK = 'FEEDBACK',
  SESSION_HISTORY = 'SESSION_HISTORY',
  MULTIPLAYER_LOBBY = 'MULTIPLAYER_LOBBY',
}

export type SimulationContext =
  | 'UG_PLACEMENT'
  | 'MBA_ADMISSION'
  | 'CORPORATE_HIRE'
  | 'GOVT_SERVICES'
  | 'CONSULTING_CASE'
  | 'DEBATE_CLUB'
  | 'INTERVIEW_PANEL'
  | 'MEDICAL_ETHICS';

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD' | 'EXTREME';

export type GameMode = 'GROUP_DISCUSSION' | 'INTERVIEW_PANEL' | 'DEBATE_1V1' | 'RAPID_FIRE';

export interface AITraits {
  aggression: number;
  talkativeness: number;
  logicVsEmotion: number; // 0 (pure logic) to 100 (pure emotion)
  formality: number;
}

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface Participant {
  id: string;
  name: string;
  role: string;
  description: string;
  isAI: boolean;
  avatar: string;
  speaking: boolean;
  gender: 'MALE' | 'FEMALE';
  voiceName: VoiceName;
  stance?: string;
  isMuted?: boolean;
  volume?: number;
  traits?: AITraits;
}

export interface EvaluationReport {
  overallSummary: string;
  sentimentAnalysis: {
    tone: string;
    emotionalStability: number; // 0-10
    dominantSentiment: string;
    sentimentOverTime: { turn: number; sentiment: string; score: number }[];
  };
  interruptionCount: number;
  scores: {
    contentLogic: number;
    communicationSkills: number;
    confidenceAssertiveness: number;
    listeningResponse: number;
    leadershipPotential: number;
  };
  strengths: string[];
  weaknesses: string[];
  missedOpportunities: string[];
  sampleResponses: string[];
  executiveVerdict: string;
  panelAudioScript?: string;
}

export interface GDMessage {
  sender: string;
  text: string;
  timestamp: number;
  isUser: boolean;
}

export type AIProvider = 'gemini' | 'groq' | 'openai' | 'claude';
export type EngineMode = 'local' | 'cloud';
export type PlayMode = 'solo' | 'multiplayer';

export interface UserApiKey {
  id: string;
  key: string;
  label: string;
  provider: AIProvider;
  isActive: boolean;
  isDefault: boolean;
  addedAt: number;
}

// ── Gaming / XP System ──

export interface PlayerProfile {
  name: string;
  avatar: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  totalSessions: number;
  totalWins: number; // score >= 7 avg
  streak: number;
  bestScore: number;
  rank: PlayerRank;
  achievements: string[]; // achievement IDs
}

export type PlayerRank =
  | 'ROOKIE'
  | 'SPEAKER'
  | 'DEBATER'
  | 'ORATOR'
  | 'CHAMPION'
  | 'LEGEND';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  condition: string; // human readable
}

export interface SessionRecord {
  id: string;
  date: number;
  topic: string;
  context: SimulationContext;
  difficulty: DifficultyLevel;
  mode: GameMode;
  avgScore: number;
  scores: EvaluationReport['scores'];
  xpEarned: number;
  duration: number; // seconds
  messageCount: number;
  verdict: string;
}

export interface DifficultyConfig {
  label: string;
  description: string;
  icon: string;
  color: string;
  glowColor: string;
  aiTraitMultipliers: {
    aggression: number;
    talkativeness: number;
    formality: number;
  };
  xpMultiplier: number;
}
