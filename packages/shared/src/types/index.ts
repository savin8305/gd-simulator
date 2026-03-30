// ============================================================================
// Type Re-exports - ArenaGD Shared
// ============================================================================

export {
  UserRole,
  AuthProvider,
  type User,
  type UserProfile,
  type AuthPayload,
  type LoginRequest,
  type RegisterRequest,
  type AuthResponse,
  type ForgotPasswordRequest,
  type ResetPasswordRequest,
  type UpdateProfileRequest,
} from "./user";

export {
  SessionStatus,
  SimulationContext,
  ParticipantRole,
  type DiscussionSession,
  type SessionParticipant,
  type CreateSessionRequest,
  type JoinSessionRequest,
  type SessionSummary,
  type SessionDetail,
} from "./session";

export {
  MessageType,
  type MessageMetadata,
  type Message,
  type TypingIndicator,
  type MessageReaction,
  type SendMessageRequest,
  type MessagePage,
} from "./message";

export {
  AIProvider,
  type AITraits,
  type AIPersona,
  type AIProviderConfig,
  type CreatePersonaRequest,
  type UpdatePersonaRequest,
  type AIPrompt,
  type AIConversationTurn,
  type AIResponse,
} from "./ai";

export {
  type DetailedScores,
  type SentimentTimePoint,
  type SentimentData,
  type EvaluationReport,
  type LeaderboardEntry,
  type LeaderboardQuery,
  type UserAnalytics,
} from "./evaluation";

export {
  SubscriptionPlan,
  SubscriptionStatus,
  UsageType,
  type Subscription,
  type PlanLimits,
  type UsageRecord,
  type UsageSummary,
  type ChangePlanRequest,
  type CheckoutResponse,
} from "./subscription";

export {
  type ServerToClientEvents,
  type ClientToServerEvents,
  type SocketData,
  type SocketAuthPayload,
} from "./socket";
