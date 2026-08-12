import { Router } from 'express';
import { createAssignment, getAssignments, returnAssignment } from '../controllers/assignmentController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { authorizeRoles, enforceBaseScope } from '../middlewares/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);

// GET — All authenticated users can view (base-scoped)
router.get('/', enforceBaseScope, getAssignments);

// POST — Admin and Base Commanders only
router.post('/', authorizeRoles('ADMIN', 'BASE_COMMANDER'), enforceBaseScope, createAssignment);

// PATCH — Return an assignment
router.patch('/:id/return', authorizeRoles('ADMIN', 'BASE_COMMANDER'), returnAssignment);

export default router;
