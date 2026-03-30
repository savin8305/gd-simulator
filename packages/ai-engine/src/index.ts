// ============================================================================
// ArenaGD AI Engine - Public API
// ============================================================================

// --- Providers --------------------------------------------------------------
export {
  BaseAIProvider,
  type AIMessage,
  type AIResponse,
  type TokenUsage,
  type StreamCallbacks,
  type GenerateOptions,
} from "./providers";

export { GroqProvider } from "./providers";

export {
  OpenAIProvider,
  type OpenAIProviderOptions,
} from "./providers";

export { GeminiProvider } from "./providers";

// --- Orchestrator -----------------------------------------------------------
export {
  AIOrchestrator,
  type ProviderConfig,
  type ProviderStats,
} from "./orchestrator";

// --- Persona Engine ---------------------------------------------------------
export {
  PersonaEngine,
  type PersonaDefinition,
  type PersonaTraits,
  type ConversationMessage,
  type SimulationContextType,
} from "./persona";

// --- Session Evaluator ------------------------------------------------------
export {
  SessionEvaluator,
  type TranscriptMessage,
  type EvaluationContext,
  type EvaluationReport,
  type SentimentTimePoint,
} from "./evaluator";

// --- Token Tracker ----------------------------------------------------------
export {
  TokenTracker,
  type TokenRecord,
  type UsageEntry,
  type UsageSummary,
  type UsagePeriod,
  type LimitCheckResult,
  type PlanLimits,
} from "./token-tracker";
