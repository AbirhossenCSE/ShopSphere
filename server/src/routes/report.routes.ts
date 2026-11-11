import { Router } from 'express';
import {
  getDashboardSummary,
  getProfitLossReport,
  getBestSellersReport,
  getSlowMovingReport,
  getProductProfitsReport,
  getStockAdditionsReport,
  getDamagesReport,
  getFinancialOverviewReport,
  getStaffSalesReturnAudit,
} from '../controllers/report.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Financial reports and profit analytics are restricted strictly to Owner
router.use(requireAuth, requireOwner);

router.get('/dashboard-summary', getDashboardSummary);
router.get('/profit-loss', getProfitLossReport);
router.get('/best-sellers', getBestSellersReport);
router.get('/slow-moving', getSlowMovingReport);
router.get('/product-profits', getProductProfitsReport);
router.get('/stock-additions', getStockAdditionsReport);
router.get('/damages', getDamagesReport);
router.get('/financial-overview', getFinancialOverviewReport);
router.get('/staff-audit', getStaffSalesReturnAudit);

export default router;

