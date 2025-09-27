import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/apiError';
import { sanitizePayload } from '../utils/sanitizer';

export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const sanitizedBody = sanitizePayload(req.body ?? {});
    const result = schema.safeParse(sanitizedBody);

    if (!result.success) {
      throw new ApiError(400, 'Datos inválidos', result.error.flatten());
    }

    req.body = result.data;
    return next();
  };
}