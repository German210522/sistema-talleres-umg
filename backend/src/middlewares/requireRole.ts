import { NextFunction, Request, Response } from 'express';
import { Role } from '../../generated/prisma';
import { ApiError } from '../utils/apiError';

export function requireRole(roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const userRole = req.user?.role;

    if (!userRole || !roles.includes(userRole)) {
      return next(new ApiError(403, 'No tienes permisos para ejecutar esta acción'));
    }

    return next();
  };
}