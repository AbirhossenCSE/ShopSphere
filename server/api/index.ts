import { createApp } from '../src/app';
import { connectDatabase } from '../src/config/database';
import { ensureDefaultOwner } from '../src/utils/initOwner';
import mongoose from 'mongoose';

const app = createApp();
let ownerInitialized = false;

async function ensureConnected() {
  if (mongoose.connection.readyState !== 1) {
    await connectDatabase();
  }
  if (mongoose.connection.readyState === 1 && !ownerInitialized) {
    await ensureDefaultOwner();
    ownerInitialized = true;
  }
}

export default async function handler(req: any, res: any) {
  try {
    await ensureConnected();
  } catch (err) {
    console.error('[Vercel Serverless] DB connection error:', err);
  }
  return app(req, res);
}
