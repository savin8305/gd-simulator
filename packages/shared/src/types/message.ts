// ============================================================================
// Message Types - ArenaGD
// ============================================================================

/** Types of messages that can be sent in a session */
export enum MessageType {
  TEXT = "TEXT",
  SYSTEM = "SYSTEM",
  AI_FEEDBACK = "AI_FEEDBACK",
  TYPING_INDICATOR = "TYPING_INDICATOR",
}

/** Arbitrary metadata attached to a message */
export interface MessageMetadata {
  /** If AI feedback, which user it targets */
  targetUserId?: string;
  /** If system message, the event type (e.g., "join", "leave", "start") */
  systemEvent?: string;
  /** Original language if translated */
  originalLanguage?: string;
  /** AI model that generated the message (for AI messages) */
  aiModel?: string;
  /** AI provider that generated the message */
  aiProvider?: string;
  /** Tokens consumed to generate this message */
  tokensUsed?: number;
  /** Any additional key-value data */
  [key: string]: unknown;
}

/** Core message entity */
export interface Message {
  id: string;
  sessionId: string;
  participantId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  messageType: MessageType;
  metadata: MessageMetadata | null;
  isAI: boolean;
  createdAt: string;
}

/** Typing indicator broadcast to other participants */
export interface TypingIndicator {
  sessionId: string;
  participantId: string;
  senderName: string;
  isTyping: boolean;
}

/** A reaction on a message */
export interface MessageReaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
}

/** Request to send a message */
export interface SendMessageRequest {
  sessionId: string;
  content: string;
  messageType?: MessageType;
  metadata?: MessageMetadata;
}

/** Paginated message response */
export interface MessagePage {
  messages: Message[];
  nextCursor: string | null;
  hasMore: boolean;
}
