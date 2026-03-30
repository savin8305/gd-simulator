// ============================================================================
// Discussion Session Types - ArenaGD
// ============================================================================

/** Status lifecycle of a discussion session */
export enum SessionStatus {
  WAITING = "WAITING",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

/** Predefined simulation context categories */
export enum SimulationContext {
  UG_PLACEMENT = "UG_PLACEMENT",
  MBA_ADMISSION = "MBA_ADMISSION",
  CORPORATE_HIRE = "CORPORATE_HIRE",
  GOVT_SERVICES = "GOVT_SERVICES",
  DEBATE = "DEBATE",
  CASE_STUDY = "CASE_STUDY",
  INTERVIEW = "INTERVIEW",
}

/** Role a participant holds within a session */
export enum ParticipantRole {
  HOST = "HOST",
  MEMBER = "MEMBER",
  AI = "AI",
}

/** Core discussion session entity */
export interface DiscussionSession {
  id: string;
  hostId: string;
  title: string;
  topic: string;
  topicContext: string | null;
  simulationContext: SimulationContext;
  status: SessionStatus;
  maxParticipants: number;
  isPublic: boolean;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  recordingUrl: string | null;
  createdAt: string;
}

/** A participant (human or AI) in a session */
export interface SessionParticipant {
  id: string;
  sessionId: string;
  userId: string | null;
  aiPersonaId: string | null;
  role: ParticipantRole;
  joinedAt: string;
  leftAt: string | null;
}

/** Request to create a new discussion session */
export interface CreateSessionRequest {
  title: string;
  topic: string;
  topicContext?: string;
  simulationContext: SimulationContext;
  maxParticipants?: number;
  isPublic?: boolean;
  scheduledAt?: string;
  aiPersonaIds?: string[];
}

/** Request to join an existing session */
export interface JoinSessionRequest {
  sessionId: string;
}

/** Summary view of a session for listing */
export interface SessionSummary {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  topic: string;
  simulationContext: SimulationContext;
  status: SessionStatus;
  participantCount: number;
  maxParticipants: number;
  isPublic: boolean;
  scheduledAt: string | null;
  startedAt: string | null;
  createdAt: string;
}

/** Full session detail including participants */
export interface SessionDetail extends DiscussionSession {
  participants: SessionParticipant[];
  hostName: string;
}
