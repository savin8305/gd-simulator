/**
 * Discussion Engine — Real-time group discussion with multiple AI participants.
 *
 * 1. Cloud API (Groq/Gemini/OpenAI/Claude) → <1s
 * 2. Local model (SmolLM2-135M) → 2-8s
 * 3. Smart fallback → instant, context-aware, never repetitive
 *
 * Supports:
 * - Single response (one AI at a time)
 * - Multi-response (1-3 AIs respond in sequence for real-time feel)
 * - Proactive responses (AI speaks without user prompting)
 */

import { generateText, getBestProvider } from './aiService';
import { isModelReady, generateDiscussionResponse as generateLocalResponse } from './localLLM';

export interface DiscussionContext {
  personaInstructions: string;
  history: { sender: string; text: string; isUser: boolean }[];
  difficulty: string;
  userName: string;
  topic: string;
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    p.then(v => { clearTimeout(t); resolve(v); }).catch(e => { clearTimeout(t); reject(e); });
  });
}

export async function generateResponse(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  if (isModelReady()) {
    try {
      console.log('[Engine] Using LOCAL LLM');
      return await withTimeout(generateLocalFallback(ctx), 20000, 'Local');
    } catch (e) { console.warn('[Engine] Local LLM failed:', e); }
  }

  const cloud = getBestProvider();
  if (cloud) {
    try {
      console.log('[Engine] Using CLOUD:', cloud);
      return await withTimeout(generateCloudResponse(ctx), 12000, 'Cloud');
    } catch (e) { console.warn('[Engine] Cloud failed:', e); }
  }

  console.log('[Engine] Using SMART FALLBACK');
  return generateSmartFallback(ctx);
}

/**
 * Generate multiple AI responses for a more realistic group discussion.
 * Returns 1-3 responses from different participants with suggested delays.
 */
export async function generateMultiResponse(
  ctx: DiscussionContext,
  maxResponses: number = 3,
): Promise<{ speaker: string; text: string; delay: number }[]> {
  const responses: { speaker: string; text: string; delay: number }[] = [];

  // First response — fast
  const first = await generateResponse(ctx);
  if (first) {
    responses.push({ ...first, delay: 0 });
  }

  // Determine how many follow-ups (based on difficulty and randomness)
  const diffMultiplier = ctx.difficulty === 'EASY' ? 0.3 : ctx.difficulty === 'HARD' ? 0.7 : ctx.difficulty === 'EXTREME' ? 0.9 : 0.5;
  const followUpCount = Math.min(
    maxResponses - 1,
    Math.floor(Math.random() * 2 + diffMultiplier), // 0-2 follow-ups
  );

  for (let i = 0; i < followUpCount; i++) {
    const updatedCtx = {
      ...ctx,
      history: [
        ...ctx.history,
        ...responses.map(r => ({ sender: r.speaker, text: r.text, isUser: false })),
      ],
    };

    try {
      const cloud = getBestProvider();
      let result: { speaker: string; text: string } | null = null;

      if (cloud) {
        result = await withTimeout(generateCloudFollowUp(updatedCtx, responses.map(r => r.speaker)), 8000, 'FollowUp');
      }
      if (!result) {
        result = generateSmartFallback(updatedCtx, responses.map(r => r.speaker));
      }

      // Natural delay between responses (1.5s - 4s)
      const delay = 1500 + Math.random() * 2500;
      responses.push({ ...result, delay });
    } catch (e) {
      console.warn('[Engine] Follow-up failed:', e);
      // Use smart fallback for follow-ups
      const fb = generateSmartFallback(updatedCtx, responses.map(r => r.speaker));
      responses.push({ ...fb, delay: 2000 + Math.random() * 2000 });
    }
  }

  return responses;
}

/**
 * Generate a proactive AI response (when no user has spoken for a while).
 * AI participants continue the discussion among themselves.
 */
