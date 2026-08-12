import db from '../config/db.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

/**
 * POST /api/expenditures
 * Records expended assets (e.g., spent ammunition) with audit logging.
 */
export const createExpenditure = async (req, res) => {
  const client = await db.getClient();
  try {
    const { baseId, equipmentTypeId, quantity, reason } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity || !reason) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'baseId, equipmentTypeId, quantity, and reason are required.',
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Quantity must be greater than 0.',
      });
    }

    await client.query('BEGIN');

    // Check available stock
    const stockQuery = `
      SELECT
        COALESCE((SELECT SUM(quantity) FROM purchases WHERE base_id = $1 AND equipment_type_id = $2), 0) +
        COALESCE((SELECT SUM(quantity) FROM transfers WHERE destination_base_id = $1 AND equipment_type_id = $2 AND status = 'COMPLETED'), 0) -
        COALESCE((SELECT SUM(quantity) FROM transfers WHERE source_base_id = $1 AND equipment_type_id = $2 AND status = 'COMPLETED'), 0) -
        COALESCE((SELECT SUM(quantity) FROM assignments WHERE base_id = $1 AND equipment_type_id = $2 AND status = 'ACTIVE'), 0) -
        COALESCE((SELECT SUM(quantity) FROM expenditures WHERE base_id = $1 AND equipment_type_id = $2), 0)
      AS available_stock;
    `;
    const stockResult = await client.query(stockQuery, [baseId, equipmentTypeId]);
    const available = parseInt(stockResult.rows[0].available_stock) || 0;

    if (available < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient Stock',
        message: `Only ${available} units available. Cannot expend ${quantity}.`,
      });
    }

    const result = await client.query(
      `INSERT INTO expenditures (base_id, equipment_type_id, quantity, reason, expended_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [baseId, equipmentTypeId, quantity, reason, userId]
    );

    const expenditure = result.rows[0];

    // Get names for audit
    const baseName = (await client.query('SELECT name FROM bases WHERE id = $1', [baseId])).rows[0]?.name;
    const equipName = (await client.query('SELECT name FROM equipment_types WHERE id = $1', [equipmentTypeId])).rows[0]?.name;

    await logAudit({
      userId,
      action: 'EXPENDITURE',
      entityType: 'expenditure',
      entityId: expenditure.id,
      details: `Expended ${quantity}x ${equipName} at ${baseName} — ${reason}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Expenditure recorded successfully',
      expenditure: {
        id: expenditure.id,
        baseId: expenditure.base_id,
        equipmentTypeId: expenditure.equipment_type_id,
        quantity: expenditure.quantity,
        reason: expenditure.reason,
        expendedBy: expenditure.expended_by,
        createdAt: expenditure.created_at,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  } finally {
    client.release();
  }
};

/**
 * GET /api/expenditures
 * Lists expenditures with optional filters.
 */
export const getExpenditures = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, startDate, endDate, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const query = `
      SELECT e.*, b.name AS base_name, et.name AS equipment_name, et.category,
             u.full_name AS expended_by_name
      FROM expenditures e
      JOIN bases b ON e.base_id = b.id
      JOIN equipment_types et ON e.equipment_type_id = et.id
      LEFT JOIN users u ON e.expended_by = u.id
      WHERE ($1::int IS NULL OR e.base_id = $1)
        AND ($2::int IS NULL OR e.equipment_type_id = $2)
        AND ($3::timestamp IS NULL OR e.created_at >= $3)
        AND ($4::timestamp IS NULL OR e.created_at <= $4)
      ORDER BY e.created_at DESC
      LIMIT $5 OFFSET $6;
    `;

    const countQuery = `
      SELECT COUNT(*) AS total FROM expenditures
      WHERE ($1::int IS NULL OR base_id = $1)
        AND ($2::int IS NULL OR equipment_type_id = $2)
        AND ($3::timestamp IS NULL OR created_at >= $3)
        AND ($4::timestamp IS NULL OR created_at <= $4);
    `;

    const params = [baseId || null, equipmentTypeId || null, startDate || null, endDate || null];

    const [dataResult, countResult] = await Promise.all([
      db.query(query, [...params, parseInt(limit), offset]),
      db.query(countQuery, params),
    ]);

    return res.status(200).json({
      expenditures: dataResult.rows.map(row => ({
        id: row.id,
        baseId: row.base_id,
        baseName: row.base_name,
        equipmentTypeId: row.equipment_type_id,
        equipmentName: row.equipment_name,
        category: row.category,
        quantity: row.quantity,
        reason: row.reason,
        expendedByName: row.expended_by_name,
        createdAt: row.created_at,
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        totalPages: Math.ceil(countResult.rows[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};
