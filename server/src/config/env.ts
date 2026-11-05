import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopsphere_supershop',
  JWT_SECRET: process.env.JWT_SECRET || 'super_secret_jwt_key_supershop_min_32_characters_long',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  DEFAULT_OWNER_EMAIL: process.env.DEFAULT_OWNER_EMAIL || 'owner@shopsphere.com',
  DEFAULT_OWNER_PASSWORD: process.env.DEFAULT_OWNER_PASSWORD || 'owner123456',
  DEFAULT_OWNER_NAME: process.env.DEFAULT_OWNER_NAME || 'SuperShop Owner',
  DEFAULT_OWNER_PHONE: process.env.DEFAULT_OWNER_PHONE || '01700000000',
};
