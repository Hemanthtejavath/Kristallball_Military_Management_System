import { Router } from 'express';
import { createPurchase, getPurchases } from '../controllers/purchaseController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { authorizeRoles, enforceBaseScope } from '../middlewares/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);

// GET — All authenticated users can view (base-scoped for non-admins)
router.get('/', enforceBaseScope, getPurchases);

// POST — Admin and Logistics Officers only
router.post('/', authorizeRoles('ADMIN', 'LOGISTICS_OFFICER'), createPurchase);

export default router;
