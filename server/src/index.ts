import dns from 'dns';
// Resolve MongoDB Atlas SRV records reliably regardless of local ISP DNS limitations (Local dev only)
if (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'production') {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch (e) {}
}

import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { ensureDefaultOwner } from './utils/initOwner';

async function bootstrap() {
  const app = createApp();
  const server = http.createServer(app);

  // Attempt database connection
  const dbConnected = await connectDatabase();
  if (dbConnected) {
    await ensureDefaultOwner();
  }

  server.listen(env.PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 ShopSphere Supershop API running in ${env.NODE_ENV} mode`);
    console.log(`📡 URL: http://localhost:${env.PORT}`);
    console.log(`🩺 Health: http://localhost:${env.PORT}/api/health`);
    console.log(`===============================================`);
  });

  const handleShutdown = async (signal: string) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      await disconnectDatabase();
      process.exit(0);
    });

    setTimeout(() => {
      console.error('[Server] Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGINT', () => handleShutdown('SIGINT'));
  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]:', err);
  process.exit(1);
});
