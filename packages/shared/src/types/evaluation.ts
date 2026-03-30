// ============================================================================
// Evaluation & Analytics Types - ArenaGD
// ============================================================================

/**
 * Sub-scores for detailed performance evaluation.
 * Each score is a float in the range [0, 10].
 */
export interface DetailedScores {
  /** Quality of arguments, facts, and logical reasoning */
  contentLogic: number;
  /** Clarity, articulation, and language use */
  communication: number;
  /** Assertiveness and body-language cues (where applicable) */
  confidence: number;
  /** Active listening indicators and building on others' points */
  listening: number;
  /** Initiative, steering the discussion, and summarizing */
  leadership: number;
}

/** Sentiment data point over time */
export interface SentimentTimePoint {
  /** ISO timestamp or elapsed seconds */
  timestamp: string;
  /** Sentiment score from -1.0 (very negative) to 1.0 (very positive) */
  score: number;
  /** Label at this point */
  label: string;
}

/** Aggregated sentiment analysis for a participant */
export interface SentimentData {
  /** Overall tone descriptor (e.g., "assertive", "neutral", "defensive") */
  tone: string;
  /** Consistency of emotional expression (0-100) */
  emotionalStability: number;
  /** Most frequently detected sentiment */
  dominantSentiment: string;
  /** Sentiment plotted over the session timeline */
  sentimentOverTime: SentimentTimePoint[];
}

/** Full evaluation report generated after a session */
export interface EvaluationReport {
  id: string;
  sessionId: string;
  userId: string;
  /** Overall composite score (0-100) */
  overallScore: number;
  /** Breakdown by category */
  scores: DetailedScores;
  /** Positive highlights */
  strengths: string[];
  /** Areas for improvement */
  weaknesses: string[];
  /** Actionable recommendations */
  suggestions: string[];
  /** Points or arguments the participant could have made */
  missedOpportunities: string[];
  /** Sentiment analysis summary */
  sentimentAnalysis: SentimentData;
  /** One-paragraph natural-language summary */
  summary: string;
  /** Short verdict label (e.g., "Strong Performer", "Needs Improvement") */
  verdict: string;
  createdAt: string;
}

/** A row on the platform leaderboard */
export interface LeaderboardEntry {
  userId: string;
  userName: string;
  avatarUrl: string | null;
  totalSessions: number;
  avgScore: number;
  bestScore: number;
  /** Consecutive-day participation streak */
  streak: number;
  rank: number;
}

/** Query parameters for leaderboard retrieval */
export interface LeaderboardQuery {
  simulationContext?: string;
  timeRange?: "week" | "month" | "all_time";
  limit?: number;
  offset?: number;
}

/** Aggregate analytics for a single user */
export interface UserAnalytics {
  userId: string;
  totalSessions: number;
  averageOverallScore: number;
  bestOverallScore: number;
  averageScores: DetailedScores;
  recentTrend: "improving" | "stable" | "declining";
  streak: number;
  lastSessionAt: string | null;
}