export async function generateProactiveResponse(ctx: DiscussionContext): Promise<{ speaker: string; text: string } | null> {
  const cloud = getBestProvider();
  if (cloud) {
    try {
      return await withTimeout(generateCloudProactive(ctx), 8000, 'Proactive');
    } catch (e) { console.warn('[Engine] Proactive cloud failed:', e); }
  }

  if (isModelReady()) {
    try {
      return await withTimeout(generateLocalFallback(ctx), 15000, 'ProactiveLocal');
    } catch (e) { console.warn('[Engine] Proactive local failed:', e); }
  }

  return generateSmartFallback(ctx);
}

async function generateCloudResponse(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  const recent = ctx.history.slice(-6).map(m => `${m.sender}: ${m.text}`).join('\n');
  const result = await generateText({
    prompt: `Group Discussion: "${ctx.topic}". Difficulty: ${ctx.difficulty}.\nParticipants:\n${ctx.personaInstructions}\n\nConversation:\n${recent || '(Starting)'}\n\n${ctx.history.length === 0 ? 'Make an opening statement' : `${ctx.userName} just spoke. Respond`} as ONE AI participant.\nFormat: [Name]: your response (2-3 sentences max, be concise and natural)`,
    systemInstruction: 'Simulate ONE GD participant. Use [Name]: format. Keep responses SHORT (2-3 sentences), natural, and conversational like a real group discussion. No long monologues.',
  });
  return parseResponse(result, ctx);
}

async function generateCloudFollowUp(
  ctx: DiscussionContext,
  excludeSpeakers: string[],
): Promise<{ speaker: string; text: string }> {
  const recent = ctx.history.slice(-8).map(m => `${m.sender}: ${m.text}`).join('\n');
  const excluded = excludeSpeakers.map(s => s.split(' ')[0]).join(', ');

  const result = await generateText({
    prompt: `Group Discussion: "${ctx.topic}". Difficulty: ${ctx.difficulty}.\nParticipants:\n${ctx.personaInstructions}\n\nConversation:\n${recent}\n\nRespond as a DIFFERENT participant (NOT ${excluded}). React to what was just said — agree, disagree, or build on it.\nFormat: [Name]: your response (1-2 sentences, quick and natural)`,
    systemInstruction: `Simulate ONE GD participant who is NOT ${excluded}. Use [Name]: format. Very short (1-2 sentences), reactive, natural. Like a real group discussion where people jump in quickly.`,
  });
  return parseResponse(result, ctx, excludeSpeakers);
}

async function generateCloudProactive(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  const recent = ctx.history.slice(-6).map(m => `${m.sender}: ${m.text}`).join('\n');
  const recentSpeakers = ctx.history.slice(-2).map(m => m.sender.split(' ')[0]).join(', ');

  const result = await generateText({
    prompt: `Group Discussion: "${ctx.topic}". Difficulty: ${ctx.difficulty}.\nParticipants:\n${ctx.personaInstructions}\n\nConversation so far:\n${recent}\n\nThere's a pause in the discussion. A participant (NOT ${recentSpeakers}) jumps in to continue the conversation — either introducing a new angle, challenging a previous point, or asking a thought-provoking question.\nFormat: [Name]: your response (1-2 sentences, natural and engaging)`,
    systemInstruction: `Simulate ONE GD participant continuing a discussion during a natural pause. NOT ${recentSpeakers}. Use [Name]: format. Short (1-2 sentences), engaging, moves the discussion forward.`,
  });
  return parseResponse(result, ctx);
}

async function generateLocalFallback(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  const r = await generateLocalResponse(ctx.personaInstructions, ctx.history, ctx.difficulty, ctx.userName);
  return parseResponse(r, ctx);
}

// ── Smart contextual fallback ──

