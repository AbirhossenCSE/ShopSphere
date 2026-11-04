import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Products reading is open to authenticated staff (purchase price is stripped for non-owners)
router.get('/', requireAuth, getProducts);
router.get('/:id', requireAuth, getProductById);

// Product modifying (Create, Update, Deactivate) is restricted to Owner
router.post('/', requireAuth, requireOwner, createProduct);
router.put('/:id', requireAuth, requireOwner, updateProduct);
router.delete('/:id', requireAuth, requireOwner, deleteProduct);

export default router;

