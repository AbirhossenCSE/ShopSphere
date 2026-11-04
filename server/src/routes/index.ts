import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import { requireDatabase } from '../middleware/database.middleware';

const router = Router();

router.use(healthRoutes);
router.use('/auth', requireDatabase, authRoutes);
router.use('/users', requireDatabase, userRoutes);

export default router;
