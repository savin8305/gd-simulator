/**
 * Discussion Engine — ALWAYS produces a response, never hangs.
 *
 * 1. Cloud API (Groq/Gemini/OpenAI) → <1s
 * 2. Local model (SmolLM2-135M) → 2-8s
 * 3. Smart fallback → instant, context-aware, never repetitive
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
  // Priority: Local LLM first (user wants their own AI), then cloud, then templates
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

async function generateCloudResponse(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  const recent = ctx.history.slice(-6).map(m => `${m.sender}: ${m.text}`).join('\n');
  const result = await generateText({
    prompt: `Group Discussion: "${ctx.topic}". Difficulty: ${ctx.difficulty}.\nParticipants:\n${ctx.personaInstructions}\n\nConversation:\n${recent || '(Starting)'}\n\n${ctx.history.length === 0 ? 'Make an opening statement' : `${ctx.userName} just spoke. Respond`} as ONE AI participant.\nFormat: [Name]: your response (2-3 sentences max)`,
    systemInstruction: 'Simulate ONE GD participant. Use [Name]: format. Short, relevant, engaging.',
  });
  return parseResponse(result, ctx);
}

async function generateLocalFallback(ctx: DiscussionContext): Promise<{ speaker: string; text: string }> {
  const r = await generateLocalResponse(ctx.personaInstructions, ctx.history, ctx.difficulty, ctx.userName);
  return parseResponse(r, ctx);
}

// ── Smart contextual fallback — uses the topic and last message to generate relevant responses ──

function generateSmartFallback(ctx: DiscussionContext): { speaker: string; text: string } {
  const lastUserMsg = [...ctx.history].reverse().find(m => m.isUser)?.text || '';
  const recentSpeakers = ctx.history.slice(-3).map(m => m.sender);

  // Choose persona that hasn't spoken recently
  const allPersonas = [
    { name: 'Ankit (Analytical)', style: 'analytical' },
    { name: 'Aria (Aggressive)', style: 'aggressive' },
    { name: 'Esha (Empathetic)', style: 'empathetic' },
    { name: 'Mohit (Pragmatic)', style: 'pragmatic' },
  ];

  const available = allPersonas.filter(p => !recentSpeakers.some(s => s.includes(p.name.split(' ')[0])));
  const persona = available.length > 0 ? available[Math.floor(Math.random() * available.length)] : allPersonas[Math.floor(Math.random() * allPersonas.length)];

  // Extract key words from user's last message or topic
  const source = lastUserMsg || ctx.topic;
  const keywords = source.toLowerCase().split(/\s+/).filter(w => w.length > 4).slice(0, 3);
  const topicRef = ctx.topic.length > 40 ? ctx.topic.slice(0, 40) + '...' : ctx.topic;

  // Response templates per persona style — uses topic and keywords for relevance
  const templates: Record<string, string[]> = {
    analytical: [
      `Looking at the data around ${topicRef}, the evidence suggests we need a more nuanced perspective. The key metrics we should consider are often overlooked in surface-level analysis.`,
      `If we examine this empirically, the research on ${keywords[0] || 'this topic'} shows a more complex picture than what's being presented. We should base our arguments on facts, not assumptions.`,
      `The statistics tell a different story. When we look at ${keywords[0] || 'the core issue'} through a quantitative lens, the conclusions aren't as straightforward as they might seem.`,
      `From a systems-thinking perspective, ${topicRef} involves multiple interconnected factors. Isolating just one variable gives us an incomplete picture.`,
      `Let me bring in some objectivity here. The peer-reviewed literature on ${keywords[0] || 'this subject'} actually supports a more balanced position than either extreme.`,
    ],
    aggressive: [
      `I fundamentally disagree with that take on ${topicRef}. That argument falls apart the moment you consider real-world implementation. We need to be more rigorous in our thinking.`,
      `That's a convenient position, but it ignores the elephant in the room. The real issue with ${keywords[0] || 'this'} is that nobody wants to address the structural problems.`,
      `With all due respect, that reasoning has serious flaws. If ${keywords[0] || 'this approach'} actually worked, we wouldn't be having this discussion in the first place.`,
      `No. That's exactly the kind of surface-level thinking that perpetuates the problem. ${topicRef} demands bold solutions, not cautious half-measures.`,
      `I've heard that argument before, and it never holds up under scrutiny. The reality of ${keywords[0] || 'this situation'} is far more complex and urgent than you're suggesting.`,
    ],
    empathetic: [
      `I hear what you're saying, and I think we need to consider how ${topicRef} affects everyday people. The human cost of getting this wrong is significant.`,
      `That's a valid perspective. But when we talk about ${keywords[0] || 'these issues'}, we sometimes forget the lived experiences of those most affected. Their voices matter too.`,
      `I appreciate your point, and I'd add that the social dimension of ${topicRef} often gets overshadowed by economic arguments. Real people's lives are at stake.`,
      `Both sides have merit here. What concerns me is the impact on vulnerable communities. When we discuss ${keywords[0] || 'this topic'}, we should center the people affected.`,
      `Understanding each other's perspectives is crucial. The emotional and psychological dimensions of ${topicRef} are just as important as the practical ones.`,
    ],
    pragmatic: [
      `Let me try to find common ground here. On ${topicRef}, I think the practical path forward combines elements from several perspectives we've heard.`,
      `Good points from everyone. But the real question is — what can we actually implement? Regarding ${keywords[0] || 'this issue'}, we need solutions that work in the real world, not just in theory.`,
      `I want to synthesize what's been said. There are clear trade-offs with ${topicRef}, and the most effective approach is likely a phased implementation.`,
      `The ideal and the practical are often different. For ${keywords[0] || 'this challenge'}, I'd suggest we focus on achievable first steps rather than perfect end-states.`,
      `Let me summarize the key tensions here around ${topicRef}. Both sides raise valid concerns. The path forward requires balancing these competing priorities.`,
    ],
  };

  const options = templates[persona.style] || templates.pragmatic;
  // Pick a response that we haven't used recently (based on simple hash)
  const usedTexts = ctx.history.filter(m => !m.isUser).map(m => m.text.slice(0, 20));
  const unused = options.filter(o => !usedTexts.some(u => o.startsWith(u.slice(0, 15))));
  const text = unused.length > 0 ? unused[Math.floor(Math.random() * unused.length)] : options[Math.floor(Math.random() * options.length)];

  return { speaker: persona.name, text };
}

function parseResponse(raw: string, ctx: DiscussionContext): { speaker: string; text: string } {
  const cleaned = raw.trim();
  if (!cleaned) return generateSmartFallback(ctx);

  const m1 = cleaned.match(/^\[([^\]]+)\]:\s*([\s\S]*)/);
  if (m1 && m1[2].trim()) return { speaker: m1[1].trim(), text: m1[2].trim() };

  const m2 = cleaned.match(/^([A-Z][a-z]+(?:\s*\([^)]*\))?)\s*:\s*([\s\S]*)/);
  if (m2 && m2[2].trim()) return { speaker: m2[1].trim(), text: m2[2].trim() };

  if (cleaned.length > 15) {
    const fb = generateSmartFallback(ctx);
    return { speaker: fb.speaker, text: cleaned };
  }

  return generateSmartFallback(ctx);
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
