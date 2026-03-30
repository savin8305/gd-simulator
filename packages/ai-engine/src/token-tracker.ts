// ============================================================================
// Token Usage Tracker - ArenaGD
// ============================================================================
//
// In-memory token usage tracking with per-user, per-provider, and per-model
// granularity. Designed to be backed by Redis or a database in production -
// the in-memory implementation is fully functional for single-instance
// deployments and testing.
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Token counts to record for a single AI generation call.
 */
export interface TokenRecord {
  prompt: number;
  completion: number;
  total: number;
}

/**
 * A single usage entry stored in the tracker.
 */
export interface UsageEntry {
  userId: string;
  provider: string;
  model: string;
  tokens: TokenRecord;
  timestamp: number;
}

/**
 * Aggregated usage summary returned by {@link TokenTracker.getUsage}.
 */
export interface UsageSummary {
  userId: string;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  requestCount: number;
  /** Breakdown by provider name. */
  byProvider: Record<
    string,
    {
      totalTokens: number;
      promptTokens: number;
      completionTokens: number;
      requestCount: number;
    }
  >;
  /** Breakdown by model identifier. */
  byModel: Record<
    string,
    {
      totalTokens: number;
      promptTokens: number;
      completionTokens: number;
      requestCount: number;
    }
  >;
  /** Start of the queried period (epoch ms). */
  periodStart: number;
  /** End of the queried period (epoch ms). */
  periodEnd: number;
}

/**
 * Time period filter for usage queries.
 */
export type UsagePeriod = "day" | "week" | "month" | "all";

/**
 * Result of a limit check.
 */
export interface LimitCheckResult {
  /** Whether the user can proceed with the requested operation. */
  allowed: boolean;
  /** Tokens already consumed in the current billing period. */
  tokensUsed: number;
  /** Maximum tokens allowed by the user's plan. */
  tokensLimit: number;
  /** Tokens remaining before the limit is reached. */
  tokensRemaining: number;
}

/**
 * Token limits per subscription plan.
 */
export interface PlanLimits {
  /** Monthly token budget. */
  tokensPerMonth: number;
}

/**
 * Default plan limits. These mirror the subscription tiers defined in the
 * shared package and can be overridden at construction time.
 */
const DEFAULT_PLAN_LIMITS: Record<string, PlanLimits> = {
  FREE: { tokensPerMonth: 100_000 },
  PRO: { tokensPerMonth: 1_000_000 },
  TEAM: { tokensPerMonth: 5_000_000 },
};

// ---------------------------------------------------------------------------
// Token Tracker
// ---------------------------------------------------------------------------

/**
 * Tracks AI token usage per user with plan-aware limit enforcement.
 *
 * Storage is in-memory (a simple array per user). For production at scale,
 * swap the backing store for Redis sorted sets or database rows -
 * the public API remains identical.
 *
 * @example
 * ```ts
 * const tracker = new TokenTracker();
 *
 * // After each AI call
 * tracker.trackUsage("user_123", "groq", "llama-3.3-70b-versatile", {
 *   prompt: 512, completion: 128, total: 640,
 * });
 *
 * // Before starting a session
 * const check = tracker.checkLimit("user_123", 2000, "FREE");
 * if (!check.allowed) { throw new Error("Token limit exceeded"); }
 *
 * // Dashboard / admin
 * const usage = tracker.getUsage("user_123", "month");
 * ```
 */
export class TokenTracker {
  /** userId -> ordered list of usage entries */
  private store: Map<string, UsageEntry[]> = new Map();

  /** Configurable plan limits (can be overridden at construction). */
  private planLimits: Record<string, PlanLimits>;

  constructor(planLimits?: Record<string, PlanLimits>) {
    this.planLimits = planLimits ?? { ...DEFAULT_PLAN_LIMITS };
  }

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /**
   * Record token usage for a single AI generation call.
   *
   * @param userId   - The platform user who triggered the generation.
   * @param provider - Provider name (e.g. "groq", "openai", "gemini").
   * @param model    - Model identifier (e.g. "gpt-4o-mini").
   * @param tokens   - Token counts for this call.
   */
  trackUsage(
    userId: string,
    provider: string,
    model: string,
    tokens: TokenRecord,
  ): void {
    const entry: UsageEntry = {
      userId,
      provider,
      model,
      tokens,
      timestamp: Date.now(),
    };

    const userEntries = this.store.get(userId);
    if (userEntries) {
      userEntries.push(entry);
    } else {
      this.store.set(userId, [entry]);
    }
  }

