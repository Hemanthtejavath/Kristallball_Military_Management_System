import { Router } from 'express';
import { createExpenditure, getExpenditures } from '../controllers/expenditureController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { authorizeRoles, enforceBaseScope } from '../middlewares/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);

// GET — All authenticated users can view (base-scoped)
router.get('/', enforceBaseScope, getExpenditures);

// POST — Admin and Base Commanders only
router.post('/', authorizeRoles('ADMIN', 'BASE_COMMANDER'), enforceBaseScope, createExpenditure);

export default router;
