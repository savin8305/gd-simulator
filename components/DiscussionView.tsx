'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Participant, GDMessage, VoiceName, DifficultyLevel } from '../types';
import { DIFFICULTY_CONFIGS } from '../constants';
import { generateResponse, generateMultiResponse, generateProactiveResponse, DiscussionContext } from '../services/discussionEngine';
import { getBestProvider } from '../services/aiService';
import { isModelReady, getModelStatus, getModelProgress } from '../services/localLLM';
import {
  startListening, stopListening, speak, stopSpeaking, isSpeaking,
  isSpeechRecognitionSupported, isSpeechSynthesisSupported, preloadVoices,
} from '../services/speechService';

export type EngineMode = 'local' | 'cloud';

interface DiscussionViewProps {
  topic: { title: string; context: string };
  user: { name: string; avatar: string };
  aiParticipants: Participant[];
  difficulty: DifficultyLevel;
  engineMode: EngineMode;
  onEnd: (history: GDMessage[], metrics: any) => void;
}

const DiscussionView: React.FC<DiscussionViewProps> = ({ topic, user, aiParticipants, difficulty, engineMode, onEnd }) => {
  const [messages, setMessages] = useState<GDMessage[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [thinkingParticipant, setThinkingParticipant] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [speakingWave, setSpeakingWave] = useState(false);

  const interruptionCountRef = useRef(0);
  const isLiveRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(0);
  const messagesRef = useRef<GDMessage[]>([]);
  const isThinkingRef = useRef(false);
  const isMutedRef = useRef(false);
  const proactiveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef(Date.now());
  const isProcessingRef = useRef(false);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { isThinkingRef.current = isAIThinking; }, [isAIThinking]);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

  const diffConfig = DIFFICULTY_CONFIGS[difficulty];

  useEffect(() => {
    if (autoScroll && scrollRef.current) scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, currentTranscript, autoScroll, isAIThinking]);

  useEffect(() => () => { stopSession(); if (timerRef.current) clearInterval(timerRef.current); }, []);

  useEffect(() => {
    if (isLive) {
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => setElapsedTime(Math.floor((Date.now() - startTimeRef.current) / 1000)), 1000);
    } else { if (timerRef.current) clearInterval(timerRef.current); }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isLive]);

  const fmt = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const personaInstructions = useMemo(() =>
    aiParticipants.map(p => `[${p.name}]: ${p.stance || p.description}`).join('\n'), [aiParticipants]);

  const makeCtx = useCallback((h: GDMessage[]): DiscussionContext => ({
    personaInstructions, history: h.map(m => ({ sender: m.sender, text: m.text, isUser: m.isUser })),
    difficulty, userName: user.name, topic: topic.title,
  }), [personaInstructions, difficulty, user.name, topic.title]);

  // ── Proactive AI conversation — AI participants jump in when user is silent ──
  const scheduleProactiveResponse = useCallback(() => {
    if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current);

    // Random interval: 8-18s based on difficulty
    const baseDelay = difficulty === 'EASY' ? 18000 : difficulty === 'HARD' ? 10000 : difficulty === 'EXTREME' ? 8000 : 14000;
    const jitter = Math.random() * 5000;
    const delay = baseDelay + jitter;

    proactiveTimerRef.current = setTimeout(async () => {
      if (!isLiveRef.current || isProcessingRef.current || isThinkingRef.current) {
        scheduleProactiveResponse();
        return;
      }

      // Only trigger if no activity for at least 6 seconds
      if (Date.now() - lastActivityRef.current < 6000) {
        scheduleProactiveResponse();
        return;
      }

      isProcessingRef.current = true;
      setIsAIThinking(true);

      // Pick a random participant name for the thinking indicator
      const randomP = aiParticipants[Math.floor(Math.random() * aiParticipants.length)];
      setThinkingParticipant(randomP.name);

      try {
        const result = await generateProactiveResponse(makeCtx(messagesRef.current));
        if (!isLiveRef.current) return;

        if (result?.text) {
          const msg: GDMessage = { sender: result.speaker, text: result.text, timestamp: Date.now(), isUser: false };
          setMessages(prev => [...prev, msg]);
          setActiveSpeaker(result.speaker);
          setSpeakingWave(true);
          lastActivityRef.current = Date.now();

          if (isSpeechSynthesisSupported()) {
            try { await speak(result.text, result.speaker); } catch (_) {}
          }

          setSpeakingWave(false);
          setActiveSpeaker(null);

          // Sometimes trigger a follow-up from another AI (30% chance)
          if (Math.random() < 0.3 && isLiveRef.current) {
            await new Promise(r => setTimeout(r, 1500 + Math.random() * 2000));
            if (!isLiveRef.current) return;

            const followUp = await generateProactiveResponse(makeCtx(messagesRef.current));
            if (followUp?.text && isLiveRef.current) {
              setMessages(prev => [...prev, { sender: followUp.speaker, text: followUp.text, timestamp: Date.now(), isUser: false }]);
              setActiveSpeaker(followUp.speaker);
              setSpeakingWave(true);
              if (isSpeechSynthesisSupported()) {
                try { await speak(followUp.text, followUp.speaker); } catch (_) {}
              }
              setSpeakingWave(false);
              setActiveSpeaker(null);
            }
          }
        }
      } catch (e) {
        console.warn('[Proactive] Failed:', e);
      } finally {
        setIsAIThinking(false);
        setThinkingParticipant(null);
        isProcessingRef.current = false;
        if (isLiveRef.current) scheduleProactiveResponse();
      }
    }, delay);
  }, [difficulty, aiParticipants, makeCtx]);

  // ── Handle user speech with multi-AI responses ──
  const handleUserSpeech = useCallback(async (transcript: string) => {
    if (!transcript.trim() || isThinkingRef.current || isProcessingRef.current) return;

    isProcessingRef.current = true;
    lastActivityRef.current = Date.now();

    const userMsg: GDMessage = { sender: user.name, text: transcript.trim(), timestamp: Date.now(), isUser: true };
    setMessages(prev => [...prev, userMsg]);
    setCurrentTranscript('');
    setActiveSpeaker(null);
    setIsAIThinking(true);

    // Check if user spoke while AI was speaking (interruption)
    if (isSpeaking()) {
      interruptionCountRef.current++;
      stopSpeaking();
    }

    try {
      stopListening();

      // Generate multi-response for real-time feel
      const responses = await generateMultiResponse(makeCtx([...messagesRef.current, userMsg]));

      if (!isLiveRef.current) return;

      // Play responses with natural staggered delays
      for (let i = 0; i < responses.length; i++) {
        const r = responses[i];
        if (!isLiveRef.current) break;

        // Wait for the delay (except first response)
        if (i > 0 && r.delay > 0) {
          setIsAIThinking(true);
          setThinkingParticipant(r.speaker);
          await new Promise(resolve => setTimeout(resolve, r.delay));
          if (!isLiveRef.current) break;
        }

        setIsAIThinking(false);
        setThinkingParticipant(null);

        // Add message and speak
        setMessages(prev => [...prev, { sender: r.speaker, text: r.text, timestamp: Date.now(), isUser: false }]);
        setActiveSpeaker(r.speaker);
        setSpeakingWave(true);
        lastActivityRef.current = Date.now();

        if (isSpeechSynthesisSupported()) {
          try { await speak(r.text, r.speaker); } catch (_) {}
        }

        setSpeakingWave(false);
        setActiveSpeaker(null);
      }
    } catch (e: any) {
      console.error('AI error:', e);
      setConnectionError(e.message);
    } finally {
      setIsAIThinking(false);
      setThinkingParticipant(null);
      isProcessingRef.current = false;
      if (isLiveRef.current) {
        beginListening();
        scheduleProactiveResponse();
      }
    }
  }, [user.name, makeCtx, scheduleProactiveResponse]);

  const beginListening = useCallback(() => {
    let pending = '';
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;
    startListening({
      continuous: true, interimResults: true,
      onResult: (t, isFinal) => {
        if (isMutedRef.current) return;
        setActiveSpeaker(user.name);
        setSpeakingWave(true);
        lastActivityRef.current = Date.now();

        if (isFinal) {
          pending += ' ' + t;
          setCurrentTranscript('');
          if (silenceTimer) clearTimeout(silenceTimer);
          // Faster silence detection — 800ms for snappier interaction
          silenceTimer = setTimeout(() => {
            const f = pending.trim();
            pending = '';
            setSpeakingWave(false);
            if (f) handleUserSpeech(f);
          }, 800);
        } else {
          setCurrentTranscript(pending + ' ' + t);
        }
      },
      onEnd: () => { setSpeakingWave(false); },
      onError: (e) => { if (!e.includes('No speech')) setConnectionError(e); },
    });
  }, [user.name, handleUserSpeech]);

  const startSession = useCallback(async () => {
    setIsConnecting(true); setConnectionError(null);
    if (!isSpeechRecognitionSupported()) {
      setConnectionError('Speech recognition not supported. Use Chrome or Edge.');
      setIsConnecting(false); return;
    }
    await preloadVoices();
    isLiveRef.current = true; setIsLive(true); setIsConnecting(false);
    lastActivityRef.current = Date.now();
    beginListening();

    // Opening statement
    setIsAIThinking(true);
    const openerName = aiParticipants[Math.floor(Math.random() * aiParticipants.length)].name;
    setThinkingParticipant(openerName);

    try {
      const result = await generateResponse(makeCtx([]));
      if (!isLiveRef.current) return;
      if (result?.text) {
        setMessages(prev => [...prev, { sender: result.speaker, text: result.text, timestamp: Date.now(), isUser: false }]);
        setActiveSpeaker(result.speaker);
        setSpeakingWave(true);
        if (isSpeechSynthesisSupported()) { try { await speak(result.text, result.speaker); } catch (_) {} }
        setSpeakingWave(false);
        setActiveSpeaker(null);
        lastActivityRef.current = Date.now();
      }
    } finally {
      setIsAIThinking(false);
      setThinkingParticipant(null);
    }

    // Start proactive AI conversation timer
    scheduleProactiveResponse();
  }, [beginListening, makeCtx, aiParticipants, scheduleProactiveResponse]);

  const stopSession = () => {
    isLiveRef.current = false;
    setIsLive(false);
    stopListening();
    stopSpeaking();
    if (proactiveTimerRef.current) {
      clearTimeout(proactiveTimerRef.current);
      proactiveTimerRef.current = null;
    }
  };

  const handleEnd = () => {
    onEnd(messages, { interruptionCount: interruptionCountRef.current, duration: elapsedTime });
    stopSession();
  };

  const allP = useMemo(() => [
    { id: 'user', name: user.name, avatar: user.avatar, isAI: false },
    ...aiParticipants.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, isAI: true })),
  ], [user, aiParticipants]);

  const getPos = (i: number) => {
    const a = (i / allP.length) * (2 * Math.PI) - Math.PI / 2;
    const rx = allP.length > 5 ? 38 : 36;
    const ry = allP.length > 5 ? 32 : 28;
    return { left: `${50 + rx * Math.cos(a)}%`, top: `${50 + ry * Math.sin(a)}%`, transform: 'translate(-50%,-50%)' };
  };

  // Show what AI engine will actually be used
  const modelStatus = getModelStatus();
  const modelProg = getModelProgress();
  const providerName = isModelReady() ? 'Local AI' : getBestProvider()?.toUpperCase() || (modelStatus === 'loading' ? `Loading ${modelProg}%` : 'Fallback');

  // Voice wave animation bars
  const WaveBars = () => (
    <div className="flex items-end gap-[2px] h-4">
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} className="w-[3px] bg-blue-500 rounded-full animate-pulse"
          style={{
            height: `${8 + Math.random() * 12}px`,
            animationDelay: `${i * 100}ms`,
            animationDuration: `${300 + Math.random() * 400}ms`,
          }} />
      ))}
    </div>
  );

  return (
    <div className="h-[calc(100vh-56px)] w-full flex bg-gray-50 relative overflow-hidden">
      {/* Arena */}
      <div className={`flex-1 relative flex items-center justify-center p-6 transition-all duration-300 ${sidebarOpen ? 'lg:pr-[420px]' : ''}`}>
        {/* HUD top-left */}
        <div className="absolute top-4 left-4 z-50 card-elevated rounded-xl p-4 w-64">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={`status-dot ${isLive ? 'status-online animate-pulse' : 'status-offline'}`} />
              <span className="text-xs font-medium text-gray-500">{isLive ? 'Live' : 'Ready'}</span>
            </div>
            <span className="text-xs font-semibold text-gray-900">{fmt(elapsedTime)}</span>
          </div>
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="chip text-[11px]">
              <i className={`fa-solid ${diffConfig.icon} text-[9px]`} />{diffConfig.label}
            </span>
            <span className="chip text-[11px]">
              <i className="fa-solid fa-bolt text-[9px]" />{providerName}
            </span>
            <span className="chip text-[11px]">
              <i className="fa-solid fa-users text-[9px]" />{allP.length} participants
            </span>
            {thinkingParticipant && (
              <span className="chip chip-filled text-[11px] animate-pulse">
                {thinkingParticipant.split(' ')[0]} thinking...
              </span>
            )}
          </div>
          <div className="flex gap-4 text-center">
            <div><div className="text-lg font-bold text-gray-900">{messages.filter(m => m.isUser).length}</div><div className="text-[10px] text-gray-400">Your Turns</div></div>
            <div><div className="text-lg font-bold text-gray-900">{messages.filter(m => !m.isUser).length}</div><div className="text-[10px] text-gray-400">AI Turns</div></div>
            <div><div className="text-lg font-bold text-gray-900">{interruptionCountRef.current}</div><div className="text-[10px] text-gray-400">Interrupts</div></div>
          </div>
        </div>

        {/* Topic badge top-right */}
        <div className="absolute top-4 right-4 z-50 card-elevated rounded-lg px-4 py-2 max-w-[240px] hidden lg:block">
          <p className="text-[10px] text-gray-400 mb-0.5">Topic</p>
          <p className="text-xs font-medium text-gray-700 truncate">{topic.title}</p>
        </div>

        {/* Arena circle */}
        <div className="relative w-full h-full max-w-5xl max-h-[700px]">
          {/* Center */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-gray-200 bg-white/60 backdrop-blur flex items-center justify-center">
            {!isLive && !isConnecting ? (
              <div className="flex flex-col items-center gap-4">
                <button onClick={startSession}
                  className="w-28 h-28 bg-blue-600 text-white rounded-full flex flex-col items-center justify-center gap-2 shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all active:scale-95 group">
                  <i className="fa-solid fa-microphone text-2xl group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold">Start GD</span>
                </button>
                {connectionError && (
                  <div className="max-w-[300px] p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-xs text-red-700">{connectionError}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                {/* Live discussion indicator */}
                {speakingWave && activeSpeaker ? (
                  <>
                    <WaveBars />
                    <p className="text-sm font-medium text-blue-600">{activeSpeaker.split(' ')[0]} speaking</p>
                  </>
                ) : isAIThinking ? (
                  <>
                    <div className="w-10 h-10 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                    <p className="text-sm text-gray-400">
                      {thinkingParticipant ? `${thinkingParticipant.split(' ')[0]} thinking...` : 'AI responding...'}
                    </p>
                  </>
                ) : isConnecting ? (
                  <>
                    <div className="w-10 h-10 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
                    <p className="text-sm text-gray-400">Connecting...</p>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <div className="w-6 h-6 rounded-full bg-green-500 animate-pulse" />
                      <div className="absolute inset-0 w-6 h-6 rounded-full bg-green-400 animate-ping opacity-50" />
                    </div>
                    <p className="text-sm text-green-600 font-medium">Listening...</p>
                    <p className="text-[10px] text-gray-400">Speak to join the discussion</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Participants */}
          {allP.map((p, i) => {
            const isSpeaking = activeSpeaker?.toLowerCase().includes(p.name.split(' ')[0].toLowerCase());
            const isThinking = thinkingParticipant?.toLowerCase().includes(p.name.split(' ')[0].toLowerCase());
            return (
              <div key={p.id} style={getPos(i)} className="absolute transition-all duration-300">
                <div className="flex flex-col items-center">
                  <div className={`relative transition-all duration-200 ${isSpeaking ? 'scale-110 z-50' : isThinking ? 'scale-105 z-40' : ''}`}>
                    {/* Speaking ring */}
                    {isSpeaking && <div className="absolute -inset-2 rounded-full bg-blue-100 animate-pulse-ring" />}
                    {/* Thinking ring */}
                    {isThinking && !isSpeaking && <div className="absolute -inset-2 rounded-full border-2 border-dashed border-yellow-400 animate-spin" style={{ animationDuration: '3s' }} />}

                    <div className={`w-16 h-16 lg:w-20 lg:h-20 rounded-full border-2 overflow-hidden transition-all bg-white ${
                      isSpeaking ? 'border-blue-500 shadow-lg shadow-blue-100' :
                      isThinking ? 'border-yellow-400 shadow-md shadow-yellow-50' :
                      'border-gray-200'
                    } ${activeSpeaker && !isSpeaking && !isThinking ? 'opacity-40 grayscale' : ''}`}>
                      <img src={p.avatar} crossOrigin="anonymous" className="w-full h-full rounded-full object-cover" alt={p.name} />
                    </div>

                    {/* Status badge */}
                    {isSpeaking && (
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-blue-600 rounded text-[9px] font-semibold text-white whitespace-nowrap flex items-center gap-1">
                        <div className="flex gap-[1px]">
                          {[0,1,2].map(j => <div key={j} className="w-[2px] h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: `${j * 150}ms` }} />)}
                        </div>
                        Speaking
                      </div>
                    )}
                    {isThinking && !isSpeaking && (
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-yellow-500 rounded text-[9px] font-semibold text-white whitespace-nowrap animate-pulse">
                        Typing...
                      </div>
                    )}
                  </div>
                  <p className={`mt-2 text-xs font-medium ${
                    isSpeaking ? 'text-blue-600' : isThinking ? 'text-yellow-600' : 'text-gray-500'
                  }`}>{p.name.split(' ')[0]}</p>
                  {p.isAI && (
                    <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded mt-0.5">AI</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Controls */}
        {isLive && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 card-elevated rounded-full px-5 py-3 z-50">
            <button onClick={() => { setIsMuted(!isMuted); if (!isMuted) stopSpeaking(); }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                isMuted ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              <i className={`fa-solid ${isMuted ? 'fa-microphone-slash' : 'fa-microphone'} text-sm`} />
            </button>
            <button onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                sidebarOpen ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              <i className="fa-solid fa-comments text-sm" />
            </button>
            <div className="h-6 w-px bg-gray-200" />
            <button onClick={handleEnd}
              className="px-5 py-2 bg-red-50 text-red-600 rounded-full text-sm font-semibold hover:bg-red-100 transition-colors">
              End Discussion
            </button>
          </div>
        )}
      </div>

      {/* Transcript sidebar */}
      <div className={`fixed inset-y-0 right-0 lg:absolute flex flex-col bg-white border-l border-gray-200 z-[80] transition-all duration-300 ${
        sidebarOpen ? 'w-[420px]' : 'w-0 translate-x-full'
      }`}>
        <div className="p-5 border-b border-gray-100 flex items-center justify-between min-w-[420px]">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Live Transcript</h3>
            <div className="flex items-center gap-2 mt-1">
              <button onClick={() => setAutoScroll(!autoScroll)}
                className={`text-[11px] px-2 py-0.5 rounded ${autoScroll ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-400'}`}>
                Auto-scroll {autoScroll ? 'on' : 'off'}
              </button>
              {isLive && (
                <span className="text-[11px] text-green-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />Live
                </span>
              )}
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200">
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-3 min-w-[420px]">
          {messages.length === 0 && !currentTranscript && !isAIThinking && (
            <div className="flex flex-col items-center justify-center h-full opacity-50">
              <i className="fa-regular fa-comments text-2xl text-gray-300 mb-3" />
              <p className="text-sm text-gray-400">Discussion starts when you click Start GD.</p>
            </div>
          )}

          {messages.map((m, i) => {
            const prevMsg = i > 0 ? messages[i - 1] : null;
            const sameSender = prevMsg?.sender === m.sender;
            return (
              <div key={i} className={`flex flex-col ${m.isUser ? 'items-end' : 'items-start'} ${sameSender ? 'mt-1' : 'mt-3'} animate-fade-up`}>
                {!sameSender && (
                  <span className={`text-[11px] font-medium mb-1 ${m.isUser ? 'text-blue-600' : 'text-gray-400'}`}>
                    {m.sender}
                  </span>
                )}
                <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed max-w-[85%] ${
                  m.isUser ? 'bg-blue-600 text-white rounded-br-md' : 'bg-gray-100 text-gray-800 rounded-bl-md'
                }`}>{m.text}</div>
              </div>
            );
          })}

          {currentTranscript && (
            <div className="flex flex-col items-end animate-fade-up">
              <div className="flex items-center gap-1.5 mb-1">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
                <span className="text-[11px] text-blue-500">{user.name}...</span>
              </div>
              <div className="px-4 py-2.5 bg-blue-50 border border-blue-100 rounded-2xl rounded-br-md text-sm text-blue-700 italic max-w-[85%]">
                {currentTranscript}
              </div>
            </div>
          )}

          {isAIThinking && (
            <div className="flex flex-col items-start animate-fade-up">
              <span className="text-[11px] text-gray-400 mb-1">
                {thinkingParticipant || 'AI'}
              </span>
              <div className="px-4 py-3 bg-gray-50 rounded-2xl rounded-bl-md">
                <div className="flex gap-1.5">
                  {[0, 150, 300].map(d => <div key={d} className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiscussionView;
