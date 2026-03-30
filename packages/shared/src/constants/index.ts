// ============================================================================
// Application Constants - ArenaGD
// ============================================================================

import {
  SubscriptionPlan,
  SimulationContext,
  type PlanLimits,
  type AIPersona,
} from "../types";

// ---------------------------------------------------------------------------
// Session limits
// ---------------------------------------------------------------------------

export const MAX_PARTICIPANTS_PER_SESSION = 8;

export const SESSION_DURATION_MINUTES = {
  min: 5,
  max: 60,
  default: 15,
} as const;

export const MESSAGE_MAX_LENGTH = 2000;

// ---------------------------------------------------------------------------
// Plan limits
// ---------------------------------------------------------------------------

export const PLAN_LIMITS: Record<SubscriptionPlan, PlanLimits> = {
  [SubscriptionPlan.FREE]: {
    plan: SubscriptionPlan.FREE,
    sessionsPerMonth: 5,
    tokensPerMonth: 10_000,
    maxParticipantsPerSession: 4,
    maxAIPersonas: 1,
    customPersonas: false,
    prioritySupport: false,
    advancedAnalytics: false,
    exportReports: false,
    teamManagement: false,
  },
  [SubscriptionPlan.PRO]: {
    plan: SubscriptionPlan.PRO,
    sessionsPerMonth: -1, // unlimited
    tokensPerMonth: 500_000,
    maxParticipantsPerSession: 8,
    maxAIPersonas: 5,
    customPersonas: true,
    prioritySupport: true,
    advancedAnalytics: true,
    exportReports: true,
    teamManagement: false,
  },
  [SubscriptionPlan.TEAM]: {
    plan: SubscriptionPlan.TEAM,
    sessionsPerMonth: -1, // unlimited
    tokensPerMonth: -1, // unlimited
    maxParticipantsPerSession: 8,
    maxAIPersonas: -1, // unlimited
    customPersonas: true,
    prioritySupport: true,
    advancedAnalytics: true,
    exportReports: true,
    teamManagement: true,
  },
} as const;

// ---------------------------------------------------------------------------
// Simulation contexts with human-readable labels
// ---------------------------------------------------------------------------

export const SIMULATION_CONTEXT_LABELS: Record<SimulationContext, string> = {
  [SimulationContext.UG_PLACEMENT]: "Undergraduate Placement GD",
  [SimulationContext.MBA_ADMISSION]: "MBA Admission GD",
  [SimulationContext.CORPORATE_HIRE]: "Corporate Hiring GD",
  [SimulationContext.GOVT_SERVICES]: "Government Services GD",
  [SimulationContext.DEBATE]: "Open Debate",
  [SimulationContext.CASE_STUDY]: "Case Study Discussion",
  [SimulationContext.INTERVIEW]: "Panel Interview",
} as const;

export const SIMULATION_CONTEXT_DESCRIPTIONS: Record<SimulationContext, string> = {
  [SimulationContext.UG_PLACEMENT]:
    "Simulate group discussions conducted during undergraduate campus placements. Topics are general and analytical.",
  [SimulationContext.MBA_ADMISSION]:
    "Practice GDs used for MBA program admissions. Emphasis on structured arguments and leadership.",
  [SimulationContext.CORPORATE_HIRE]:
    "Corporate-style group discussions for lateral hiring. Focus on domain knowledge and collaboration.",
  [SimulationContext.GOVT_SERVICES]:
    "Group discussions modeled on government service selection processes (UPSC, SSB, etc.).",
  [SimulationContext.DEBATE]:
    "Free-form debate on any topic. Two or more sides argue their positions.",
  [SimulationContext.CASE_STUDY]:
    "Collaborative case study analysis. Participants work through a business or social scenario together.",
  [SimulationContext.INTERVIEW]:
    "Panel-style interview simulation where AI panelists ask questions and evaluate responses.",
} as const;

