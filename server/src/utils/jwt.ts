import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '@shopsphere/shared';

export interface TokenPayload {
  userId: string;
  role: UserRole;
  email: string;
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
}

