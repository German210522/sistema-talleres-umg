import { NextFunction, Request, Response } from 'express';

interface PaginationOptions {
  defaultLimit?: number;
  maxLimit?: number;
}

export function withPagination(options: PaginationOptions = {}) {
  const defaultLimit = options.defaultLimit ?? 20;
  const maxLimit = options.maxLimit ?? 100;

  return (req: Request, res: Response, next: NextFunction) => {
    const take = Math.min(Number(req.query.take ?? defaultLimit), maxLimit);
    const skip = Number(req.query.skip ?? 0);

    req.pagination = { take, skip };
    res.locals.pagination = { take, skip };

    next();
  };
}