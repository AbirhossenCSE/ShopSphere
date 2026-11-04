import { Router } from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Category reading is open to all authenticated staff (salesmen need it for POS filtering)
router.get('/', requireAuth, getCategories);

// Category modifying is restricted to Owner
router.post('/', requireAuth, requireOwner, createCategory);
router.put('/:id', requireAuth, requireOwner, updateCategory);
router.delete('/:id', requireAuth, requireOwner, deleteCategory);

export default router;

