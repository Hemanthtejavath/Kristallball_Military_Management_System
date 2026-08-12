import { Router } from 'express';
import db from '../config/db.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

/**
 * GET /api/bases
 * Returns all military bases. Used for dropdown selectors in the frontend.
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, location FROM bases ORDER BY name');
    return res.status(200).json({ bases: result.rows });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

export default router;
