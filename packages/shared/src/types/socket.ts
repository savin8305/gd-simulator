// ============================================================================
// WebSocket Event Types - ArenaGD
// ============================================================================

import type { Message, TypingIndicator } from "./message";
import type { SessionParticipant, DiscussionSession } from "./session";
import type { EvaluationReport } from "./evaluation";

// ---------------------------------------------------------------------------
// Server -> Client events
// ---------------------------------------------------------------------------

export interface ServerToClientEvents {
  /** A new message was posted in the session */
  "session:message": (message: Message) => void;

  /** A participant joined the session */
  "session:participant-joined": (participant: SessionParticipant) => void;

  /** A participant left the session */
  "session:participant-left": (data: {
    participantId: string;
    userId: string | null;
    reason: "left" | "disconnected" | "kicked";
  }) => void;

  /** A participant started or stopped typing */
  "session:typing": (indicator: TypingIndicator) => void;

  /** An AI persona is generating a response */
  "session:ai-responding": (data: {
    sessionId: string;
    personaId: string;
    personaName: string;
  }) => void;

  /** The session has ended */
  "session:ended": (data: {
    sessionId: string;
    reason: "host_ended" | "time_expired" | "all_left" | "error";
    endedAt: string;
  }) => void;

  /** Evaluation report is ready for a participant */
  "session:evaluation-ready": (data: {
    sessionId: string;
    userId: string;
    reportId: string;
    report: EvaluationReport;
  }) => void;

  /** Session status changed (e.g., WAITING -> ACTIVE) */
  "session:status-changed": (data: {
    sessionId: string;
    status: string;
  }) => void;

  /** Current participant list snapshot (sent on join) */
  "session:participants-sync": (participants: SessionParticipant[]) => void;

  /** Session metadata was updated */
  "session:updated": (session: Partial<DiscussionSession> & { id: string }) => void;

  /** Server-level error pushed to the client */
  "error": (data: { code: string; message: string }) => void;
}

// ---------------------------------------------------------------------------
// Client -> Server events
// ---------------------------------------------------------------------------

export interface ClientToServerEvents {
  /** Join a session room */
  "session:join": (
    data: { sessionId: string },
    ack: (response: { success: boolean; error?: string }) => void,
  ) => void;

  /** Leave a session room */
  "session:leave": (data: { sessionId: string }) => void;

  /** Send a chat message */
  "session:send-message": (
    data: { sessionId: string; content: string; messageType?: string },
    ack: (response: { success: boolean; messageId?: string; error?: string }) => void,
  ) => void;

  /** Notify others that the user started typing */
  "session:typing-start": (data: { sessionId: string }) => void;

  /** Notify others that the user stopped typing */
  "session:typing-stop": (data: { sessionId: string }) => void;

  /** Host ends the session */
  "session:end": (
    data: { sessionId: string },
    ack: (response: { success: boolean; error?: string }) => void,
  ) => void;

  /** Host starts the session (moves from WAITING to ACTIVE) */
  "session:start": (
    data: { sessionId: string },
    ack: (response: { success: boolean; error?: string }) => void,
  ) => void;

  /** Host kicks a participant */
  "session:kick": (
    data: { sessionId: string; participantId: string },
    ack: (response: { success: boolean; error?: string }) => void,
  ) => void;
}

// ---------------------------------------------------------------------------
// Socket middleware / handshake data
// ---------------------------------------------------------------------------

/** Data attached to each authenticated socket connection */
export interface SocketData {
  userId: string;
  sessionId: string | null;
}

/** Auth payload sent during socket handshake */
export interface SocketAuthPayload {
  token: string;
}
