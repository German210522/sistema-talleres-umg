import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().transform(Number).default('4000'),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('1h'),
  JWT_ISSUER: z.string().default('umg-backend'),
  JWT_AUDIENCE: z.string().default('umg-workshops'),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  EMAIL_FROM: z.string().email(),
  SMTP_HOST: z.string(),
  SMTP_PORT: z.string().transform(Number),
  SMTP_USER: z.string(),
  SMTP_PASS: z.string(),
  FRONTEND_URL: z.string().url(),
  STORAGE_BASE_PATH: z.string(),
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('60000'),
  RATE_LIMIT_MAX: z.string().transform(Number).default('100'),
  AUTH_SENSITIVE_RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('900000'),
  AUTH_SENSITIVE_RATE_LIMIT_MAX: z.string().transform(Number).default('5'),
  PASSWORD_RESET_RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('900000'),
  PASSWORD_RESET_RATE_LIMIT_MAX: z.string().transform(Number).default('3'),
  MAX_ACTIVE_REFRESH_TOKENS: z.string().transform(Number).default('5'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;