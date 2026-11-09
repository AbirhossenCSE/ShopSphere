import { Router } from 'express';
import {
  getRestockRequests,
  createRestockRequest,
  reviewRestockRequest,
  fulfillRestockRequest,
} from '../controllers/restockRequest.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Viewing and creating restock requests is available to all authenticated staff
router.get('/', requireAuth, getRestockRequests);
router.post('/', requireAuth, createRestockRequest);

// Reviewing (Approve/Reject) and Fulfilling (Replenishing Stock) is restricted to Owner
router.patch('/:id/review', requireAuth, requireOwner, reviewRestockRequest);
router.post('/:id/fulfill', requireAuth, requireOwner, fulfillRestockRequest);

export default router;

