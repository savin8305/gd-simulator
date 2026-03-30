import type { AppServer, AppSocket } from '../index';
import { prisma } from '@arenagd/db';
import * as sessionService from '../../services/session.service';
import { incrementUsage, checkUsageLimit } from '../../services/subscription.service';
import type { AIMessage, StreamCallbacks } from '@arenagd/ai-engine/src/providers/base.provider';
import type { Message, MessageMetadata } from '@arenagd/shared';

/**
 * Reference to the AI orchestrator set during server initialization.
 * The orchestrator is injected via `setAIOrchestrator` so that this
 * handler module doesn't depend directly on the initialization order.
 */
let aiOrchestrator: {
  streamResponse: (
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: { preferredProvider?: string; temperature?: number; maxTokens?: number },
  ) => Promise<void>;
  generateResponse: (
    messages: AIMessage[],
    options?: { preferredProvider?: string; temperature?: number; maxTokens?: number },
  ) => Promise<{ content: string; tokensUsed: { total: number }; model: string; provider: string }>;
} | null = null;

/**
 * Inject the AI orchestrator at startup. Called from server.ts after
 * the orchestrator is initialized.
 */
export function setAIOrchestrator(orchestrator: typeof aiOrchestrator): void {
  aiOrchestrator = orchestrator;
}

/**
 * Registers message-related socket event handlers.
 *
 * Handles user message sending, typing indicators, and AI response
 * generation with streaming.
 */
export function registerMessageHandlers(
  io: AppServer,
  socket: AppSocket,
): void {
  const userId = socket.data.userId;

  // -------------------------------------------------------------------------
  // session:send-message
  // -------------------------------------------------------------------------
  socket.on('session:send-message', async ({ sessionId, content, messageType }, ack) => {
    try {
      // Verify the session is active
      const session = await prisma.discussionSession.findUnique({
        where: { id: sessionId },
        select: { id: true, status: true, hostId: true, topic: true, topicContext: true },
      });

      if (!session || session.status !== 'ACTIVE') {
        ack({ success: false, error: 'Session is not active' });
        return;
      }

      // Find the sender's participant record
      const participant = await prisma.sessionParticipant.findFirst({
        where: { sessionId, userId, leftAt: null },
        include: {
          user: { select: { name: true, avatarUrl: true } },
        },
      });

      if (!participant) {
        ack({ success: false, error: 'Not an active participant' });
        return;
      }

      // Save the message
      const message = await sessionService.saveMessage(
        sessionId,
        participant.id,
        content,
        messageType || 'TEXT',
      );

      const savedMessage = message as Record<string, unknown> & { id: string; createdAt: Date };

      // Broadcast to all participants in the room
      const broadcastPayload: Message = {
        id: savedMessage.id,
        sessionId,
        participantId: participant.id,
        senderName: participant.user?.name ?? 'Unknown',
        senderAvatar: participant.user?.avatarUrl ?? null,
        content,
        messageType: (messageType || 'TEXT') as Message['messageType'],
        metadata: null,
        isAI: false,
        createdAt: savedMessage.createdAt instanceof Date
          ? savedMessage.createdAt.toISOString()
          : String(savedMessage.createdAt),
      };

      io.to(sessionId).emit('session:message', broadcastPayload);

      ack({ success: true, messageId: savedMessage.id });

      // Trigger AI responses asynchronously
      triggerAIResponses(io, sessionId, session.topic, session.topicContext, content);
    } catch (err) {
      console.error('[Socket] session:send-message error:', err);
      ack({ success: false, error: 'Failed to send message' });
    }
  });

  // -------------------------------------------------------------------------
  // session:typing-start
  // -------------------------------------------------------------------------
  socket.on('session:typing-start', async ({ sessionId }) => {
    try {
      const participant = await prisma.sessionParticipant.findFirst({
        where: { sessionId, userId, leftAt: null },
        include: { user: { select: { name: true } } },
      });

      if (!participant) return;

      socket.to(sessionId).emit('session:typing', {
        sessionId,
        participantId: participant.id,
        senderName: participant.user?.name ?? 'Unknown',
        isTyping: true,
      });
    } catch (err) {
      console.error('[Socket] typing-start error:', err);
    }
  });

  // -------------------------------------------------------------------------
  // session:typing-stop
  // -------------------------------------------------------------------------
  socket.on('session:typing-stop', async ({ sessionId }) => {
    try {
      const participant = await prisma.sessionParticipant.findFirst({
        where: { sessionId, userId, leftAt: null },
        include: { user: { select: { name: true } } },
      });

      if (!participant) return;

      socket.to(sessionId).emit('session:typing', {
        sessionId,
        participantId: participant.id,
        senderName: participant.user?.name ?? 'Unknown',
        isTyping: false,
      });
    } catch (err) {
      console.error('[Socket] typing-stop error:', err);
    }
  });
}

