import { Router } from 'express';
import { getAuditLogs } from '../controllers/auditLog.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// Restricted strictly to Owner
router.use(requireAuth, requireOwner);

router.get('/', getAuditLogs);

export default router;

