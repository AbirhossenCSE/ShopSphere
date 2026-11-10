import { Router } from 'express';
import {
  createProductReturn,
  getProductReturns,
  deleteProductReturn,
} from '../controllers/productReturn.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Only authenticated staff can view/record returns; only owner can delete
router.use(requireAuth);

router.get('/', getProductReturns);
router.post('/', createProductReturn);
router.delete('/:id', requireOwner, deleteProductReturn);

export default router;

