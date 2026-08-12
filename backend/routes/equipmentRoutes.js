import { Router } from 'express';
import db from '../config/db.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

/**
 * GET /api/equipment-types
 * Returns all equipment types. Used for dropdown selectors in the frontend.
 * Optional query param: category (WEAPON, VEHICLE, AMMUNITION)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { category } = req.query;

    let query = 'SELECT id, name, category, description FROM equipment_types';
    const params = [];

    if (category) {
      query += ' WHERE category = $1';
      params.push(category);
    }

    query += ' ORDER BY category, name';

    const result = await db.query(query, params);
    return res.status(200).json({ equipmentTypes: result.rows });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

export default router;
