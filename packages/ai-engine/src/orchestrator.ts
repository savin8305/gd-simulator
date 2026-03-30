// ============================================================================
// AI Orchestrator - ArenaGD
// ============================================================================
//
// The orchestrator manages multiple AI providers and routes requests using
// priority-based selection with automatic fallback, circuit breaking, and
// per-provider rate-limit awareness.
// ============================================================================

import type {
  BaseAIProvider,
  AIMessage,
  AIResponse,
  GenerateOptions,
  StreamCallbacks,
} from "./providers";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Per-provider configuration registered with the orchestrator.
 */
export interface ProviderConfig {
  /** Lower number = higher priority (1 is tried first). */
  priority: number;
  /** Whether this provider is eligible for selection. */
  enabled: boolean;
  /** Maximum requests per minute (0 = unlimited). */
  rateLimitPerMin: number;
}

/**
 * Runtime health and usage statistics for a single provider.
 */
export interface ProviderStats {
  name: string;
  enabled: boolean;
  priority: number;
  consecutiveFailures: number;
  circuitOpen: boolean;
  circuitOpensAt: number | null;
  requestsThisMinute: number;
  rateLimitPerMin: number;
  totalRequests: number;
  totalFailures: number;
}

/** Internal bookkeeping for circuit-breaker and rate-limiter state. */
interface ProviderState {
  provider: BaseAIProvider;
  config: ProviderConfig;
  consecutiveFailures: number;
  /** Timestamp (epoch ms) after which the circuit closes and the provider is retried. */
  circuitOpenUntil: number;
  /** Timestamps of requests within the current sliding window. */
  requestTimestamps: number[];
  totalRequests: number;
  totalFailures: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Number of consecutive failures before the circuit breaker opens. */
const CIRCUIT_BREAKER_THRESHOLD = 3;

/** Duration (ms) the circuit stays open after tripping. */
const CIRCUIT_BREAKER_COOLDOWN_MS = 60_000;

/** Sliding window size for rate-limit tracking. */
const RATE_LIMIT_WINDOW_MS = 60_000;

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

/**
 * Central orchestrator that routes AI requests across multiple providers.
 *
 * Features:
 *  - **Priority-based selection** - providers are tried in priority order.
 *  - **User preference** - the caller can request a specific provider via
 *    `GenerateOptions.preferredProvider`.
 *  - **Circuit breaker** - after {@link CIRCUIT_BREAKER_THRESHOLD} consecutive
 *    failures a provider is skipped for {@link CIRCUIT_BREAKER_COOLDOWN_MS}ms.
 *  - **Rate-limit awareness** - requests are not routed to providers that
 *    have exceeded their configured per-minute limit.
 *  - **Automatic fallback** - if the selected provider fails, the next
 *    eligible provider in the priority chain is tried.
 *
 * @example
 * ```ts
 * const orchestrator = new AIOrchestrator();
 * orchestrator.addProvider(groqProvider, { priority: 1, enabled: true, rateLimitPerMin: 30 });
 * orchestrator.addProvider(openAIProvider, { priority: 2, enabled: true, rateLimitPerMin: 60 });
 *
 * const response = await orchestrator.generateResponse(messages);
 * ```
 */
export class AIOrchestrator {
  private providers: Map<string, ProviderState> = new Map();

  // -------------------------------------------------------------------------
  // Provider management
  // -------------------------------------------------------------------------

  /**
   * Register a provider with the orchestrator.
   *
   * If a provider with the same `name` already exists it is replaced.
   *
   * @param provider - Concrete provider instance.
   * @param config   - Priority, rate-limit, and enabled settings.
   */
  addProvider(provider: BaseAIProvider, config: ProviderConfig): void {
    this.providers.set(provider.name, {
      provider,
      config,
      consecutiveFailures: 0,
      circuitOpenUntil: 0,
      requestTimestamps: [],
      totalRequests: 0,
      totalFailures: 0,
    });
  }

  /**
   * Remove a provider by name.
   *
   * @returns `true` if the provider existed and was removed.
   */
  removeProvider(name: string): boolean {
    return this.providers.delete(name);
  }

  /**
   * Enable or disable a provider at runtime.
   *
   * @param name    - Provider name.
   * @param enabled - New enabled state.
   */
  setProviderEnabled(name: string, enabled: boolean): void {
    const state = this.providers.get(name);
    if (state) {
      state.config.enabled = enabled;
    }
  }

  /**
   * Return a list of providers that are currently eligible to serve
   * requests (enabled, circuit closed, under rate limit).
   */
  getAvailableProviders(): string[] {
    const now = Date.now();
    return this.sortedStates()
      .filter((s) => this.isEligible(s, now))
      .map((s) => s.provider.name);
  }

  /**
   * Return runtime statistics for every registered provider.
   */
  getProviderStats(): ProviderStats[] {
    const now = Date.now();
    return Array.from(this.providers.values()).map((s) => ({
      name: s.provider.name,
      enabled: s.config.enabled,
      priority: s.config.priority,
      consecutiveFailures: s.consecutiveFailures,
      circuitOpen: s.circuitOpenUntil > now,
      circuitOpensAt:
        s.circuitOpenUntil > now ? s.circuitOpenUntil : null,
      requestsThisMinute: this.countRecentRequests(s, now),
      rateLimitPerMin: s.config.rateLimitPerMin,
      totalRequests: s.totalRequests,
      totalFailures: s.totalFailures,
    }));
  }

  // -------------------------------------------------------------------------
  // Generation
  // -------------------------------------------------------------------------

