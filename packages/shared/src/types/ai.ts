// ============================================================================
// AI Persona & Provider Types - ArenaGD
// ============================================================================

/** Supported AI inference providers */
export enum AIProvider {
  GROQ = "GROQ",
  OPENAI = "OPENAI",
  GEMINI = "GEMINI",
  LOCAL = "LOCAL",
}

/**
 * Personality trait scales for an AI persona.
 * All values are integers in the range [0, 100].
 */
export interface AITraits {
  /** How confrontational the persona is (0 = passive, 100 = very aggressive) */
  aggression: number;
  /** How much the persona talks (0 = quiet, 100 = very talkative) */
  talkativeness: number;
  /** Reasoning style (0 = purely emotional, 100 = purely logical) */
  logicVsEmotion: number;
  /** Language register (0 = very casual, 100 = very formal) */
  formality: number;
  /** Tendency to interrupt other speakers (0 = never, 100 = constantly) */
  interruptionTendency: number;
}

/** An AI persona that participates in group discussions */
export interface AIPersona {
  id: string;
  name: string;
  role: string;
  personality: string;
  description: string;
  systemPrompt: string;
  avatarUrl: string | null;
  voiceId: string | null;
  traits: AITraits;
  isDefault: boolean;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Configuration for an AI provider backend */
export interface AIProviderConfig {
  provider: AIProvider;
  model: string;
  apiKey: string;
  maxTokens: number;
  temperature: number;
  priority: number;
  enabled: boolean;
  rateLimitPerMin: number;
}

/** Request to create a custom AI persona */
export interface CreatePersonaRequest {
  name: string;
  role: string;
  personality: string;
  description: string;
  systemPrompt: string;
  avatarUrl?: string;
  voiceId?: string;
  traits: AITraits;
}

/** Request to update an existing AI persona */
export interface UpdatePersonaRequest {
  name?: string;
  role?: string;
  personality?: string;
  description?: string;
  systemPrompt?: string;
  avatarUrl?: string | null;
  voiceId?: string | null;
  traits?: Partial<AITraits>;
}

/** A prompt sent to the AI inference layer */
export interface AIPrompt {
  personaId: string;
  sessionId: string;
  systemPrompt: string;
  conversationHistory: AIConversationTurn[];
  maxTokens: number;
  temperature: number;
}

/** A single turn in the AI conversation context */
export interface AIConversationTurn {
  role: "system" | "user" | "assistant";
  content: string;
  name?: string;
}

/** Response from the AI inference layer */
export interface AIResponse {
  content: string;
  tokensUsed: number;
  model: string;
  provider: AIProvider;
  latencyMs: number;
}
