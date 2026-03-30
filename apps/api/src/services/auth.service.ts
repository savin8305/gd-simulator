import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@arenagd/db';
import { config } from '../config';
import type { AuthPayload, UserRole } from '@arenagd/shared';

const SALT_ROUNDS = 12;

interface UserForTokens {
  id: string;
  email: string;
  role: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Registers a new user account.
 *
 * Creates the user record with a hashed password and provisions a FREE-tier
 * subscription with default limits. Returns the user profile and a JWT
 * token pair.
 */
export async function register(
  email: string,
  password: string,
  name: string,
): Promise<{ user: Record<string, unknown>; tokens: TokenPair }> {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ServiceError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  const user = await prisma.user.create({
    data: {
      email,
      name,
      password: hashedPassword,
      role: 'USER',
      provider: 'LOCAL',
      emailVerified: false,
      subscription: {
        create: {
          plan: 'FREE',
          status: 'ACTIVE',
          tokensUsed: 0,
          tokensLimit: 10000,
          sessionsUsed: 0,
          sessionsLimit: 5,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        },
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      role: true,
      provider: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  const tokens = generateTokens(user as UserForTokens);

  return { user, tokens };
}

/**
 * Authenticates a user with email and password.
 *
 * Returns the user profile and a JWT token pair on success.
 */
export async function login(
  email: string,
  password: string,
): Promise<{ user: Record<string, unknown>; tokens: TokenPair }> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      role: true,
      provider: true,
      emailVerified: true,
      password: true,
      createdAt: true,
    },
  });

  if (!user || !user.password) {
    throw new ServiceError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new ServiceError('Invalid email or password', 401);
  }

  const { password: _pw, ...userWithoutPassword } = user;

  const tokens = generateTokens(user as UserForTokens);

  return { user: userWithoutPassword, tokens };
}

/**
 * Validates a refresh token and issues a new access token.
 */
export async function refreshToken(token: string): Promise<TokenPair> {
  let payload: AuthPayload;

  try {
    payload = jwt.verify(token, config.jwt.refreshSecret) as AuthPayload;
  } catch {
    throw new ServiceError('Invalid or expired refresh token', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, role: true },
  });

  if (!user) {
    throw new ServiceError('User not found', 401);
  }

  return generateTokens(user as UserForTokens);
}

/**
 * Creates an access + refresh JWT pair for the given user.
 */
export function generateTokens(user: UserForTokens): TokenPair {
  const tokenPayload: Omit<AuthPayload, 'iat' | 'exp'> = {
    userId: user.id,
    email: user.email,
    role: user.role as UserRole,
  };

  const accessToken = jwt.sign(tokenPayload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpiresIn,
  });

  const refreshTokenValue = jwt.sign(tokenPayload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

  return {
    accessToken,
    refreshToken: refreshTokenValue,
    expiresIn: 15 * 60, // 15 minutes in seconds
  };
}

/**
 * Application-level service error with an associated HTTP status code.
 */
export class ServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}
