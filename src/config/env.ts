import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const numberFromEnv = (name: string, defaultValue: string) =>
  z
    .string()
    .default(defaultValue)
    .transform(Number)
    .refine((value) => Number.isFinite(value), `${name} must be a number`);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: numberFromEnv('PORT', '3000'),
  API_PREFIX: z.string().default('/api'),
  CORS_ORIGIN: z.string().default('*'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  ENRICHMENT_SERVICE_URL: z.string().url().default('http://localhost:4000'),
  ENRICHMENT_TIMEOUT_MS: numberFromEnv('ENRICHMENT_TIMEOUT_MS', '5000'),

  RETRY_MAX_ATTEMPTS: numberFromEnv('RETRY_MAX_ATTEMPTS', '3'),
  RETRY_BASE_DELAY_MS: numberFromEnv('RETRY_BASE_DELAY_MS', '300'),
  RETRY_MAX_DELAY_MS: numberFromEnv('RETRY_MAX_DELAY_MS', '5000'),

  CB_FAILURE_THRESHOLD: numberFromEnv('CB_FAILURE_THRESHOLD', '50'),
  CB_RESET_TIMEOUT_MS: numberFromEnv('CB_RESET_TIMEOUT_MS', '30000'),
  CB_HALF_OPEN_SUCCESS_THRESHOLD: numberFromEnv('CB_HALF_OPEN_SUCCESS_THRESHOLD', '2'),
  CB_TIMEOUT_MS: numberFromEnv('CB_TIMEOUT_MS', '5000'),
  CB_VOLUME_THRESHOLD: numberFromEnv('CB_VOLUME_THRESHOLD', '5'),

  RATE_LIMIT_WINDOW_MS: numberFromEnv('RATE_LIMIT_WINDOW_MS', '60000'),
  RATE_LIMIT_MAX_REQUESTS: numberFromEnv('RATE_LIMIT_MAX_REQUESTS', '100'),

  LOG_LEVEL: z.string().default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment variables:');
  // eslint-disable-next-line no-console
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
