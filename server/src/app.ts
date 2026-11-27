import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import apiRoutes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';

export function createApp(): Application {
  const app = express();

  // Trust proxy for reverse proxies (e.g. Vercel, Nginx) so client IP is accurately captured
  app.set('trust proxy', 1);

  // Security Middleware
  app.use(helmet());

  // Strict CORS Configuration
  const allowedOrigins = new Set<string>([
    'https://client-superswart.vercel.app',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
  ]);

  if (env.CLIENT_URL) {
    allowedOrigins.add(env.CLIENT_URL.replace(/\/+$/, ''));
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
        if (!origin) return callback(null, true);

        const cleanOrigin = origin.replace(/\/+$/, '');

        // 1. Check exact allowed whitelist
        if (allowedOrigins.has(cleanOrigin)) {
          return callback(null, true);
        }

        // 2. Allow only this project's scoped Vercel deployments (prevents third-party .vercel.app abuse)
        const isProjectScopedVercel =
          /^https:\/\/client(-[a-zA-Z0-9_-]+)?-hossenabir694-8414s-projects\.vercel\.app$/.test(cleanOrigin);
        if (isProjectScopedVercel) {
          return callback(null, true);
        }

        // 3. In development mode, allow any local port on localhost or 127.0.0.1
        if (env.NODE_ENV === 'development' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin)) {
          return callback(null, true);
        }

        // Deny all other origins safely
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-idempotency-key'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Root endpoint
  app.get('/', (_req, res) => {
    res.json({
      name: 'ShopSphere Supershop API',
      version: '1.0.0',
      status: 'active',
      health: '/api/health',
    });
  });

  // Mount API Routes
  app.use('/api', apiRoutes);

  // 404 Handler
  app.use(notFoundHandler);

  // Error Handler
  app.use(errorHandler);

  return app;
}

