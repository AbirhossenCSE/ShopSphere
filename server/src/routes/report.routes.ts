import { Router } from 'express';
import {
  getDashboardSummary,
  getProfitLossReport,
  getBestSellersReport,
  getSlowMovingReport,
} from '../controllers/report.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Financial reports and profit analytics are restricted strictly to Owner
router.use(requireAuth, requireOwner);

router.get('/dashboard-summary', getDashboardSummary);
router.get('/profit-loss', getProfitLossReport);
router.get('/best-sellers', getBestSellersReport);
router.get('/slow-moving', getSlowMovingReport);

export default router;

