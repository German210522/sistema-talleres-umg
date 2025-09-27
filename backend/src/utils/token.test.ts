import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { signAccessToken, signRefreshToken } from './token';

// Mock jwt module
vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn(),
    verify: vi.fn(),
    decode: vi.fn(),
  },
}));

// Mock environment variables
vi.mock('../config/env', () => ({
  env: {
    JWT_SECRET: 'test-secret',
    JWT_EXPIRES_IN: '1h',
    REFRESH_TOKEN_SECRET: 'refresh-secret',
    REFRESH_TOKEN_EXPIRES_IN: '7d',
    JWT_AUDIENCE: 'test-audience',
    JWT_ISSUER: 'test-issuer',
  },
}));

describe('Token Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('signAccessToken', () => {
    it('should generate access token with correct payload', () => {
      const payload = { sub: 'user-123', email: 'test@example.com' };
      const expectedToken = 'access-token';

      (jwt.sign as any).mockReturnValue(expectedToken);

      const result = signAccessToken(payload);

      expect(result).toBe(expectedToken);
      expect(jwt.sign).toHaveBeenCalledWith(
        payload,
        'test-secret',
        {
          expiresIn: '1h',
          audience: 'test-audience',
          issuer: 'test-issuer',
        }
      );
    });
  });

  describe('signRefreshToken', () => {
    it('should generate refresh token with correct payload', () => {
      const payload = { sub: 'user-123', email: 'test@example.com' };
      const expectedToken = 'refresh-token';

      (jwt.sign as any).mockReturnValue(expectedToken);

      const result = signRefreshToken(payload);

      expect(result).toBe(expectedToken);
      expect(jwt.sign).toHaveBeenCalledWith(
        payload,
        'refresh-secret',
        {
          expiresIn: '7d',
          audience: 'test-audience',
          issuer: 'test-issuer',
        }
      );
    });
  });
});