
import { Participant, Achievement, DifficultyConfig, DifficultyLevel } from './types';

export const AI_PARTICIPANTS: Participant[] = [
  {
    id: 'ai-1',
    name: 'Ankit (Analytical)',
    role: 'Analytical Thinker',
    description: 'Data-driven, calm, relies on facts and logic. Very objective. Will counter emotional arguments with statistics.',
    isAI: true,
    gender: 'MALE',
    voiceName: 'Puck',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ankit&eyebrows=flatNatural&mouth=serious',
    speaking: false
  },
  {
    id: 'ai-2',
    name: 'Aria (Aggressive)',
    role: 'Aggressive Speaker',
    description: 'Dominates conversation, interrupts, and challenges points with fiery rhetoric. Will push back hard.',
    isAI: true,
    gender: 'FEMALE',
    voiceName: 'Kore',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aria&eyes=squint&mouth=smile',
    speaking: false
  },
  {
    id: 'ai-3',
    name: 'Esha (Empathetic)',
    role: 'Human-Centric Speaker',
    description: 'Focuses on human impact, societal values, and opinion-based arguments. Compassionate and inclusive.',
    isAI: true,
    gender: 'FEMALE',
    voiceName: 'Kore',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Esha&eyes=happy&mouth=default',
    speaking: false
  },
  {
    id: 'ai-4',
    name: 'Mohit (Pragmatic)',
    role: 'Moderator / Balanced',
    description: 'Tries to find middle ground, summarizes group points, and focuses on feasibility. Strategic thinker.',
    isAI: true,
    gender: 'MALE',
    voiceName: 'Charon',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mohit&eyes=closed&mouth=default',
    speaking: false
  }
];

export const TOPICS = [
  {
    id: 'tech-ethics',
    title: 'Impact of AI on Job Security in India',
    context: 'With rapid automation, the Indian IT sector and manufacturing are at a crossroads. Is AI a job creator or a job destroyer?',
    difficulty: 'MEDIUM' as DifficultyLevel,
    category: 'Technology',
  },
  {
    id: 'economic',
    title: 'Work from Home vs. Work from Office',
    context: 'Post-pandemic, companies are forcing employees back to office. Discuss the impact on productivity, mental health, and corporate culture.',
    difficulty: 'EASY' as DifficultyLevel,
    category: 'Corporate',
  },
  {
    id: 'social',
    title: 'Social Media: A Boon or a Curse for the Youth?',
    context: 'While it connects people, it is also linked to mental health issues and misinformation. Discuss its role in modern society.',
    difficulty: 'EASY' as DifficultyLevel,
    category: 'Social',
  },
  {
    id: 'corporate',
    title: 'Privatization of Public Sector Banks',
    context: 'The government is moving towards privatizing major PSBs to improve efficiency. Will this help the economy or hurt the common man?',
    difficulty: 'HARD' as DifficultyLevel,
    category: 'Economy',
  },
  {
    id: 'ai-regulation',
    title: 'Should AI Be Regulated Like Nuclear Weapons?',
    context: 'With AI systems becoming increasingly powerful, some experts call for strict regulation. Others argue it would stifle innovation. Where should the line be drawn?',
    difficulty: 'HARD' as DifficultyLevel,
    category: 'Technology',
  },
  {
    id: 'startup-culture',
    title: 'Is the Indian Startup Bubble About to Burst?',
    context: 'Massive layoffs, failed IPOs, and funding winter. Is the Indian startup ecosystem in trouble or is this a healthy correction?',
    difficulty: 'MEDIUM' as DifficultyLevel,
    category: 'Business',
  },
  {
    id: 'education-reform',
    title: 'NEP 2020: Revolution or Just Another Policy?',
    context: 'The New Education Policy promises multi-disciplinary education and flexibility. Will it transform Indian education or remain on paper?',
    difficulty: 'MEDIUM' as DifficultyLevel,
    category: 'Education',
  },
  {
    id: 'crypto-future',
    title: 'Cryptocurrency: Future of Finance or Digital Ponzi?',
    context: 'With India taxing crypto at 30% and global uncertainty, discuss whether cryptocurrency has a genuine future in the financial system.',
    difficulty: 'HARD' as DifficultyLevel,
    category: 'Finance',
  },
  {
    id: 'climate-growth',
    title: 'Economic Growth vs Environmental Sustainability',
    context: 'Can developing nations like India achieve rapid economic growth while meeting climate commitments? Or must one be sacrificed for the other?',
    difficulty: 'EXTREME' as DifficultyLevel,
    category: 'Environment',
  },
  {
    id: 'gig-economy',
    title: 'The Gig Economy: Liberation or Exploitation?',
    context: 'From Uber drivers to freelance developers — is the gig economy empowering workers with flexibility or stripping them of basic protections?',
    difficulty: 'MEDIUM' as DifficultyLevel,
    category: 'Social',
  },
];

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  EASY: {
    label: 'Rookie',
    description: 'AI is polite, gives you space to speak, asks follow-up questions',
    icon: 'fa-shield-halved',
    color: '#22d55a',
    glowColor: 'rgba(34, 213, 90, 0.2)',
    aiTraitMultipliers: { aggression: 0.3, talkativeness: 0.5, formality: 1.2 },
    xpMultiplier: 1,
  },
  MEDIUM: {
    label: 'Challenger',
    description: 'AI moderately challenges your points and occasionally interrupts',
    icon: 'fa-fire',
    color: '#3b82f6',
    glowColor: 'rgba(59, 130, 246, 0.2)',
    aiTraitMultipliers: { aggression: 0.7, talkativeness: 0.8, formality: 1.0 },
    xpMultiplier: 1.5,
  },
  HARD: {
    label: 'Warrior',
    description: 'AI aggressively debates, interrupts frequently, and uses data to counter',
    icon: 'fa-skull-crossbones',
    color: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.2)',
    aiTraitMultipliers: { aggression: 1.2, talkativeness: 1.1, formality: 0.8 },
    xpMultiplier: 2.0,
  },
  EXTREME: {
    label: 'Nightmare',
    description: 'Maximum pressure — AI plays devil\'s advocate, uses advanced rhetoric, no mercy',
    icon: 'fa-dragon',
    color: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.2)',
    aiTraitMultipliers: { aggression: 1.5, talkativeness: 1.3, formality: 0.6 },
    xpMultiplier: 3.0,
  },
};

