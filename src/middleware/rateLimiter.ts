import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const rateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    errorCode: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests from this IP. Please try again after a minute.',
    details: [],
  },
  skip: (req) => req.path === '/health',
});
