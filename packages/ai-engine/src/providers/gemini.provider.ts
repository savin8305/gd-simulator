// ============================================================================
// Google Gemini Provider - ArenaGD
// ============================================================================

import { GoogleGenAI, type Content, type Part } from "@google/genai";
import {
  BaseAIProvider,
  type AIMessage,
  type AIResponse,
  type GenerateOptions,
  type StreamCallbacks,
} from "./base.provider";

const DEFAULT_MODEL = "gemini-2.0-flash";
const DEFAULT_MAX_TOKENS = 1024;
const DEFAULT_TEMPERATURE = 0.7;

/**
 * Google Gemini provider using the `@google/genai` SDK.
 *
 * Gemini uses a different message format (`Content[]` with `parts`) compared
 * to the OpenAI-style `{role, content}`. This provider transparently adapts
 * between the two formats.
 *
 * Key differences from OpenAI-style providers:
 *  - System instructions are passed separately (not as a message).
 *  - The role "assistant" maps to "model" in Gemini's vocabulary.
 *  - Token usage is reported via `response.usageMetadata`.
 */
export class GeminiProvider extends BaseAIProvider {
  readonly name = "gemini";
  private client: GoogleGenAI;
  private apiKey: string;

  constructor(apiKey: string) {
    super();
    this.apiKey = apiKey;
    this.client = new GoogleGenAI({ apiKey });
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
      const { systemInstruction, contents } =
        this.toGeminiFormat(messages);

      const response = await this.client.models.generateContent({
        model,
        contents,
        config: {
          maxOutputTokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
          topP: options?.topP,
          stopSequences: options?.stop,
          ...(systemInstruction
            ? { systemInstruction }
            : {}),
        },
      });

      const content = response.text ?? "";
      const usage = response.usageMetadata;

      return {
        content,
        tokensUsed: {
          prompt: usage?.promptTokenCount ?? 0,
          completion: usage?.candidatesTokenCount ?? 0,
          total: usage?.totalTokenCount ?? 0,
        },
        model,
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
      const { systemInstruction, contents } =
        this.toGeminiFormat(messages);

      const response = await this.client.models.generateContentStream({
        model,
        contents,
        config: {
          maxOutputTokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
          topP: options?.topP,
          stopSequences: options?.stop,
          ...(systemInstruction
            ? { systemInstruction }
            : {}),
        },
      });

      for await (const chunk of response) {
        const text = chunk.text;
        if (text) {
          fullContent += text;
          callbacks.onToken(text);
        }

        // Usage metadata may appear on any chunk; keep the latest values
        if (chunk.usageMetadata) {
          promptTokens = chunk.usageMetadata.promptTokenCount ?? promptTokens;
          completionTokens =
            chunk.usageMetadata.candidatesTokenCount ?? completionTokens;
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
  // Format Conversion
  // ---------------------------------------------------------------------------

  /**
   * Convert our generic `AIMessage[]` into Gemini's native format.
   *
   * - "system" messages are extracted and concatenated into a single
   *   `systemInstruction` string (Gemini treats system prompts separately).
   * - "user" messages keep the "user" role.
   * - "assistant" messages map to Gemini's "model" role.
   */
  private toGeminiFormat(messages: AIMessage[]): {
    systemInstruction: string | undefined;
    contents: Content[];
  } {
    const systemParts: string[] = [];
    const contents: Content[] = [];

    for (const msg of messages) {
      if (msg.role === "system") {
        systemParts.push(msg.content);
        continue;
      }

      const role: "user" | "model" = msg.role === "assistant" ? "model" : "user";
      const parts: Part[] = [{ text: msg.content }];
      contents.push({ role, parts });
    }

    // Gemini requires at least one content entry
    if (contents.length === 0) {
      contents.push({
        role: "user",
        parts: [{ text: systemParts.join("\n\n") || "Hello" }],
      });
      return { systemInstruction: undefined, contents };
    }

    return {
      systemInstruction:
        systemParts.length > 0 ? systemParts.join("\n\n") : undefined,
      contents,
    };
  }

  private wrapError(error: unknown): Error {
    if (error instanceof Error) {
      const statusCode = (error as Record<string, unknown>)["status"];
      if (statusCode === 429) {
        const wrapped = new Error(
          `[GeminiProvider] Rate limited: ${error.message}`,
        );
        wrapped.name = "RateLimitError";
        return wrapped;
      }
      return new Error(`[GeminiProvider] ${error.message}`);
    }
    return new Error(`[GeminiProvider] Unknown error: ${String(error)}`);
  }
}
