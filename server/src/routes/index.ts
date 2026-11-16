import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import categoryRoutes from './category.routes';
import productRoutes from './product.routes';
import inventoryRoutes from './inventory.routes';
import supplierRoutes from './supplier.routes';
import purchaseOrderRoutes from './purchaseOrder.routes';
import saleRoutes from './sale.routes';
import reportRoutes from './report.routes';
import auditLogRoutes from './auditLog.routes';
import restockRequestRoutes from './restockRequest.routes';
import productReturnRoutes from './productReturn.routes';
import settingRoutes from './setting.routes';
import customerRoutes from './customer.routes';
import { requireDatabase } from '../middleware/database.middleware';

const router = Router();

router.use(healthRoutes);
router.use('/auth', requireDatabase, authRoutes);
router.use('/users', requireDatabase, userRoutes);
router.use('/categories', requireDatabase, categoryRoutes);
router.use('/products', requireDatabase, productRoutes);
router.use('/inventory', requireDatabase, inventoryRoutes);
router.use('/suppliers', requireDatabase, supplierRoutes);
router.use('/purchase-orders', requireDatabase, purchaseOrderRoutes);
router.use('/restock-requests', requireDatabase, restockRequestRoutes);
router.use('/sales', requireDatabase, saleRoutes);
router.use('/customers', requireDatabase, customerRoutes);
router.use('/reports', requireDatabase, reportRoutes);
router.use('/returns', requireDatabase, productReturnRoutes);
router.use('/audit-logs', requireDatabase, auditLogRoutes);
router.use('/settings', requireDatabase, settingRoutes);

export default router;
