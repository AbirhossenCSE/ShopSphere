import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import categoryRoutes from './category.routes';
import productRoutes from './product.routes';
import inventoryRoutes from './inventory.routes';
import { requireDatabase } from '../middleware/database.middleware';

const router = Router();

router.use(healthRoutes);
router.use('/auth', requireDatabase, authRoutes);
router.use('/users', requireDatabase, userRoutes);
router.use('/categories', requireDatabase, categoryRoutes);
router.use('/products', requireDatabase, productRoutes);
router.use('/inventory', requireDatabase, inventoryRoutes);

export default router;
