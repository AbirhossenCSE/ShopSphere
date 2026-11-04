import { Router } from 'express';
import {
  getLowStockProducts,
  adjustStock,
  getStockMovements,
  getInventorySummary,
} from '../controllers/inventory.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// All inventory tracking and manual stock adjustment endpoints are restricted to Owner
router.use(requireAuth, requireOwner);

router.get('/summary', getInventorySummary);
router.get('/low-stock', getLowStockProducts);
router.post('/adjust', adjustStock);
router.get('/movements', getStockMovements);

export default router;

