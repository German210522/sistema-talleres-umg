import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/apiError';
import { logger } from '../config/logger';

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ApiError) {
    logger.warn(`${error.statusCode} - ${error.message}`);
    return res.status(error.statusCode).json({ message: error.message, details: error.details });
  }

  const message = error instanceof Error ? error.message : 'Internal server error';
  logger.error(`500 - ${message}`);

  return res.status(500).json({ message: 'Unexpected error occurred' });
}