import { Router } from 'express';
import { getStoreSettings, updateStoreSettings } from '../controllers/setting.controller';
import { requireAuth, requireOwner } from '../middleware/auth.middleware';

const router = Router();

// GET /api/settings - Fetch current settings (public or authenticated)
router.get('/', getStoreSettings);

// PUT /api/settings - Update settings (Owner only)
router.put('/', requireAuth, requireOwner, updateStoreSettings);

export default router;