function generateSmartFallback(ctx: DiscussionContext, excludeSpeakers: string[] = []): { speaker: string; text: string } {
  const lastUserMsg = [...ctx.history].reverse().find(m => m.isUser)?.text || '';
  const recentSpeakers = [
    ...ctx.history.slice(-3).map(m => m.sender),
    ...excludeSpeakers,
  ];

  const allPersonas = [
    { name: 'Ankit (Analytical)', style: 'analytical' },
    { name: 'Aria (Aggressive)', style: 'aggressive' },
    { name: 'Esha (Empathetic)', style: 'empathetic' },
    { name: 'Mohit (Pragmatic)', style: 'pragmatic' },
  ];

  const available = allPersonas.filter(p => !recentSpeakers.some(s => s.includes(p.name.split(' ')[0])));
  const persona = available.length > 0 ? available[Math.floor(Math.random() * available.length)] : allPersonas[Math.floor(Math.random() * allPersonas.length)];

  const source = lastUserMsg || ctx.topic;
  const keywords = source.toLowerCase().split(/\s+/).filter(w => w.length > 4).slice(0, 3);
  const topicRef = ctx.topic.length > 40 ? ctx.topic.slice(0, 40) + '...' : ctx.topic;

  const templates: Record<string, string[]> = {
    analytical: [
      `The data on ${topicRef} suggests we need a more nuanced view. Key metrics are often overlooked.`,
      `If we look empirically at ${keywords[0] || 'this topic'}, the picture is more complex. Let's stick to facts.`,
      `The statistics tell a different story about ${keywords[0] || 'the core issue'}. Not as straightforward.`,
      `From a systems perspective, ${topicRef} has multiple interconnected factors we're missing.`,
      `The research on ${keywords[0] || 'this'} supports a more balanced position than either extreme.`,
    ],
    aggressive: [
      `I disagree. That argument on ${topicRef} falls apart in the real world.`,
      `That ignores the elephant in the room about ${keywords[0] || 'this'}. Nobody wants to address the structural issues.`,
      `That reasoning has serious flaws. If ${keywords[0] || 'this'} worked, we wouldn't be debating it.`,
      `That's surface-level thinking. ${topicRef} demands bold solutions, not half-measures.`,
      `I've heard that before and it never holds up. ${keywords[0] || 'This'} is far more urgent than you're suggesting.`,
    ],
    empathetic: [
      `I hear you, but how does ${topicRef} affect everyday people? The human cost matters.`,
      `Valid point, but we forget the lived experiences of those most affected by ${keywords[0] || 'these issues'}.`,
      `The social dimension of ${topicRef} gets overshadowed by economic arguments. Real lives are at stake.`,
      `Both sides have merit. But what about vulnerable communities when we discuss ${keywords[0] || 'this'}?`,
      `Understanding each other matters. The emotional dimensions of ${topicRef} are equally important.`,
    ],
    pragmatic: [
      `Let me find common ground. On ${topicRef}, the practical path combines several perspectives.`,
      `Good points, but what can we implement? For ${keywords[0] || 'this'}, we need real-world solutions.`,
      `Let me synthesize — ${topicRef} has clear trade-offs. A phased approach might work best.`,
      `The ideal and practical differ. For ${keywords[0] || 'this'}, let's focus on achievable first steps.`,
      `Let me summarize the tensions around ${topicRef}. Both sides raise valid concerns.`,
    ],
  };

  const options = templates[persona.style] || templates.pragmatic;
  const usedTexts = ctx.history.filter(m => !m.isUser).map(m => m.text.slice(0, 20));
  const unused = options.filter(o => !usedTexts.some(u => o.startsWith(u.slice(0, 15))));
  const text = unused.length > 0 ? unused[Math.floor(Math.random() * unused.length)] : options[Math.floor(Math.random() * options.length)];

  return { speaker: persona.name, text };
}

