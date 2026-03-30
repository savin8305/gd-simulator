// ============================================================================
// Subscription & Billing Types - ArenaGD
// ============================================================================

/** Available subscription tiers */
export enum SubscriptionPlan {
  FREE = "FREE",
  PRO = "PRO",
  TEAM = "TEAM",
}

/** Lifecycle status of a subscription */
export enum SubscriptionStatus {
  ACTIVE = "ACTIVE",
  PAST_DUE = "PAST_DUE",
  CANCELLED = "CANCELLED",
  TRIALING = "TRIALING",
  INCOMPLETE = "INCOMPLETE",
  EXPIRED = "EXPIRED",
}

/** Core subscription entity */
export interface Subscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  tokensUsed: number;
  tokensLimit: number;
  sessionsUsed: number;
  sessionsLimit: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Static limits associated with each plan */
export interface PlanLimits {
  plan: SubscriptionPlan;
  sessionsPerMonth: number;
  tokensPerMonth: number;
  maxParticipantsPerSession: number;
  maxAIPersonas: number;
  customPersonas: boolean;
  prioritySupport: boolean;
  advancedAnalytics: boolean;
  exportReports: boolean;
  teamManagement: boolean;
}

/** A single usage record for billing/metering */
export interface UsageRecord {
  id: string;
  userId: string;
  subscriptionId: string;
  type: UsageType;
  amount: number;
  description: string;
  metadata: Record<string, unknown> | null;
  recordedAt: string;
}

/** Categories of billable usage */
export enum UsageType {
  SESSION = "SESSION",
  AI_TOKENS = "AI_TOKENS",
  EVALUATION = "EVALUATION",
  EXPORT = "EXPORT",
}

/** Response when checking a user's current usage */
export interface UsageSummary {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  sessionsUsed: number;
  sessionsLimit: number;
  tokensUsed: number;
  tokensLimit: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  daysRemaining: number;
}

/** Request to change subscription plan */
export interface ChangePlanRequest {
  plan: SubscriptionPlan;
}

/** Stripe checkout session creation response */
export interface CheckoutResponse {
  checkoutUrl: string;
  sessionId: string;
}
