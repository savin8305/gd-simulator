// ============================================================================
// OpenAI-Compatible Provider - ArenaGD
// ============================================================================

import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import {
  BaseAIProvider,
  type AIMessage,
  type AIResponse,
  type GenerateOptions,
  type StreamCallbacks,
} from "./base.provider";

const DEFAULT_MODEL = "gpt-4o-mini";
const DEFAULT_MAX_TOKENS = 1024;
const DEFAULT_TEMPERATURE = 0.7;

export interface OpenAIProviderOptions {
  /** API key for authentication. */
  apiKey: string;
  /**
   * Optional base URL for OpenAI-compatible APIs
   * (e.g. Azure OpenAI, Together AI, local vLLM).
   */
  baseURL?: string;
  /** Override the default model. */
  defaultModel?: string;
  /** Human-readable provider name override (defaults to "openai"). */
  providerName?: string;
}

/**
 * Provider for OpenAI and any OpenAI-compatible inference API.
 *
 * Pass a custom `baseURL` to point at Azure, Together, Anyscale,
 * local vLLM, or any other endpoint that speaks the OpenAI chat-completions
 * protocol.
 */
export class OpenAIProvider extends BaseAIProvider {
  readonly name: string;
  private client: OpenAI;
  private apiKey: string;
  private defaultModel: string;

  constructor(options: OpenAIProviderOptions) {
    super();
    this.apiKey = options.apiKey;
    this.name = options.providerName ?? "openai";
    this.defaultModel = options.defaultModel ?? DEFAULT_MODEL;
    this.client = new OpenAI({
      apiKey: options.apiKey,
      ...(options.baseURL ? { baseURL: options.baseURL } : {}),
    });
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
    const model = options?.model ?? this.defaultModel;
    const start = Date.now();

    try {
      const completion = await this.client.chat.completions.create({
        model,
        messages: this.toOpenAIMessages(messages),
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
    const model = options?.model ?? this.defaultModel;
    const start = Date.now();
    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    try {
      const stream = await this.client.chat.completions.create({
        model,
        messages: this.toOpenAIMessages(messages),
        max_tokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
        temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
        top_p: options?.topP,
        stop: options?.stop,
        stream: true,
        stream_options: { include_usage: true },
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          fullContent += delta;
          callbacks.onToken(delta);
        }

        // OpenAI sends usage in the final chunk when stream_options.include_usage is true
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

  private toOpenAIMessages(
    messages: AIMessage[],
  ): ChatCompletionMessageParam[] {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
      ...(msg.name ? { name: msg.name } : {}),
    })) as ChatCompletionMessageParam[];
  }

  private wrapError(error: unknown): Error {
    if (error instanceof Error) {
      const statusCode = (error as Record<string, unknown>)["status"];
      if (statusCode === 429) {
        const wrapped = new Error(
          `[OpenAIProvider] Rate limited: ${error.message}`,
        );
        wrapped.name = "RateLimitError";
        return wrapped;
      }
      return new Error(`[OpenAIProvider] ${error.message}`);
    }
    return new Error(`[OpenAIProvider] Unknown error: ${String(error)}`);
  }
}
