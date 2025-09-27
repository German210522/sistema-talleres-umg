import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      email: string;
      role: string;
    };
    pagination?: {
      take: number;
      skip: number;
    };
  }
}