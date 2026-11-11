import { Router } from 'express';
import {
  createSale,
  getSales,
  getSaleById,
  getSaleByInvoice,
  voidSale,
  returnSaleItems,
} from '../controllers/sale.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// All sale endpoints require authentication
router.use(requireAuth);

router.post('/', createSale);
router.get('/', getSales);
router.get('/invoice/:invoiceNo', getSaleByInvoice);
router.get('/:id', getSaleById);

// Return individual or multiple items from sale
router.post('/:id/return', returnSaleItems);

// Voiding a sale entirely is restricted to Owner only
router.post('/:id/void', requireOwner, voidSale);

export default router;