  /**
   * Generate a complete AI response with automatic provider fallback.
   *
   * The orchestrator tries providers in the following order:
   *  1. The caller's `preferredProvider` (if specified and eligible).
   *  2. All remaining providers sorted by ascending priority number.
   *
   * If every provider fails the error from the last attempt is thrown.
   *
   * @param messages - Conversation context.
   * @param options  - Per-call overrides (model, temperature, preferred provider, etc.)
   */
  async generateResponse(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<AIResponse> {
    const chain = this.buildProviderChain(options?.preferredProvider);

    if (chain.length === 0) {
      throw new Error(
        "[AIOrchestrator] No eligible providers available. " +
          "Check that at least one provider is enabled and healthy.",
      );
    }

    let lastError: Error | undefined;

    for (const state of chain) {
      try {
        this.recordRequest(state);
        const response = await state.provider.generateResponse(
          messages,
          options,
        );
        this.recordSuccess(state);
        return response;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.recordFailure(state);
        // Continue to next provider in the chain
      }
    }

    throw lastError ?? new Error("[AIOrchestrator] All providers failed.");
  }

  /**
   * Stream a response with automatic provider fallback.
   *
   * Because streaming is inherently connection-oriented, fallback only
   * kicks in if the provider fails **before** emitting any tokens. Once
   * the first token has been delivered the stream is committed and errors
   * are forwarded to `callbacks.onError`.
   *
   * @param messages  - Conversation context.
   * @param callbacks - Stream lifecycle handlers.
   * @param options   - Per-call overrides.
   */
  async streamResponse(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void> {
    const chain = this.buildProviderChain(options?.preferredProvider);

    if (chain.length === 0) {
      callbacks.onError(
        new Error(
          "[AIOrchestrator] No eligible providers available. " +
            "Check that at least one provider is enabled and healthy.",
        ),
      );
      return;
    }

    let lastError: Error | undefined;

    for (const state of chain) {
      let firstTokenReceived = false;

      try {
        this.recordRequest(state);

        await new Promise<void>((resolve, reject) => {
          state.provider
            .streamResponse(
              messages,
              {
                onToken: (token) => {
                  firstTokenReceived = true;
                  callbacks.onToken(token);
                },
                onComplete: (response) => {
                  this.recordSuccess(state);
                  callbacks.onComplete(response);
                  resolve();
                },
                onError: (error) => {
                  if (firstTokenReceived) {
                    // Already committed to this stream; surface the error directly
                    this.recordFailure(state);
                    callbacks.onError(error);
                    resolve();
                  } else {
                    reject(error);
                  }
                },
              },
              options,
            )
            .catch(reject);
        });

        // Successful stream - we are done
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.recordFailure(state);
        // Continue to next provider
      }
    }

    callbacks.onError(
      lastError ?? new Error("[AIOrchestrator] All providers failed."),
    );
  }

  // -------------------------------------------------------------------------
  // Internal helpers
  // -------------------------------------------------------------------------

  /**
   * Build an ordered list of provider states to try.
   *
   * If a `preferredProvider` is specified and eligible it comes first,
   * followed by all other eligible providers in priority order.
   */
  private buildProviderChain(preferredProvider?: string): ProviderState[] {
    const now = Date.now();
    const sorted = this.sortedStates().filter((s) => this.isEligible(s, now));

    if (!preferredProvider) {
      return sorted;
    }

    const preferred = sorted.find(
      (s) => s.provider.name === preferredProvider,
    );
    if (!preferred) {
      return sorted;
    }

    return [
      preferred,
      ...sorted.filter((s) => s.provider.name !== preferredProvider),
    ];
  }

  /**
   * Return all provider states sorted by ascending priority number.
   */
  private sortedStates(): ProviderState[] {
    return Array.from(this.providers.values()).sort(
      (a, b) => a.config.priority - b.config.priority,
    );
  }

  /**
   * Determine whether a provider is currently eligible to receive requests.
   *
   * A provider is ineligible if:
   *  - It is disabled.
   *  - Its circuit breaker is open.
   *  - It reports itself as unavailable.
   *  - It has exceeded its rate limit within the current sliding window.
   */
  private isEligible(state: ProviderState, now: number): boolean {
    if (!state.config.enabled) return false;
    if (state.circuitOpenUntil > now) return false;
    if (!state.provider.isAvailable()) return false;

    // Rate-limit check
    if (state.config.rateLimitPerMin > 0) {
      const recentCount = this.countRecentRequests(state, now);
      if (recentCount >= state.config.rateLimitPerMin) return false;
    }

    return true;
  }

  /**
   * Count how many requests were sent to this provider in the last 60 seconds.
   */
  private countRecentRequests(state: ProviderState, now: number): number {
    const cutoff = now - RATE_LIMIT_WINDOW_MS;
    return state.requestTimestamps.filter((ts) => ts > cutoff).length;
  }

  /**
   * Record that a request was dispatched to this provider.
   */
  private recordRequest(state: ProviderState): void {
    const now = Date.now();
    state.requestTimestamps.push(now);
    state.totalRequests++;

    // Prune old timestamps to prevent memory growth
    const cutoff = now - RATE_LIMIT_WINDOW_MS;
    state.requestTimestamps = state.requestTimestamps.filter(
      (ts) => ts > cutoff,
    );
  }

  /**
   * Record a successful response from this provider,
   * resetting its circuit-breaker failure counter.
   */
  private recordSuccess(state: ProviderState): void {
    state.consecutiveFailures = 0;
    state.circuitOpenUntil = 0;
  }

  /**
   * Record a failed request, potentially tripping the circuit breaker.
   */
  private recordFailure(state: ProviderState): void {
    state.consecutiveFailures++;
    state.totalFailures++;

    if (state.consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
      state.circuitOpenUntil = Date.now() + CIRCUIT_BREAKER_COOLDOWN_MS;
    }
  }
}