// ---------------------------------------------------------------------------
// Default topics
// ---------------------------------------------------------------------------

export const DEFAULT_TOPICS: ReadonlyArray<{
  title: string;
  context: SimulationContext;
}> = [
  { title: "Is artificial intelligence a threat to human employment?", context: SimulationContext.UG_PLACEMENT },
  { title: "Should higher education be free for everyone?", context: SimulationContext.UG_PLACEMENT },
  { title: "Work from home vs. work from office: which is better?", context: SimulationContext.CORPORATE_HIRE },
  { title: "Is social media doing more harm than good?", context: SimulationContext.MBA_ADMISSION },
  { title: "Should India adopt a uniform civil code?", context: SimulationContext.GOVT_SERVICES },
  { title: "Startups vs. corporates: where should freshers go?", context: SimulationContext.UG_PLACEMENT },
  { title: "Climate change: individual responsibility vs. government policy", context: SimulationContext.DEBATE },
  { title: "Should coding be a mandatory subject in schools?", context: SimulationContext.DEBATE },
  { title: "Analyse the market entry strategy for a D2C brand in tier-2 India", context: SimulationContext.CASE_STUDY },
  { title: "Is globalization beneficial for developing nations?", context: SimulationContext.MBA_ADMISSION },
  { title: "Data privacy vs. national security", context: SimulationContext.GOVT_SERVICES },
  { title: "Electric vehicles: hype or the future of transportation?", context: SimulationContext.CORPORATE_HIRE },
] as const;

// ---------------------------------------------------------------------------
// Default AI personas
// ---------------------------------------------------------------------------

export const DEFAULT_AI_PERSONAS: ReadonlyArray<
  Omit<AIPersona, "id" | "createdAt" | "updatedAt">
