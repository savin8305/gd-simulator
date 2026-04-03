/**
 * Unified AI Service — supports both local (in-browser) and cloud providers.
 *
 * Priority order:
 * 1. LOCAL — @huggingface/transformers running in-browser (no API key)
 * 2. GROQ  — free tier, fast inference
 * 3. GEMINI — free tier + Live Audio
 * 4. OPENAI — paid
 *
 * The local model is always available. Cloud providers are optional upgrades.
 */

import { GoogleGenAI } from '@google/genai';
import { AIProvider, UserApiKey } from '../types';
import { isModelReady, generateLocal } from './localLLM';

const KEY_STORAGE = 'arena_user_keys';

// ── Provider configs ──

const PROVIDER_CONFIG: Record<AIProvider, { baseUrl: string; defaultModel: string; evalModel: string }> = {
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    evalModel: 'llama-3.3-70b-versatile',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    evalModel: 'gpt-4o-mini',
  },
  gemini: {
    baseUrl: '',  // uses SDK
    defaultModel: 'gemini-2.5-flash',
    evalModel: 'gemini-2.5-pro',
  },
  claude: {
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-6',
    evalModel: 'claude-sonnet-4-6',
  },
};

// ── Key pool ──

export function getKeyPool(): UserApiKey[] {
  try {
    const stored = localStorage.getItem(KEY_STORAGE);
    if (!stored) return [];
    return JSON.parse(stored).filter((k: UserApiKey) => k.isActive);
  } catch {
    return [];
  }
}

export function getKeysForProvider(provider: AIProvider): UserApiKey[] {
  return getKeyPool().filter(k => k.provider === provider);
}

function pickKey(provider: AIProvider): string | null {
  const keys = getKeysForProvider(provider);
  if (keys.length === 0) return null;
  const defaultKey = keys.find(k => k.isDefault);
  if (defaultKey && Math.random() > 0.5) return defaultKey.key;
  return keys[Math.floor(Math.random() * keys.length)].key;
}

/** Returns the best available cloud provider that has keys configured */
export function getBestProvider(preferredOrder: AIProvider[] = ['groq', 'gemini', 'openai', 'claude']): AIProvider | null {
  for (const p of preferredOrder) {
    if (getKeysForProvider(p).length > 0) return p;
  }
  if (process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.NEXT_PUBLIC_API_KEY) return 'gemini';
  return null;
}

/** Check if local model is available */
export function isLocalAvailable(): boolean {
  return isModelReady();
}

/** Check if ANY provider (local or cloud) is available */
export function isAnyProviderAvailable(): boolean {
  return isLocalAvailable() || getBestProvider() !== null;
}

// ── Gemini client (for Live API — cloud only) ──

export function getGeminiClient(): GoogleGenAI {
  const key = pickKey('gemini') || process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.NEXT_PUBLIC_API_KEY || '';
  if (!key) throw new Error('No Gemini API key configured. Add one in API Keys page.');
  return new GoogleGenAI({ apiKey: key });
}

// ── OpenAI-compatible call (Groq / OpenAI) ──