  /**
   * Retrieve aggregated usage for a user within a time period.
   *
   * @param userId - The platform user to query.
   * @param period - Time window: "day", "week", "month", or "all".
   *                 Defaults to "month".
   * @returns Aggregated usage summary with provider and model breakdowns.
   */
  getUsage(userId: string, period: UsagePeriod = "month"): UsageSummary {
    const now = Date.now();
    const periodStart = this.periodStartMs(period, now);
    const entries = this.getEntries(userId, periodStart, now);

    const summary: UsageSummary = {
      userId,
      totalTokens: 0,
      promptTokens: 0,
      completionTokens: 0,
      requestCount: 0,
      byProvider: {},
      byModel: {},
      periodStart,
      periodEnd: now,
    };

    for (const entry of entries) {
      summary.totalTokens += entry.tokens.total;
      summary.promptTokens += entry.tokens.prompt;
      summary.completionTokens += entry.tokens.completion;
      summary.requestCount++;

      // Provider breakdown
      if (!summary.byProvider[entry.provider]) {
        summary.byProvider[entry.provider] = {
          totalTokens: 0,
          promptTokens: 0,
          completionTokens: 0,
          requestCount: 0,
        };
      }
      const prov = summary.byProvider[entry.provider];
      prov.totalTokens += entry.tokens.total;
      prov.promptTokens += entry.tokens.prompt;
      prov.completionTokens += entry.tokens.completion;
      prov.requestCount++;

      // Model breakdown
      if (!summary.byModel[entry.model]) {
        summary.byModel[entry.model] = {
          totalTokens: 0,
          promptTokens: 0,
          completionTokens: 0,
          requestCount: 0,
        };
      }
      const mod = summary.byModel[entry.model];
      mod.totalTokens += entry.tokens.total;
      mod.promptTokens += entry.tokens.prompt;
      mod.completionTokens += entry.tokens.completion;
      mod.requestCount++;
    }

    return summary;
  }

  /**
   * Check whether a user has enough token budget remaining for a
   * planned operation.
   *
   * @param userId       - The platform user.
   * @param tokensNeeded - Estimated token cost of the upcoming operation.
   * @param plan         - The user's subscription plan (e.g. "FREE", "PRO", "TEAM").
   * @returns A result indicating whether the operation is allowed.
   */
  checkLimit(
    userId: string,
    tokensNeeded: number,
    plan: string,
  ): LimitCheckResult {
    const limits = this.planLimits[plan];
    if (!limits) {
      // Unknown plan - deny by default
      return {
        allowed: false,
        tokensUsed: 0,
        tokensLimit: 0,
        tokensRemaining: 0,
      };
    }

    const usage = this.getUsage(userId, "month");
    const tokensUsed = usage.totalTokens;
    const tokensLimit = limits.tokensPerMonth;
    const tokensRemaining = Math.max(0, tokensLimit - tokensUsed);

    return {
      allowed: tokensUsed + tokensNeeded <= tokensLimit,
      tokensUsed,
      tokensLimit,
      tokensRemaining,
    };
  }

  /**
   * Reset the current billing period for a user by clearing all
   * tracked usage entries within the current month.
   *
   * In a database-backed implementation this would mark entries as
   * "rolled over" rather than deleting them.
   *
   * @param userId - The platform user whose counters should reset.
   */
  resetPeriod(userId: string): void {
    const now = Date.now();
    const periodStart = this.periodStartMs("month", now);
    const entries = this.store.get(userId);

    if (!entries) return;

    // Keep entries outside the current period (historical data)
    this.store.set(
      userId,
      entries.filter((e) => e.timestamp < periodStart),
    );
  }

  /**
   * Completely remove all tracked data for a user.
   *
   * @param userId - The platform user.
   * @returns `true` if data existed and was removed.
   */
  clearUser(userId: string): boolean {
    return this.store.delete(userId);
  }

  /**
   * Get the total number of users being tracked.
   */
  get trackedUserCount(): number {
    return this.store.size;
  }

  // -----------------------------------------------------------------------
  // Private helpers
  // -----------------------------------------------------------------------

  /**
   * Retrieve entries for a user within a time range.
   */
  private getEntries(
    userId: string,
    from: number,
    to: number,
  ): UsageEntry[] {
    const entries = this.store.get(userId);
    if (!entries) return [];
    return entries.filter((e) => e.timestamp >= from && e.timestamp <= to);
  }

  /**
   * Calculate the start timestamp (epoch ms) for a given period.
   */
  private periodStartMs(period: UsagePeriod, now: number): number {
    switch (period) {
      case "day":
        return now - 24 * 60 * 60 * 1000;
      case "week":
        return now - 7 * 24 * 60 * 60 * 1000;
      case "month": {
        const date = new Date(now);
        date.setMonth(date.getMonth() - 1);
        return date.getTime();
      }
      case "all":
        return 0;
      default:
        return now - 30 * 24 * 60 * 60 * 1000;
    }
  }
}
