import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getExpiryAlerts,
  setProductClearance,
} from '../controllers/product.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Expiry alerts & product listing (accessible to all authenticated staff)
router.get('/expiry/alerts', requireAuth, getExpiryAlerts);
router.get('/', requireAuth, getProducts);
router.get('/:id', requireAuth, getProductById);

// Product modifying (Create, Update, Deactivate, Set Clearance) is restricted to Owner
router.post('/', requireAuth, requireOwner, createProduct);
router.patch('/:id/clearance', requireAuth, requireOwner, setProductClearance);
router.put('/:id', requireAuth, requireOwner, updateProduct);
router.delete('/:id', requireAuth, requireOwner, deleteProduct);

export default router;

