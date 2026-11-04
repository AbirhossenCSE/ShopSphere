import { Router } from 'express';
import {
  getSalesmen,
  getSalesmanById,
  createSalesman,
  updateSalesman,
} from '../controllers/user.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// All staff/user management endpoints are restricted to the shop Owner
router.use(requireAuth, requireOwner);

router.get('/', getSalesmen);
router.post('/', createSalesman);
router.get('/:id', getSalesmanById);
router.patch('/:id', updateSalesman);

export default router;

