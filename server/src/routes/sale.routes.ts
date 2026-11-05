import { Router } from 'express';
import {
  createSale,
  getSales,
  getSaleById,
  getSaleByInvoice,
  voidSale,
} from '../controllers/sale.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// All sale endpoints require authentication
router.use(requireAuth);

router.post('/', createSale);
router.get('/', getSales);
router.get('/invoice/:invoiceNo', getSaleByInvoice);
router.get('/:id', getSaleById);

// Voiding a sale is restricted to Owner only
router.post('/:id/void', requireOwner, voidSale);

export default router;

