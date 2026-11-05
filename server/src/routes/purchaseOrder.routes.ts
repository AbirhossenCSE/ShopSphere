import { Router } from 'express';
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receiveGoods,
} from '../controllers/purchaseOrder.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Restricted to Owner
router.use(requireAuth, requireOwner);

router.get('/', getPurchaseOrders);
router.get('/:id', getPurchaseOrderById);
router.post('/', createPurchaseOrder);
router.patch('/:id/status', updatePurchaseOrderStatus);
router.post('/:id/receive', receiveGoods);

export default router;
