// ============================================================================
// @arenagd/shared - Main Entry Point
// ============================================================================

// --- Types ---
export * from "./types";

// --- Constants ---
export {
  MAX_PARTICIPANTS_PER_SESSION,
  SESSION_DURATION_MINUTES,
  MESSAGE_MAX_LENGTH,
  PLAN_LIMITS,
  SIMULATION_CONTEXT_LABELS,
  SIMULATION_CONTEXT_DESCRIPTIONS,
  DEFAULT_TOPICS,
  DEFAULT_AI_PERSONAS,
  API_VERSION,
  TOKEN_EXPIRY,
  PAGINATION_DEFAULTS,
  RATE_LIMITS,
} from "./constants";

// --- Validators ---
export {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createSessionSchema,
  joinSessionSchema,
  sendMessageSchema,
  createPersonaSchema,
  updatePersonaSchema,
  paginationSchema,
  idParamSchema,
  z,
} from "./validators";

// Validator input/output types
export type {
  RegisterSchemaInput,
  RegisterSchemaOutput,
  LoginSchemaInput,
  LoginSchemaOutput,
  CreateSessionSchemaInput,
  CreateSessionSchemaOutput,
  JoinSessionSchemaInput,
  JoinSessionSchemaOutput,
  SendMessageSchemaInput,
  SendMessageSchemaOutput,
  CreatePersonaSchemaInput,
  CreatePersonaSchemaOutput,
  UpdatePersonaSchemaInput,
  UpdatePersonaSchemaOutput,
} from "./validators";