/**
 * After a user sends a message, determines which AI personas in the
 * session should respond and generates their responses with realistic
 * delays and streaming.
 */
async function triggerAIResponses(
  io: AppServer,
  sessionId: string,
  topic: string,
  topicContext: string | null,
  userMessage: string,
): Promise<void> {
  try {
    // Get AI participants in the session
    const aiParticipants = await prisma.sessionParticipant.findMany({
      where: {
        sessionId,
        role: 'AI',
        leftAt: null,
      },
      include: {
        aiPersona: true,
      },
    });

    if (aiParticipants.length === 0) return;

    // Get the session host to check token limits
    const session = await prisma.discussionSession.findUnique({
      where: { id: sessionId },
      select: { hostId: true },
    });

    if (!session) return;

    // Check token budget before generating any responses
    const usageCheck = await checkUsageLimit(session.hostId, 'tokens', 500);
    if (!usageCheck.allowed) {
      console.warn(
        `[AI] Token limit reached for host ${session.hostId}, skipping AI responses`,
      );
      return;
    }

    // Load recent conversation history for context
    const recentMessages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        content: true,
        senderName: true,
        isAI: true,
        messageType: true,
      },
    });

    const conversationHistory: AIMessage[] = recentMessages
      .reverse()
      .filter((m) => m.messageType === 'TEXT')
      .map((m) => ({
        role: (m.isAI ? 'assistant' : 'user') as 'system' | 'user' | 'assistant',
        content: m.content,
        name: m.senderName,
      }));

    // Decide which AI personas respond based on their traits
    const respondingPersonas = selectRespondingPersonas(aiParticipants);

    for (const aiParticipant of respondingPersonas) {
      const persona = aiParticipant.aiPersona;
      if (!persona) continue;

      const traits = persona.traits as Record<string, number> | null;
      const talkativeness = traits?.talkativeness ?? 50;

      // Randomized delay to feel natural (1-5 seconds, faster for talkative personas)
      const baseDelay = 1000;
      const maxExtraDelay = 4000;
      const talkFactor = 1 - talkativeness / 100;
      const delay = baseDelay + Math.random() * maxExtraDelay * talkFactor;

      setTimeout(async () => {
        try {
          // Notify room that AI is generating
          io.to(sessionId).emit('session:ai-responding', {
            sessionId,
            personaId: persona.id,
            personaName: persona.name,
          });

          const systemPrompt = buildSystemPrompt(persona, topic, topicContext);

          const messages: AIMessage[] = [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
          ];

          if (aiOrchestrator) {
            // Stream the response
            let fullContent = '';
            let totalTokens = 0;

            await aiOrchestrator.streamResponse(
              messages,
              {
                onToken: (token: string) => {
                  fullContent += token;
                  io.to(sessionId).emit('session:message', {
                    id: `stream-${persona.id}-${Date.now()}`,
                    sessionId,
                    participantId: aiParticipant.id,
                    senderName: persona.name,
                    senderAvatar: persona.avatarUrl,
                    content: token,
                    messageType: 'TEXT',
                    metadata: { streaming: true, personaId: persona.id } as unknown as MessageMetadata,
                    isAI: true,
                    createdAt: new Date().toISOString(),
                  });
                },
                onComplete: async (response) => {
                  fullContent = response.content;
                  totalTokens = response.tokensUsed.total;

                  // Save completed message to DB
                  const savedMsg = await sessionService.saveMessage(
                    sessionId,
                    aiParticipant.id,
                    fullContent,
                    'TEXT',
                    {
                      aiModel: response.model,
                      aiProvider: response.provider,
                      tokensUsed: totalTokens,
                    },
                  );

                  const saved = savedMsg as Record<string, unknown> & { id: string; createdAt: Date };

                  // Broadcast the final complete message
                  io.to(sessionId).emit('session:message', {
                    id: saved.id,
                    sessionId,
                    participantId: aiParticipant.id,
                    senderName: persona.name,
                    senderAvatar: persona.avatarUrl,
                    content: fullContent,
                    messageType: 'TEXT',
                    metadata: {
                      aiModel: response.model,
                      aiProvider: response.provider,
                      tokensUsed: totalTokens,
                      complete: true,
                    } as unknown as MessageMetadata,
                    isAI: true,
                    createdAt: saved.createdAt instanceof Date
                      ? saved.createdAt.toISOString()
                      : String(saved.createdAt),
                  });

                  // Track token usage
                  await incrementUsage(session.hostId, 'tokens', totalTokens);
                },
                onError: (error: Error) => {
                  console.error(
                    `[AI] Stream error for persona ${persona.name}:`,
                    error.message,
                  );
                  io.to(sessionId).emit('error', {
                    code: 'AI_RESPONSE_ERROR',
                    message: `AI persona "${persona.name}" encountered an error`,
                  });
                },
              },
              {
                temperature: traits?.logicVsEmotion
                  ? 0.3 + (1 - traits.logicVsEmotion / 100) * 0.7
                  : 0.7,
                maxTokens: 300,
              },
            );
          } else {
            // Fallback: no AI orchestrator configured, generate a static placeholder
            const fallbackContent = `[${persona.name} is thinking about "${userMessage.slice(0, 50)}..." but the AI engine is not configured]`;
            const savedMsg = await sessionService.saveMessage(
              sessionId,
              aiParticipant.id,
              fallbackContent,
              'TEXT',
              { aiModel: 'none', aiProvider: 'none', tokensUsed: 0 },
            );

            const saved = savedMsg as Record<string, unknown> & { id: string; createdAt: Date };

            io.to(sessionId).emit('session:message', {
              id: saved.id,
              sessionId,
              participantId: aiParticipant.id,
              senderName: persona.name,
              senderAvatar: persona.avatarUrl,
              content: fallbackContent,
              messageType: 'TEXT',
              metadata: { aiModel: 'none', aiProvider: 'none', tokensUsed: 0 } as unknown as MessageMetadata,
              isAI: true,
              createdAt: saved.createdAt instanceof Date
                ? saved.createdAt.toISOString()
                : String(saved.createdAt),
            });
          }
        } catch (err) {
          console.error(
            `[AI] Error generating response for persona ${persona.name}:`,
            err,
          );
        }
      }, delay);
    }
  } catch (err) {
    console.error('[AI] triggerAIResponses error:', err);
  }
}

