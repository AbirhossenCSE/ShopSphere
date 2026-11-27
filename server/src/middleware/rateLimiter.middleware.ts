import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

/**
 * Authentication Rate Limiter
 * Guards /api/auth/login against brute-force password guessing and credential stuffing.
 * Allows 10 failed login attempts per 15-minute window per IP in production.
 * Successful logins reset/skip the counter so legitimate users are never locked out.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.NODE_ENV === 'test' ? 50 : 10, // 10 failed attempts in production, relaxed in test
  standardHeaders: true, // sets RateLimit (combined draft-7) and draft-6 headers
  legacyHeaders: true, // sets X-RateLimit-Limit and X-RateLimit-Remaining
  skipSuccessfulRequests: true, // Only failed login attempts consume quota
  message: {
    error: 'TOO_MANY_REQUESTS',
    message: 'Too many failed login attempts from this IP address. Please try again after 15 minutes.',
  },
  statusCode: 429,
});

/**
 * General API Rate Limiter
 * Mitigates volumetric DoS by limiting requests to 300 per minute per IP.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: env.NODE_ENV === 'test' ? 1000 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_REQUESTS',
    message: 'Too many requests from this IP. Please slow down.',
  },
  statusCode: 429,
});
