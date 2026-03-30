// ============================================================================
// Zod Validation Schemas - ArenaGD
// ============================================================================

import { z } from "zod";
import { SimulationContext } from "../types";
import { MAX_PARTICIPANTS_PER_SESSION, MESSAGE_MAX_LENGTH } from "../constants";

// ---------------------------------------------------------------------------
// Reusable primitives
// ---------------------------------------------------------------------------

const emailSchema = z
  .string()
  .email("Invalid email address")
  .max(255, "Email must be at most 255 characters")
  .transform((v) => v.toLowerCase().trim());

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

const nameSchema = z
  .string()
  .min(2, "Name must be at least 2 characters")
  .max(100, "Name must be at most 100 characters")
  .trim();

const uuidSchema = z.string().uuid("Invalid ID format");

const traitScore = z
  .number()
  .int("Trait score must be an integer")
  .min(0, "Trait score must be at least 0")
  .max(100, "Trait score must be at most 100");

// ---------------------------------------------------------------------------
// Auth schemas
// ---------------------------------------------------------------------------

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterSchemaInput = z.input<typeof registerSchema>;
export type RegisterSchemaOutput = z.output<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type LoginSchemaInput = z.input<typeof loginSchema>;
export type LoginSchemaOutput = z.output<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ---------------------------------------------------------------------------
// Session schemas
// ---------------------------------------------------------------------------

export const createSessionSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must be at most 200 characters")
    .trim(),
  topic: z
    .string()
    .min(5, "Topic must be at least 5 characters")
    .max(500, "Topic must be at most 500 characters")
    .trim(),
  topicContext: z
    .string()
    .max(2000, "Topic context must be at most 2000 characters")
    .trim()
    .optional(),
  simulationContext: z.nativeEnum(SimulationContext, {
    errorMap: () => ({ message: "Invalid simulation context" }),
  }),
  maxParticipants: z
    .number()
    .int("Max participants must be a whole number")
    .min(2, "At least 2 participants are required")
    .max(
      MAX_PARTICIPANTS_PER_SESSION,
      `Maximum ${MAX_PARTICIPANTS_PER_SESSION} participants allowed`,
    )
    .optional()
    .default(MAX_PARTICIPANTS_PER_SESSION),
  isPublic: z.boolean().optional().default(true),
  scheduledAt: z
    .string()
    .datetime({ message: "Invalid ISO 8601 date" })
    .optional(),
  aiPersonaIds: z
    .array(uuidSchema)
    .max(5, "At most 5 AI personas per session")
    .optional()
    .default([]),
});

export type CreateSessionSchemaInput = z.input<typeof createSessionSchema>;
export type CreateSessionSchemaOutput = z.output<typeof createSessionSchema>;

export const joinSessionSchema = z.object({
  sessionId: uuidSchema,
});

export type JoinSessionSchemaInput = z.input<typeof joinSessionSchema>;
export type JoinSessionSchemaOutput = z.output<typeof joinSessionSchema>;

// ---------------------------------------------------------------------------
// Message schemas
// ---------------------------------------------------------------------------

export const sendMessageSchema = z.object({
  sessionId: uuidSchema,
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(MESSAGE_MAX_LENGTH, `Message must be at most ${MESSAGE_MAX_LENGTH} characters`)
    .trim(),
  messageType: z.enum(["TEXT", "SYSTEM", "AI_FEEDBACK"]).optional().default("TEXT"),
  metadata: z
    .record(z.unknown())
    .optional(),
});

export type SendMessageSchemaInput = z.input<typeof sendMessageSchema>;
export type SendMessageSchemaOutput = z.output<typeof sendMessageSchema>;

// ---------------------------------------------------------------------------
// AI Persona schemas
// ---------------------------------------------------------------------------

const aiTraitsSchema = z.object({
  aggression: traitScore,
  talkativeness: traitScore,
  logicVsEmotion: traitScore,
  formality: traitScore,
  interruptionTendency: traitScore,
});

export const createPersonaSchema = z.object({
  name: z
    .string()
    .min(2, "Persona name must be at least 2 characters")
    .max(50, "Persona name must be at most 50 characters")
    .trim(),
  role: z
    .string()
    .min(2, "Role must be at least 2 characters")
    .max(100, "Role must be at most 100 characters")
    .trim(),
  personality: z
    .string()
    .min(10, "Personality description must be at least 10 characters")
    .max(500, "Personality description must be at most 500 characters")
    .trim(),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description must be at most 1000 characters")
    .trim(),
  systemPrompt: z
    .string()
    .min(20, "System prompt must be at least 20 characters")
    .max(4000, "System prompt must be at most 4000 characters")
    .trim(),
  avatarUrl: z.string().url("Invalid avatar URL").optional(),
  voiceId: z.string().max(100).optional(),
  traits: aiTraitsSchema,
});

export type CreatePersonaSchemaInput = z.input<typeof createPersonaSchema>;
export type CreatePersonaSchemaOutput = z.output<typeof createPersonaSchema>;

export const updatePersonaSchema = createPersonaSchema.partial();

export type UpdatePersonaSchemaInput = z.input<typeof updatePersonaSchema>;
export type UpdatePersonaSchemaOutput = z.output<typeof updatePersonaSchema>;

// ---------------------------------------------------------------------------
// Utility schemas
// ---------------------------------------------------------------------------

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const idParamSchema = z.object({
  id: uuidSchema,
});

// ---------------------------------------------------------------------------
// Re-export Zod for convenience
// ---------------------------------------------------------------------------

export { z };
