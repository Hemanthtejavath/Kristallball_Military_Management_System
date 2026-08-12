import { Router } from 'express';
import { login, getProfile, register } from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/rbacMiddleware.js';

const router = Router();

// Public routes
router.post('/login', login);

// Protected routes
router.get('/me', authenticateToken, getProfile);
router.post('/register', authenticateToken, authorizeRoles('ADMIN'), register);

export default router;
