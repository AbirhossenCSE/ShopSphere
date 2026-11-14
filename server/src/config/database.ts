import dns from 'dns';
if (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'production') {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch (e) {}
}

import mongoose from 'mongoose';
import { env } from './env';

export async function connectDatabase(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    return true;
  }
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
    console.log(`[Database] MongoDB connected successfully to ${mongoose.connection.host}`);
    return true;
  } catch (error: any) {
    console.error(`[Database] MongoDB connection failed: ${error.message}`);
    return false;
  }
}

export function getDatabaseStatus(): { isConnected: boolean; state: string } {
  const stateNames: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    isConnected: readyState === 1,
    state: stateNames[readyState] || 'unknown',
  };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[Database] MongoDB disconnected');
  }
}