export const GAME_MODE_INFO: Record<string, { label: string; description: string; icon: string; participants: number; color: string }> = {
  GROUP_DISCUSSION: {
    label: 'Group Discussion',
    description: 'Classic 5-person GD with 4 AI personas',
    icon: 'fa-users',
    participants: 5,
    color: '#00f0ff',
  },
  INTERVIEW_PANEL: {
    label: 'Interview Panel',
    description: '3 AI panelists interview you (HR + Technical + Domain)',
    icon: 'fa-user-tie',
    participants: 4,
    color: '#a855f7',
  },
  DEBATE_1V1: {
    label: '1v1 Debate',
    description: 'Head-to-head debate with one aggressive AI opponent',
    icon: 'fa-gavel',
    participants: 2,
    color: '#f43f8e',
  },
  RAPID_FIRE: {
    label: 'Rapid Fire',
    description: 'Quick-fire round — 30s per response, high pressure',
    icon: 'fa-bolt-lightning',
    participants: 3,
    color: '#facc15',
  },
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-blood', name: 'First Blood', description: 'Complete your first GD session', icon: 'fa-droplet', rarity: 'COMMON', condition: 'Complete 1 session' },
  { id: 'warming-up', name: 'Warming Up', description: 'Complete 5 sessions', icon: 'fa-fire', rarity: 'COMMON', condition: 'Complete 5 sessions' },
  { id: 'sharp-tongue', name: 'Sharp Tongue', description: 'Score 8+ in Communication', icon: 'fa-comment-dots', rarity: 'RARE', condition: 'communicationSkills >= 8' },
  { id: 'iron-logic', name: 'Iron Logic', description: 'Score 8+ in Content & Logic', icon: 'fa-brain', rarity: 'RARE', condition: 'contentLogic >= 8' },
  { id: 'natural-leader', name: 'Natural Leader', description: 'Score 8+ in Leadership', icon: 'fa-crown', rarity: 'RARE', condition: 'leadershipPotential >= 8' },
  { id: 'unshakeable', name: 'Unshakeable', description: 'Score 8+ in Confidence', icon: 'fa-shield', rarity: 'RARE', condition: 'confidenceAssertiveness >= 8' },
  { id: 'perfect-score', name: 'Perfection', description: 'Get 9+ average across all axes', icon: 'fa-star', rarity: 'EPIC', condition: 'Average score >= 9' },
  { id: 'nightmare-survivor', name: 'Nightmare Survivor', description: 'Complete a session on Extreme difficulty', icon: 'fa-skull', rarity: 'EPIC', condition: 'Complete extreme difficulty' },
  { id: 'streak-master', name: 'Streak Master', description: 'Win 5 sessions in a row (7+ avg)', icon: 'fa-fire-flame-curved', rarity: 'EPIC', condition: '5 win streak' },
  { id: 'legend', name: 'Arena Legend', description: 'Reach Legend rank', icon: 'fa-trophy', rarity: 'LEGENDARY', condition: 'Reach Legend rank' },
  { id: 'debate-king', name: 'Debate Monarch', description: 'Win 10 sessions on Hard+', icon: 'fa-chess-king', rarity: 'LEGENDARY', condition: '10 wins on Hard+' },
  { id: 'all-rounder', name: 'All-Rounder', description: 'Score 7+ in every axis in a single session', icon: 'fa-circle-nodes', rarity: 'RARE', condition: 'All axes >= 7' },
];