function parseResponse(raw: string, ctx: DiscussionContext, excludeSpeakers: string[] = []): { speaker: string; text: string } {
  const cleaned = raw.trim();
  if (!cleaned) return generateSmartFallback(ctx, excludeSpeakers);

  const m1 = cleaned.match(/^\[([^\]]+)\]:\s*([\s\S]*)/);
  if (m1 && m1[2].trim()) {
    const result = { speaker: m1[1].trim(), text: m1[2].trim() };
    if (excludeSpeakers.some(s => result.speaker.includes(s.split(' ')[0]))) {
      return generateSmartFallback(ctx, excludeSpeakers);
    }
    return result;
  }

  const m2 = cleaned.match(/^([A-Z][a-z]+(?:\s*\([^)]*\))?)\s*:\s*([\s\S]*)/);
  if (m2 && m2[2].trim()) {
    const result = { speaker: m2[1].trim(), text: m2[2].trim() };
    if (excludeSpeakers.some(s => result.speaker.includes(s.split(' ')[0]))) {
      return generateSmartFallback(ctx, excludeSpeakers);
    }
    return result;
  }

  if (cleaned.length > 15) {
    const fb = generateSmartFallback(ctx, excludeSpeakers);
    return { speaker: fb.speaker, text: cleaned };
  }

  return generateSmartFallback(ctx, excludeSpeakers);
}

export async function generateEvaluation(
  userName: string, topic: string, context: string, difficulty: string,
  history: { sender: string; text: string; isUser: boolean }[],
  wordCount: number, turnCount: number, interruptions: number,
): Promise<string> {
  const transcript = history.slice(-20).map(m => `${m.sender}: ${m.text}`).join('\n');

  const prompt = `Evaluate "${userName}" in a GD on "${topic}". Context: ${context}. Difficulty: ${difficulty}.\nWords: ${wordCount}. Turns: ${turnCount}. Interruptions: ${interruptions}.\n\nTRANSCRIPT:\n${transcript}\n\nRespond ONLY with JSON (scores 0-10):\n{"overallSummary":"...","sentimentAnalysis":{"tone":"...","emotionalStability":7,"dominantSentiment":"...","sentimentOverTime":[{"turn":1,"sentiment":"...","score":7}]},"scores":{"contentLogic":7,"communicationSkills":7,"confidenceAssertiveness":7,"listeningResponse":7,"leadershipPotential":6},"strengths":["..."],"weaknesses":["..."],"missedOpportunities":["..."],"sampleResponses":["..."],"executiveVerdict":"..."}`;

  try {
    const result = await withTimeout(
      generateText({ prompt, systemInstruction: 'Expert GD evaluator. ONLY valid JSON.', useEvalModel: true }), 20000, 'Eval',
    );
    JSON.parse(result);
    return result;
  } catch {
    const avgW = wordCount / Math.max(turnCount, 1);
    const bs = Math.min(8, Math.max(4, Math.round(5 + (turnCount / 3) + (avgW > 20 ? 1 : 0) - (interruptions > 3 ? 1 : 0))));
    return JSON.stringify({
      overallSummary: `${userName} participated in a ${difficulty.toLowerCase()} discussion on "${topic}" with ${turnCount} turns and ${wordCount} words.`,
      sentimentAnalysis: { tone: 'engaged', emotionalStability: bs, dominantSentiment: 'analytical', sentimentOverTime: [{ turn: 1, sentiment: 'positive', score: bs }] },
      scores: { contentLogic: bs, communicationSkills: bs, confidenceAssertiveness: Math.max(3, bs - 1), listeningResponse: bs, leadershipPotential: Math.max(3, bs - 1) },
      strengths: ['Active participation in the discussion', 'Engaged with the topic consistently'],
      weaknesses: ['Could provide more structured arguments', 'More concrete examples would strengthen points'],
      missedOpportunities: ['Could reference specific data or case studies'],
      sampleResponses: ['Opening with a clear thesis statement would create a stronger foundation'],
      executiveVerdict: `${userName} showed ${turnCount > 5 ? 'strong' : 'moderate'} engagement with a score of ${bs}/10.`,
    });
  }
}