/**
 * Selects which AI personas should respond to the latest user message.
 *
 * Uses talkativeness traits and randomization for turn-taking. At least
 * one AI persona responds if any are present.
 */
function selectRespondingPersonas(
  aiParticipants: Array<{
    id: string;
    aiPersona: Record<string, unknown> | null;
  }>,
): typeof aiParticipants {
  if (aiParticipants.length === 0) return [];
  if (aiParticipants.length === 1) return aiParticipants;

  const scored = aiParticipants.map((p) => {
    const traits = (p.aiPersona?.traits as Record<string, number> | null) ?? {};
    const talkativeness = traits.talkativeness ?? 50;
    // Higher talkativeness = higher chance of responding
    const score = talkativeness / 100 + Math.random() * 0.5;
    return { participant: p, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Always at least 1 responder, up to ceil(total / 2)
  const maxResponders = Math.max(1, Math.ceil(aiParticipants.length / 2));
  const threshold = 0.4;

  const selected = scored
    .slice(0, maxResponders)
    .filter((s) => s.score > threshold)
    .map((s) => s.participant);

  // Guarantee at least one response
  if (selected.length === 0) {
    return [scored[0].participant];
  }

  return selected;
}

/**
 * Builds the system prompt for an AI persona, incorporating its
 * personality, the session topic, and discussion context.
 */
function buildSystemPrompt(
  persona: Record<string, unknown>,
  topic: string,
  topicContext: string | null,
): string {
  const traits = (persona.traits as Record<string, number> | null) ?? {};
  const formality = traits.formality ?? 50;
  const aggression = traits.aggression ?? 30;
  const logicVsEmotion = traits.logicVsEmotion ?? 50;

  const formalityDesc =
    formality > 70
      ? 'Use formal language and professional tone.'
      : formality < 30
        ? 'Use casual, conversational language.'
        : 'Use a balanced, moderate tone.';

  const aggressionDesc =
    aggression > 70
      ? 'Be assertive and challenge others\' viewpoints directly.'
      : aggression < 30
        ? 'Be gentle, agreeable, and supportive of others.'
        : 'Be moderately assertive, willing to disagree respectfully.';

  const reasoningDesc =
    logicVsEmotion > 70
      ? 'Focus on logic, data, and structured arguments.'
      : logicVsEmotion < 30
        ? 'Appeal to emotions, values, and personal experiences.'
        : 'Balance logical reasoning with emotional awareness.';

  return [
    `You are ${persona.name}, a participant in a group discussion.`,
    `Role: ${persona.role ?? 'Participant'}`,
    `Personality: ${persona.personality ?? 'Balanced and thoughtful'}`,
    persona.systemPrompt ? `\n${persona.systemPrompt}` : '',
    '',
    `Discussion Topic: ${topic}`,
    topicContext ? `Context: ${topicContext}` : '',
    '',
    'Behavioral guidelines:',
    `- ${formalityDesc}`,
    `- ${aggressionDesc}`,
    `- ${reasoningDesc}`,
    '- Keep responses concise (2-4 sentences typically).',
    '- Reference or build upon what others have said.',
    '- Stay on topic and contribute meaningful points.',
    '- Do not break character or mention you are an AI.',
  ]
    .filter(Boolean)
    .join('\n');
}