async function callOpenAICompatible(
  provider: AIProvider,
  prompt: string,
  systemInstruction?: string,
  model?: string,
): Promise<string> {
  const key = pickKey(provider);
  if (!key) throw new Error(`No ${provider} API key configured. Add one in API Keys page.`);

  const config = PROVIDER_CONFIG[provider];
  const messages: { role: string; content: string }[] = [];
  if (systemInstruction) messages.push({ role: 'system', content: systemInstruction });
  messages.push({ role: 'user', content: prompt });

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({
      model: model || config.defaultModel,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `${provider} API error: ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ── Gemini text call ──

async function callGemini(prompt: string, systemInstruction?: string, model?: string): Promise<string> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: model || PROVIDER_CONFIG.gemini.defaultModel,
    contents: prompt,
    config: { systemInstruction, responseMimeType: 'application/json' },
  });
  return response.text || '';
}

// ── Claude (Anthropic) call ──

async function callClaude(
  prompt: string,
  systemInstruction?: string,
  model?: string,
): Promise<string> {
  const key = pickKey('claude');
  if (!key) throw new Error('No Claude API key configured. Add one in API Keys page.');

  const config = PROVIDER_CONFIG.claude;
  const messages: { role: string; content: string }[] = [
    { role: 'user', content: prompt },
  ];

  const body: any = {
    model: model || config.defaultModel,
    messages,
    max_tokens: 4096,
    temperature: 0.7,
  };
  if (systemInstruction) body.system = systemInstruction;

  const res = await fetch(`${config.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `Claude API error: ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json();
  return data.content?.[0]?.text || '';
}

// ── Retry logic ──

const parseRetryDelay = (msg: string): number => {
  const match = msg.match(/retry in ([\d.]+)s/i);
  return match ? parseFloat(match[1]) * 1000 : 2000;
};

async function withRetry<T>(fn: () => Promise<T>, retries = 3, onRetry?: (delay: number, attempt: number) => void): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err: any) {
      lastErr = err;
      const isRetryable = err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED') || err.message?.includes('quota') || err.message?.includes('rate_limit');
      if (isRetryable && i < retries - 1) {
        const delay = parseRetryDelay(err.message);
        onRetry?.(delay, i + 1);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// ── Public API ──

export interface GenerateOptions {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  /** Which provider to use. 'local' for in-browser, or a cloud provider. If not set, picks best available. */
  provider?: AIProvider | 'local';
  /** Use the eval (heavier) model for cloud providers */
  useEvalModel?: boolean;
  onRetry?: (delay: number, attempt: number) => void;
}

export async function generateText(opts: GenerateOptions): Promise<string> {
  // If 'local' is explicitly requested, or if no cloud provider and local is ready
  if ((opts.provider as string) === 'local' || (!opts.provider && isLocalAvailable() && !getBestProvider())) {
    if (isLocalAvailable()) {
      return generateLocal({
        prompt: opts.prompt,
        systemInstruction: opts.systemInstruction,
        maxTokens: opts.useEvalModel ? 800 : 1024,
        temperature: opts.useEvalModel ? 0.3 : 0.7,
      });
    }
    throw new Error('Local model not loaded yet. Please wait for model download to complete.');
  }

  // Use cloud provider
  const provider = (opts.provider && opts.provider !== 'local' ? opts.provider : getBestProvider()) || 'gemini';
  const config = PROVIDER_CONFIG[provider as AIProvider];
  const model = opts.model || (opts.useEvalModel ? config.evalModel : config.defaultModel);

  return withRetry(async () => {
    if (provider === 'gemini') {
      return callGemini(opts.prompt, opts.systemInstruction, model);
    }
    if (provider === 'claude') {
      return callClaude(opts.prompt, opts.systemInstruction, model);
    }
    return callOpenAICompatible(provider as AIProvider, opts.prompt, opts.systemInstruction, model);
  }, 3, opts.onRetry);
}

/** Get provider display info */
export const PROVIDER_INFO: Record<AIProvider, { label: string; description: string; freeNote: string }> = {
  groq: { label: 'Groq', description: 'Llama 3.3 70B — blazing fast inference', freeNote: 'Free tier available' },
  openai: { label: 'OpenAI', description: 'GPT-4o-mini — high quality', freeNote: 'Paid' },
  gemini: { label: 'Google Gemini', description: 'Gemini 2.5 Flash/Pro + Live Audio', freeNote: 'Free tier available' },
  claude: { label: 'Claude (Anthropic)', description: 'Claude Sonnet 4.6 — nuanced reasoning', freeNote: 'Paid' },
};

// Re-export Gemini audio utils for DiscussionView (cloud mode only)
export { decodeBase64Audio, decodeAudioData } from './geminiService';
