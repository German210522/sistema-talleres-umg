import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/apiError';
import { sanitizePayload } from '../utils/sanitizer';

export function validateQuery(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const sanitizedQuery = sanitizePayload(req.query ?? {});
    const result = schema.safeParse(sanitizedQuery);

    if (!result.success) {
      throw new ApiError(400, 'Parámetros de consulta inválidos', result.error.flatten());
    }

    req.query = result.data as typeof req.query;
    return next();
  };
}