import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/apiError';
import { env } from '../config/env';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Custom ApiError
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: err.errorCode,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Zod Validation Error
  if (err instanceof ZodError) {
    const formattedErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const field = issue.path.join('.') || 'body';
      if (!formattedErrors[field]) {
        formattedErrors[field] = [];
      }
      formattedErrors[field].push(issue.message);
    }

    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Request payload validation failed',
      details: formattedErrors,
    });
    return;
  }

  // Mongoose Duplicate Key Error (E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    res.status(409).json({
      error: 'DUPLICATE_KEY',
      message: `A record with this ${field} already exists`,
    });
    return;
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    res.status(400).json({
      error: 'INVALID_ID',
      message: `Invalid ID format for ${err.path}`,
    });
    return;
  }

  // Mongoose Buffering Timeout / Connection Error
  if (err.name === 'MongooseError' && (err.message.includes('buffering timed out') || err.message.includes('disconnected'))) {
    res.status(503).json({
      error: 'DATABASE_DISCONNECTED',
      message: 'MongoDB database is not connected. Please ensure MongoDB is running or configure MONGODB_URI (e.g. MongoDB Atlas) in server/.env',
    });
    return;
  }

  // Generic / Unexpected Error
  console.error('[Unhandled Error]:', err);
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
}

