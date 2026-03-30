// ============================================================================
// Abstract Base AI Provider - ArenaGD
// ============================================================================

/**
 * A single message in the AI conversation context.
 */
export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
  /** Optional display name for multi-participant contexts */
  name?: string;
}

/**
 * Token usage breakdown returned with every AI response.
 */
export interface TokenUsage {
  prompt: number;
  completion: number;
  total: number;
}

/**
 * Structured response from any AI provider.
 */
export interface AIResponse {
  content: string;
  tokensUsed: TokenUsage;
  model: string;
  provider: string;
  latencyMs: number;
}

/**
 * Callbacks supplied to streaming endpoints so the caller
 * can react to tokens as they arrive.
 */
export interface StreamCallbacks {
  /** Called for every incremental token/chunk. */
  onToken: (token: string) => void;
  /** Called once when the stream finishes successfully. */
  onComplete: (response: AIResponse) => void;
  /** Called if the stream encounters an unrecoverable error. */
  onError: (error: Error) => void;
}

/**
 * Optional parameters that override provider defaults for a
 * single generation call.
 */
export interface GenerateOptions {
  /** Model identifier (e.g. "gpt-4o-mini", "llama-3.3-70b-versatile"). */
  model?: string;
  /** Maximum number of tokens in the completion. */
  maxTokens?: number;
  /** Sampling temperature (0-2). */
  temperature?: number;
  /** Nucleus sampling threshold (0-1). */
  topP?: number;
  /** Stop sequences that terminate generation. */
  stop?: string[];
  /** Preferred AI provider name (used by the orchestrator). */
  preferredProvider?: string;
}

/**
 * Abstract base class that every AI provider must extend.
 *
 * Implementing a new provider requires:
 *  1. Providing the `name` property.
 *  2. Implementing `generateResponse` for single-shot completions.
 *  3. Implementing `streamResponse` for token-by-token streaming.
 *  4. Implementing `isAvailable` to report runtime readiness.
 */
export abstract class BaseAIProvider {
  /** Unique, human-readable identifier for this provider (e.g. "groq"). */
  abstract readonly name: string;

  /**
   * Send a list of messages to the model and receive a complete response.
   *
   * @param messages - Ordered conversation context.
   * @param options  - Per-call overrides for model, temperature, etc.
   * @returns A structured AI response with content and usage metadata.
   */
  abstract generateResponse(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<AIResponse>;

  /**
   * Stream a response token-by-token.
   *
   * Implementations must invoke `callbacks.onToken` for every chunk,
   * `callbacks.onComplete` when done, or `callbacks.onError` on failure.
   *
   * @param messages  - Ordered conversation context.
   * @param callbacks - Event handlers for stream lifecycle.
   * @param options   - Per-call overrides for model, temperature, etc.
   */
  abstract streamResponse(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void>;

  /**
   * Check whether this provider can currently serve requests.
   *
   * Implementations should verify that required API keys are present
   * and any health-check endpoints respond.
   */
  abstract isAvailable(): boolean;
}
