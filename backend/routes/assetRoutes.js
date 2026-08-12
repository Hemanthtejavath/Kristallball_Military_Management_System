import { Router } from 'express';
import { getDashboardMetrics, getAssetSummary, getRecentActivity } from '../controllers/assetController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { enforceBaseScope } from '../middlewares/rbacMiddleware.js';

const router = Router();

// All asset routes require authentication and base scope enforcement
router.use(authenticateToken, enforceBaseScope);

router.get('/dashboard', getDashboardMetrics);
router.get('/summary', getAssetSummary);
router.get('/recent-activity', getRecentActivity);

export default router;
