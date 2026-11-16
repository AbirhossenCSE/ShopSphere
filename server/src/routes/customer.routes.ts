import { Router } from 'express';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';
import {
  getCustomers,
  getCustomerByPhone,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customer.controller';

const router = Router();

router.use(requireAuth);

router.get('/', getCustomers);
router.get('/by-phone/:phone', getCustomerByPhone);
router.get('/:id', getCustomerById);
router.post('/', createCustomer);
router.put('/:id', updateCustomer);
router.delete('/:id', requireOwner, deleteCustomer);

export default router;
