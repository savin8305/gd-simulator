// ============================================================================
// User Types - ArenaGD
// ============================================================================

/** User roles within the platform */
export enum UserRole {
  USER = "USER",
  ADMIN = "ADMIN",
}

/** Authentication provider used for account creation */
export enum AuthProvider {
  LOCAL = "LOCAL",
  GOOGLE = "GOOGLE",
  GITHUB = "GITHUB",
}

/** Core user entity stored in the database */
export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  provider: AuthProvider;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Public-facing user profile (excludes sensitive fields) */
export interface UserProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
}

/** JWT payload embedded in access tokens */
export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

/** Login request body */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Registration request body */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/** Successful authentication response */
export interface AuthResponse {
  user: Omit<User, "updatedAt">;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/** Password reset request */
export interface ForgotPasswordRequest {
  email: string;
}

/** Password reset confirmation */
export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

/** Update user profile request */
export interface UpdateProfileRequest {
  name?: string;
  avatarUrl?: string | null;
}