export const RANK_THRESHOLDS = [
  { rank: 'ROOKIE', minXP: 0, color: '#94a3b8', label: 'Rookie' },
  { rank: 'SPEAKER', minXP: 500, color: '#22d55a', label: 'Speaker' },
  { rank: 'DEBATER', minXP: 1500, color: '#3b82f6', label: 'Debater' },
  { rank: 'ORATOR', minXP: 4000, color: '#a855f7', label: 'Orator' },
  { rank: 'CHAMPION', minXP: 8000, color: '#f97316', label: 'Champion' },
  { rank: 'LEGEND', minXP: 15000, color: '#facc15', label: 'Legend' },
] as const;

export const XP_PER_SESSION_BASE = 100;
export const XP_PER_SCORE_POINT = 15; // per point of avg score
export const XP_WIN_BONUS = 50; // avg >= 7

export function calculateXP(avgScore: number, difficulty: DifficultyLevel): number {
  const diffConfig = DIFFICULTY_CONFIGS[difficulty];
  const base = XP_PER_SESSION_BASE;
  const scoreBonus = Math.round(avgScore * XP_PER_SCORE_POINT);
  const winBonus = avgScore >= 7 ? XP_WIN_BONUS : 0;
  return Math.round((base + scoreBonus + winBonus) * diffConfig.xpMultiplier);
}

export function getLevelFromXP(xp: number): { level: number; currentXP: number; xpToNext: number } {
  // Each level requires more XP: level N needs N * 200 XP
  let level = 1;
  let remaining = xp;
  while (remaining >= level * 200) {
    remaining -= level * 200;
    level++;
  }
  return { level, currentXP: remaining, xpToNext: level * 200 };
}

export function getRankFromXP(xp: number): { rank: string; minXP: number; color: string; label: string } {
  let current: { rank: string; minXP: number; color: string; label: string } = RANK_THRESHOLDS[0];
  for (const t of RANK_THRESHOLDS) {
    if (xp >= t.minXP) current = t;
  }
  return current;
}

export const CONTEXT_INFO: Record<string, { label: string; icon: string; desc: string; color: string }> = {
  UG_PLACEMENT: { label: 'UG Placement', icon: 'fa-graduation-cap', desc: 'Campus hiring', color: '#3b82f6' },
  MBA_ADMISSION: { label: 'MBA Admission', icon: 'fa-building-columns', desc: 'Leadership focus', color: '#a855f7' },
  CORPORATE_HIRE: { label: 'Corporate', icon: 'fa-briefcase', desc: 'Lateral hiring', color: '#f97316' },
  GOVT_SERVICES: { label: 'Govt Services', icon: 'fa-landmark', desc: 'Policy & ethics', color: '#22d55a' },
  CONSULTING_CASE: { label: 'Consulting', icon: 'fa-chart-line', desc: 'Case discussions', color: '#00f0ff' },
  DEBATE_CLUB: { label: 'Debate Club', icon: 'fa-gavel', desc: 'Formal debates', color: '#f43f8e' },
  INTERVIEW_PANEL: { label: 'Interview', icon: 'fa-user-tie', desc: 'Panel interview', color: '#facc15' },
  MEDICAL_ETHICS: { label: 'Medical Ethics', icon: 'fa-stethoscope', desc: 'Ethics panels', color: '#ef4444' },
};
