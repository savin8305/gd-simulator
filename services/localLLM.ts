/**
 * Local LLM — runs SmolLM2-135M in the browser via transformers.js
 *
 * Model: onnx-community/SmolLM2-135M-Instruct-ONNX-GQA
 * - Has verified q4, q4f16 ONNX quantizations
 * - Tagged as transformers.js compatible
 * - ~70MB quantized download, cached after first load
 */

// ── Dynamic import (only loads when needed) ──
let _pipeline: any = null;
let _env: any = null;

async function loadTransformers() {
  if (_pipeline) return;
  const mod = await import('@huggingface/transformers');
  _pipeline = mod.pipeline;
  _env = mod.env;
  _env.allowLocalModels = false;
  // Use remote models from HuggingFace Hub
  _env.useBrowserCache = true;
}

// ── State ──
let generator: any = null;
let _isLoading = false;
let _loadError: string | null = null;
let _progress = 0;
let _statusText = '';
let _device: 'webgpu' | 'wasm' = 'wasm';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export function getModelStatus(): ModelStatus {
  if (_loadError) return 'error';
  if (generator) return 'ready';
  if (_isLoading) return 'loading';
  return 'idle';
}
export function getModelProgress() { return _progress; }
export function getModelStatusText() { return _statusText; }
export function getModelError() { return _loadError; }
export function getDeviceUsed() { return _device; }
export function isModelReady() { return generator !== null; }

// ── WebGPU check ──
async function hasWebGPU(): Promise<boolean> {
  try {
    const g = (navigator as any).gpu;
    if (!g) return false;
    return !!(await g.requestAdapter());
  } catch { return false; }
}

// ── The correct model ID (verified: has ONNX + transformers.js tag) ──
const MODEL = 'onnx-community/SmolLM2-135M-Instruct-ONNX-GQA';

// ── Load model ──
export async function loadModel(
  onProgress?: (progress: number, status: string) => void,
): Promise<void> {
  if (generator || _isLoading) return;
  _isLoading = true;
  _loadError = null;
  _progress = 0;
  _statusText = 'Loading AI library...';
  onProgress?.(0, _statusText);

  try {
    // Step 1: Import the library
    await loadTransformers();
    _statusText = 'Checking GPU support...';
    onProgress?.(3, _statusText);

    // Step 2: Detect device
    const gpu = await hasWebGPU();
    _device = gpu ? 'webgpu' : 'wasm';
    const dtype = gpu ? 'q4f16' : 'q4';
    _statusText = gpu ? 'GPU detected — downloading model...' : 'Downloading AI model (CPU mode)...';
    onProgress?.(5, _statusText);
    console.log(`[LocalLLM] Using device=${_device}, dtype=${dtype}, model=${MODEL}`);

    // Step 3: Create pipeline
    generator = await _pipeline('text-generation', MODEL, {
      dtype,
      device: _device,
      progress_callback: (info: any) => {
        if (info.status === 'progress' && info.progress != null) {
          _progress = Math.min(Math.round(info.progress), 99);
          _statusText = `Downloading... ${_progress}%`;
          onProgress?.(_progress, _statusText);
        } else if (info.status === 'initiate') {
          _statusText = `Fetching ${info.file || 'model'}...`;
          onProgress?.(_progress, _statusText);
        } else if (info.status === 'done' && info.file) {
          console.log(`[LocalLLM] Loaded: ${info.file}`);
        }
      },
    });

    _progress = 100;
    _statusText = `Ready (${_device.toUpperCase()})`;
    _loadError = null;
    onProgress?.(100, _statusText);
    console.log('[LocalLLM] Model ready!');

    // Step 4: Quick test generation to verify it works
    try {
      const test = await generator([{ role: 'user', content: 'Hi' }], {
        max_new_tokens: 5, do_sample: false, return_full_text: false,
      });
      console.log('[LocalLLM] Test output:', test?.[0]?.generated_text);
    } catch (testErr) {
      console.warn('[LocalLLM] Test generation warning:', testErr);
    }

  } catch (err: any) {
    console.error('[LocalLLM] LOAD FAILED:', err);
    _loadError = err?.message || 'Failed to load AI model';
    _statusText = `Error: ${_loadError}`;
    _progress = 0;
    generator = null;
    onProgress?.(-1, _statusText);
  } finally {
    _isLoading = false;
  }
}

// ── Generate text ──
export async function generateLocal(opts: {
  prompt: string;
  systemInstruction?: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  if (!generator) throw new Error('Local AI model not loaded. Please wait for download to finish.');

  const messages: { role: string; content: string }[] = [];
  if (opts.systemInstruction) {
    messages.push({ role: 'system', content: opts.systemInstruction });
  }
  messages.push({ role: 'user', content: opts.prompt });

  console.log('[LocalLLM] Generating response...');
  const startTime = Date.now();

  const output = await generator(messages, {
    max_new_tokens: opts.maxTokens || 200,
    temperature: opts.temperature ?? 0.7,
    do_sample: true,
    return_full_text: false,
  });

  const elapsed = Date.now() - startTime;
  console.log(`[LocalLLM] Generated in ${elapsed}ms`);

  // Parse output — transformers.js returns different formats
  if (Array.isArray(output) && output.length > 0) {
    const first = output[0];
    const text = first?.generated_text;

    if (typeof text === 'string') return text;
    if (Array.isArray(text) && text.length > 0) {
      // Chat format: array of messages
      const last = text[text.length - 1];
      if (typeof last === 'string') return last;
      if (last?.content) return last.content;
    }
  }

  console.warn('[LocalLLM] Unexpected output format:', output);
  return '';
}

// ── GD-specific generation ──
export async function generateDiscussionResponse(
  personaInstructions: string,
  history: { sender: string; text: string; isUser: boolean }[],
  difficulty: string,
  userName: string,
): Promise<string> {
  const recent = history.slice(-4).map(m => `${m.sender}: ${m.text}`).join('\n');

  return generateLocal({
    systemInstruction: 'You are a group discussion participant. Reply as ONE person only. Always start with [Name]: format. Keep response to 1-2 sentences.',
    prompt: `Discussion participants: ${personaInstructions}\n\n${recent ? `Conversation:\n${recent}\n\n` : ''}${history.length === 0 ? 'Make a short opening statement' : `${userName} just spoke. Reply briefly`} as ONE participant. Format: [Name]: your response`,
    maxTokens: 100,
    temperature: 0.8,
  });
}

export function unloadModel() {
  generator = null;
  _isLoading = false;
  _loadError = null;
  _progress = 0;
  _statusText = '';
}