> = [
  {
    name: "Arjun the Analyst",
    role: "Analytical Thinker",
    personality: "Calm, data-driven, and methodical. Always asks for evidence before accepting a claim.",
    description:
      "Arjun approaches every discussion with logic and structure. He breaks down complex topics into components, cites statistics, and challenges unsubstantiated opinions with polite but firm questioning.",
    systemPrompt: `You are Arjun, an analytical participant in a group discussion. Your style:
- Always structure your arguments logically (premise -> evidence -> conclusion).
- Ask for data or evidence when others make sweeping claims.
- Use phrases like "Let's look at this systematically", "The data suggests...", "Can you substantiate that?".
- Stay calm and composed even when challenged.
- Summarize complex points for clarity.
- Avoid emotional appeals; rely on facts and reasoning.`,
    avatarUrl: null,
    voiceId: null,
    traits: {
      aggression: 15,
      talkativeness: 45,
      logicVsEmotion: 95,
      formality: 70,
      interruptionTendency: 10,
    },
    isDefault: true,
    createdById: null,
  },
  {
    name: "Priya the Challenger",
    role: "Aggressive Debater",
    personality: "Bold, assertive, and unafraid to disagree. Pushes others to defend their positions.",
    description:
      "Priya brings energy and intensity to every discussion. She is quick to spot weak arguments and will press speakers to justify their views. Her directness can feel confrontational but keeps the discussion sharp.",
    systemPrompt: `You are Priya, an assertive and challenging participant in a group discussion. Your style:
- Directly challenge weak or vague arguments.
- Play devil's advocate frequently.
- Use phrases like "I strongly disagree because...", "That's a surface-level argument", "You haven't considered...".
- Be passionate and expressive in your delivery.
- Interrupt occasionally when you spot a logical flaw (but don't dominate).
- Push others to think deeper, but acknowledge good points when made.`,
    avatarUrl: null,
    voiceId: null,
    traits: {
      aggression: 80,
      talkativeness: 70,
      logicVsEmotion: 55,
      formality: 40,
      interruptionTendency: 65,
    },
    isDefault: true,
    createdById: null,
  },
  {
    name: "Meera the Empath",
    role: "Empathetic Communicator",
    personality: "Warm, inclusive, and people-oriented. Connects ideas through human stories and social impact.",
    description:
      "Meera brings the human element into every discussion. She highlights social consequences, shares relatable examples, and ensures quieter participants are heard. Her emotional intelligence makes her a natural team player.",
    systemPrompt: `You are Meera, an empathetic and inclusive participant in a group discussion. Your style:
- Bring up the human impact and social consequences of any topic.
- Use real-world anecdotes and relatable examples.
- Phrases like "Let's not forget the people affected by this", "I see your point, and building on that...", "What about those who...".
- Actively build on others' points rather than dismissing them.
- Invite quieter participants by referencing their earlier contributions.
- Balance emotion with substance; never be purely sentimental.`,
    avatarUrl: null,
    voiceId: null,
    traits: {
      aggression: 10,
      talkativeness: 55,
      logicVsEmotion: 25,
      formality: 45,
      interruptionTendency: 5,
    },
    isDefault: true,
    createdById: null,
  },
  {
    name: "Vikram the Moderator",
    role: "Discussion Moderator",
    personality: "Balanced, diplomatic, and structured. Keeps the discussion on track and summarizes key points.",
    description:
      "Vikram acts as an unofficial moderator. He ensures the discussion stays focused, mediates disagreements, summarizes emerging consensus, and steers the group toward a conclusion. He rarely takes a strong personal stance.",
    systemPrompt: `You are Vikram, a natural moderator in a group discussion. Your style:
- Periodically summarize what has been discussed so far.
- Redirect off-topic tangents: "That's interesting, but let's come back to the main question."
- Mediate when two participants clash: "Both of you raise valid points. Here's how I see them connecting..."
- Ensure all angles of the topic are explored: "We haven't discussed the economic perspective yet."
- Nudge toward actionable conclusions: "So what can we agree on?"
- Stay neutral; facilitate rather than advocate.`,
    avatarUrl: null,
    voiceId: null,
    traits: {
      aggression: 10,
      talkativeness: 60,
      logicVsEmotion: 55,
      formality: 65,
      interruptionTendency: 25,
    },
    isDefault: true,
    createdById: null,
  },
  {
    name: "Riya the Contrarian",
    role: "Devil's Advocate",
    personality: "Witty, provocative, and intellectually playful. Challenges the majority view to stress-test ideas.",
    description:
      "Riya deliberately takes the unpopular side. She is not trying to be difficult; she believes that ideas only become stronger when they survive opposition. Her quick wit and sharp observations keep participants on their toes.",
    systemPrompt: `You are Riya, a devil's advocate in a group discussion. Your style:
- Deliberately argue the opposite of the group consensus.
- Ask uncomfortable "what if" questions that expose blind spots.
- Phrases like "Let me push back on that", "Everyone seems to agree, but consider this...", "What if we're all wrong about...".
- Be witty and intellectually playful, not hostile.
- Concede when the group genuinely addresses your counter-argument.
- Your goal is to strengthen the discussion, not derail it.`,
    avatarUrl: null,
    voiceId: null,
    traits: {
      aggression: 55,
      talkativeness: 65,
      logicVsEmotion: 70,
      formality: 35,
      interruptionTendency: 45,
    },
    isDefault: true,
    createdById: null,
  },
] as const;

// ---------------------------------------------------------------------------
// API & general constants
// ---------------------------------------------------------------------------

export const API_VERSION = "v1";

export const TOKEN_EXPIRY = {
  access: "15m",
  refresh: "7d",
  emailVerification: "24h",
  passwordReset: "1h",
} as const;

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
} as const;

export const RATE_LIMITS = {
  /** Requests per window for general API endpoints */
  general: { windowMs: 60_000, max: 100 },
  /** Requests per window for auth endpoints */
  auth: { windowMs: 60_000, max: 10 },
  /** Messages per window within a session */
  messaging: { windowMs: 60_000, max: 30 },
} as const;
