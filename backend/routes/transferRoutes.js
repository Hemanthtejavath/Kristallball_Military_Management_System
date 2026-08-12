import { Router } from 'express';
import { createTransfer, getTransfers, updateTransferStatus } from '../controllers/transferController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { authorizeRoles, enforceBaseScope } from '../middlewares/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);

// GET — All authenticated users can view (base-scoped for non-admins)
router.get('/', enforceBaseScope, getTransfers);

// POST — Admin and Logistics Officers only
router.post('/', authorizeRoles('ADMIN', 'LOGISTICS_OFFICER'), createTransfer);

// PATCH — Update transfer status (Admin and Logistics)
router.patch('/:id/status', authorizeRoles('ADMIN', 'LOGISTICS_OFFICER'), updateTransferStatus);

export default router;
