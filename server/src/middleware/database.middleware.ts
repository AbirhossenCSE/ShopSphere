import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { ApiError } from '../utils/apiError';

export function requireDatabase(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState !== 1) {
    return next(
      new ApiError(
        503,
        'DATABASE_DISCONNECTED',
        'MongoDB is not connected. Please provide a valid MONGODB_URI in server/.env (e.g. MongoDB Atlas) and restart the server.'
      )
    );
  }
  next();
}

