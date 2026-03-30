// ============================================================================
// Groq Provider - ArenaGD
// ============================================================================

import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
import {
  BaseAIProvider,
  type AIMessage,
  type AIResponse,
  type GenerateOptions,
  type StreamCallbacks,
} from "./base.provider";

const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_MAX_TOKENS = 1024;
const DEFAULT_TEMPERATURE = 0.7;

/**
 * Groq inference provider.
 *
 * Uses the official `groq-sdk` package and defaults to the
 * Llama 3.3 70B model which offers excellent throughput on Groq hardware.
 */
export class GroqProvider extends BaseAIProvider {
  readonly name = "groq";
  private client: Groq;
  private apiKey: string;

  constructor(apiKey: string) {
    super();
    this.apiKey = apiKey;
    this.client = new Groq({ apiKey });
  }

  /** @inheritdoc */
  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  /** @inheritdoc */
  async generateResponse(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<AIResponse> {
    const model = options?.model ?? DEFAULT_MODEL;
    const start = Date.now();

    try {
      const completion = await this.client.chat.completions.create({
        model,
        messages: this.toGroqMessages(messages),
        max_tokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
        temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
        top_p: options?.topP,
        stop: options?.stop,
        stream: false,
      });

      const choice = completion.choices[0];
      const content = choice?.message?.content ?? "";
      const usage = completion.usage;

      return {
        content,
        tokensUsed: {
          prompt: usage?.prompt_tokens ?? 0,
          completion: usage?.completion_tokens ?? 0,
          total: usage?.total_tokens ?? 0,
        },
        model: completion.model ?? model,
        provider: this.name,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      throw this.wrapError(error);
    }
  }

  /** @inheritdoc */
  async streamResponse(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void> {
    const model = options?.model ?? DEFAULT_MODEL;
    const start = Date.now();
    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    try {
      const stream = await this.client.chat.completions.create({
        model,
        messages: this.toGroqMessages(messages),
        max_tokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
        temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
        top_p: options?.topP,
        stop: options?.stop,
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          fullContent += delta;
          callbacks.onToken(delta);
        }

        // Groq streams usage in the final chunk
        if (chunk.x_groq?.usage) {
          promptTokens = chunk.x_groq.usage.prompt_tokens ?? 0;
          completionTokens = chunk.x_groq.usage.completion_tokens ?? 0;
        }
        if (chunk.usage) {
          promptTokens = chunk.usage.prompt_tokens ?? 0;
          completionTokens = chunk.usage.completion_tokens ?? 0;
        }
      }

      callbacks.onComplete({
        content: fullContent,
        tokensUsed: {
          prompt: promptTokens,
          completion: completionTokens,
          total: promptTokens + completionTokens,
        },
        model,
        provider: this.name,
        latencyMs: Date.now() - start,
      });
    } catch (error) {
      callbacks.onError(this.wrapError(error));
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /**
   * Convert our generic AIMessage format to Groq's expected param type.
   */
  private toGroqMessages(messages: AIMessage[]): ChatCompletionMessageParam[] {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
      ...(msg.name ? { name: msg.name } : {}),
    })) as ChatCompletionMessageParam[];
  }

  /**
   * Wrap unknown errors into a proper Error instance and add context
   * for rate-limit responses.
   */
  private wrapError(error: unknown): Error {
    if (error instanceof Error) {
      // Groq rate-limit errors carry a status of 429
      const statusCode = (error as Record<string, unknown>)["status"];
      if (statusCode === 429) {
        const wrapped = new Error(
          `[GroqProvider] Rate limited: ${error.message}`,
        );
        wrapped.name = "RateLimitError";
        return wrapped;
      }
      return new Error(`[GroqProvider] ${error.message}`);
    }
    return new Error(`[GroqProvider] Unknown error: ${String(error)}`);
  }
}
