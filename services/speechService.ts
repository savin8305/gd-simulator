/**
 * Speech Service — uses built-in Web Speech API.
 * Zero dependencies. Works in all modern browsers.
 *
 * - SpeechRecognition: converts user voice → text
 * - SpeechSynthesis: converts AI text → voice
 */

// ── Types ──

export interface SpeechRecognitionConfig {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export interface SpeechVoiceConfig {
  name?: string;
  lang?: string;
  pitch?: number;    // 0-2, default 1
  rate?: number;     // 0.1-10, default 1
  volume?: number;   // 0-1, default 1
}

// ── SpeechRecognition wrapper ──

const getSpeechRecognitionAPI = () =>
  typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;

const SpeechRecognitionAPI = typeof window !== 'undefined'
  ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  : null;

export function isSpeechRecognitionSupported(): boolean {
  return !!SpeechRecognitionAPI;
}

let activeRecognition: any = null;

export function startListening(config: SpeechRecognitionConfig): boolean {
  if (!SpeechRecognitionAPI) {
    config.onError?.('Speech recognition not supported in this browser.');
    return false;
  }

  stopListening(); // Stop any existing session

  const recognition = new SpeechRecognitionAPI();
  recognition.lang = config.language || 'en-US';
  recognition.continuous = config.continuous ?? true;
  recognition.interimResults = config.interimResults ?? true;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalTranscript += result[0].transcript;
      } else {
        interimTranscript += result[0].transcript;
      }
    }

    if (finalTranscript) {
      config.onResult?.(finalTranscript.trim(), true);
    } else if (interimTranscript) {
      config.onResult?.(interimTranscript.trim(), false);
    }
  };

  recognition.onerror = (event: any) => {
    const errorMap: Record<string, string> = {
      'no-speech': 'No speech detected. Try speaking louder.',
      'audio-capture': 'No microphone found. Connect a mic and try again.',
      'not-allowed': 'Microphone access denied. Allow microphone permission.',
      'network': 'Network error during speech recognition.',
      'aborted': 'Speech recognition was aborted.',
    };
    const msg = errorMap[event.error] || `Speech error: ${event.error}`;
    // Don't report 'no-speech' or 'aborted' as they're expected
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      config.onError?.(msg);
    }
  };

  recognition.onend = () => {
    // Auto-restart if continuous mode and we're still supposed to be listening
    if (config.continuous && activeRecognition === recognition) {
      try {
        recognition.start();
      } catch (_) {
        config.onEnd?.();
      }
    } else {
      config.onEnd?.();
    }
  };

  try {
    recognition.start();
    activeRecognition = recognition;
    return true;
  } catch (err: any) {
    config.onError?.(`Failed to start recognition: ${err.message}`);
    return false;
  }
}

export function stopListening() {
  if (activeRecognition) {
    const ref = activeRecognition;
    activeRecognition = null; // Clear first to prevent auto-restart
    try { ref.stop(); } catch (_) {}
  }
}

export function isListening(): boolean {
  return activeRecognition !== null;
}

// ── SpeechSynthesis wrapper ──

export function isSpeechSynthesisSupported(): boolean {
  return 'speechSynthesis' in window;
}

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  return speechSynthesis.getVoices();
}

// Map AI persona names to different voice characteristics
const PERSONA_VOICE_MAP: Record<string, { gender: string; pitchMod: number; rateMod: number }> = {
  'Ankit': { gender: 'male', pitchMod: 0.9, rateMod: 0.95 },   // Calm, measured
  'Aria': { gender: 'female', pitchMod: 1.1, rateMod: 1.15 },   // Fast, intense
  'Esha': { gender: 'female', pitchMod: 1.05, rateMod: 0.9 },   // Warm, gentle
  'Mohit': { gender: 'male', pitchMod: 0.95, rateMod: 1.0 },    // Balanced, moderate
};

function findBestVoice(personaName?: string): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const englishVoices = voices.filter(v => v.lang.startsWith('en'));
  if (englishVoices.length === 0) return voices[0];

  if (personaName) {
    const persona = PERSONA_VOICE_MAP[personaName.split(' ')[0]];
    if (persona) {
      // Try to find a voice matching the gender preference
      const genderVoices = englishVoices.filter(v => {
        const name = v.name.toLowerCase();
        if (persona.gender === 'female') {
          return name.includes('female') || name.includes('woman') ||
            name.includes('zira') || name.includes('hazel') || name.includes('susan') ||
            name.includes('samantha') || name.includes('karen') || name.includes('moira') ||
            name.includes('tessa') || name.includes('fiona');
        }
        return name.includes('male') || name.includes('man') ||
          name.includes('david') || name.includes('mark') || name.includes('james') ||
          name.includes('daniel') || name.includes('george') || name.includes('alex');
      });
      if (genderVoices.length > 0) {
        // Pick different voices for different personas using index
        const personaIdx = Object.keys(PERSONA_VOICE_MAP).indexOf(personaName.split(' ')[0]);
        return genderVoices[personaIdx % genderVoices.length];
      }
    }
  }

  // Default: pick a natural-sounding English voice
  const preferred = englishVoices.find(v => v.name.includes('Natural') || v.name.includes('Google'));
  return preferred || englishVoices[0];
}

export function speak(
  text: string,
  personaName?: string,
  config?: SpeechVoiceConfig,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isSpeechSynthesisSupported()) {
      reject(new Error('Speech synthesis not supported'));
      return;
    }

    // Cancel any ongoing speech
    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    currentUtterance = utterance;

    // Find the best voice for this persona
    const voice = findBestVoice(personaName);
    if (voice) utterance.voice = voice;

    // Apply persona-specific modifiers
    const persona = personaName ? PERSONA_VOICE_MAP[personaName.split(' ')[0]] : null;
    utterance.pitch = (config?.pitch ?? 1) * (persona?.pitchMod ?? 1);
    utterance.rate = (config?.rate ?? 1) * (persona?.rateMod ?? 1);
    utterance.volume = config?.volume ?? 0.9;
    utterance.lang = config?.lang || 'en-US';

    utterance.onend = () => {
      currentUtterance = null;
      resolve();
    };

    utterance.onerror = (event) => {
      currentUtterance = null;
      if (event.error === 'canceled' || event.error === 'interrupted') {
        resolve(); // Not a real error
      } else {
        reject(new Error(`Speech error: ${event.error}`));
      }
    };

    speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking() {
  speechSynthesis.cancel();
  currentUtterance = null;
}

export function isSpeaking(): boolean {
  return speechSynthesis.speaking;
}

// ── Preload voices ──
// Voices load asynchronously in some browsers
export function preloadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    speechSynthesis.onvoiceschanged = () => {
      resolve(speechSynthesis.getVoices());
    };
    // Timeout after 3s
    setTimeout(() => resolve(speechSynthesis.getVoices()), 3000);
  });
}
