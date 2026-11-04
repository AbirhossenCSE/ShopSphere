import bcrypt from 'bcryptjs';
import { User } from '../models/user.model';
import { env } from '../config/env';

export async function ensureDefaultOwner(): Promise<void> {
  try {
    const ownerExists = await User.findOne({ role: 'owner' });
    if (!ownerExists) {
      console.log('[Auth] No owner found in database. Initializing default owner account...');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(env.DEFAULT_OWNER_PASSWORD, salt);

      await User.create({
        name: env.DEFAULT_OWNER_NAME,
        phone: env.DEFAULT_OWNER_PHONE,
        email: env.DEFAULT_OWNER_EMAIL.toLowerCase(),
        passwordHash,
        role: 'owner',
        isActive: true,
      });

      console.log(`[Auth] Default owner created: ${env.DEFAULT_OWNER_EMAIL} / ${env.DEFAULT_OWNER_PASSWORD}`);
    }
  } catch (error: any) {
    console.error(`[Auth] Failed to initialize default owner: ${error.message}`);
  }
}

