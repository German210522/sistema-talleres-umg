import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate } from './auth';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';

// Mock dependencies
vi.mock('jsonwebtoken');
vi.mock('../config/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../config/env', () => ({
  env: {
    JWT_SECRET: 'test-secret',
    JWT_ISSUER: 'test-issuer',
  },
}));

describe('Auth Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      headers: {},
    };
    res = {};
    next = vi.fn();
    vi.clearAllMocks();
  });

  describe('authenticate', () => {
    it('should authenticate valid token successfully', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        role: 'ALUMNO',
        isActive: true,
      };

      req.headers = {
        authorization: 'Bearer valid-token',
      };

      (jwt.verify as any).mockReturnValue({
        sub: 'user-123',
        email: 'test@example.com',
      });

      (prisma.user.findUnique as any).mockResolvedValue(mockUser);

      await authenticate(req as Request, res as Response, next);

      expect(req.user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        role: 'ALUMNO',
      });
      expect(next).toHaveBeenCalledWith();
    });

    it('should return 401 when no authorization header', async () => {
      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Autenticación requerida');
    });

    it('should return 401 when authorization header format is invalid', async () => {
      req.headers = {
        authorization: 'InvalidFormat token',
      };

      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Autenticación requerida');
    });

    it('should return 401 when token is invalid', async () => {
      req.headers = {
        authorization: 'Bearer invalid-token',
      };

      (jwt.verify as any).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Token inválido');
    });

    it('should return 401 when user not found', async () => {
      req.headers = {
        authorization: 'Bearer valid-token',
      };

      (jwt.verify as any).mockReturnValue({
        sub: 'nonexistent-user',
        email: 'test@example.com',
      });

      (prisma.user.findUnique as any).mockResolvedValue(null);

      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Usuario no encontrado o inactivo');
    });

    it('should return 401 when user is inactive', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        role: 'ALUMNO',
        isActive: false,
      };

      req.headers = {
        authorization: 'Bearer valid-token',
      };

      (jwt.verify as any).mockReturnValue({
        sub: 'user-123',
        email: 'test@example.com',
      });

      (prisma.user.findUnique as any).mockResolvedValue(mockUser);

      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Usuario no encontrado o inactivo');
    });

    it('should handle database errors', async () => {
      req.headers = {
        authorization: 'Bearer valid-token',
      };

      (jwt.verify as any).mockReturnValue({
        sub: 'user-123',
        email: 'test@example.com',
      });

      (prisma.user.findUnique as any).mockRejectedValue(new Error('Database error'));

      await authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      const error = (next as any).mock.calls[0][0];
      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Token inválido');
    });
  });
});