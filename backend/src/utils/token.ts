import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export function generateVerificationCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export function generateTrackingCode(): string {
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/i;

export function hashOpaqueToken(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function isSha256Hash(value: string): boolean {
  return SHA256_HEX_REGEX.test(value);
}

export function tokensMatch(stored: string, candidate: string): boolean {
  if (!stored || !candidate) {
    return false;
  }

  if (stored === candidate) {
    return true;
  }

  if (isSha256Hash(stored)) {
    return hashOpaqueToken(candidate) === stored;
  }

  return false;
}

export function signAccessToken(payload: { sub: string; email: string }) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    audience: env.JWT_AUDIENCE,
    issuer: env.JWT_ISSUER,
  });
}

export function signRefreshToken(payload: { sub: string; email: string }) {
  return jwt.sign(payload, env.REFRESH_TOKEN_SECRET, {
    expiresIn: env.REFRESH_TOKEN_EXPIRES_IN,
    audience: env.JWT_AUDIENCE,
    issuer: env.JWT_ISSUER,
  });
}