import db from '../config/db.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

/**
 * POST /api/assignments
 * Assigns assets to personnel with audit logging.
 */
export const createAssignment = async (req, res) => {
  const client = await db.getClient();
  try {
    const { baseId, equipmentTypeId, quantity, assignedTo, purpose } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity || !assignedTo) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'baseId, equipmentTypeId, quantity, and assignedTo are required.',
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
        message: `Only ${available} units available for assignment. Cannot assign ${quantity}.`,
      });
    }

    const result = await client.query(
      `INSERT INTO assignments (base_id, equipment_type_id, quantity, assigned_to, purpose, assigned_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [baseId, equipmentTypeId, quantity, assignedTo, purpose || null, userId]
    );

    const assignment = result.rows[0];

    // Get names for audit
    const baseName = (await client.query('SELECT name FROM bases WHERE id = $1', [baseId])).rows[0]?.name;
    const equipName = (await client.query('SELECT name FROM equipment_types WHERE id = $1', [equipmentTypeId])).rows[0]?.name;

    await logAudit({
      userId,
      action: 'ASSIGNMENT',
      entityType: 'assignment',
      entityId: assignment.id,
      details: `Assigned ${quantity}x ${equipName} to ${assignedTo} at ${baseName}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Assignment recorded successfully',
      assignment: {
        id: assignment.id,
        baseId: assignment.base_id,
        equipmentTypeId: assignment.equipment_type_id,
        quantity: assignment.quantity,
        assignedTo: assignment.assigned_to,
        purpose: assignment.purpose,
        status: assignment.status,
        assignedBy: assignment.assigned_by,
        createdAt: assignment.created_at,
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
 * GET /api/assignments
 * Lists assignments with optional filters.
 */
export const getAssignments = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const query = `
      SELECT a.*, b.name AS base_name, et.name AS equipment_name, et.category,
             u.full_name AS assigned_by_name
      FROM assignments a
      JOIN bases b ON a.base_id = b.id
      JOIN equipment_types et ON a.equipment_type_id = et.id
      LEFT JOIN users u ON a.assigned_by = u.id
      WHERE ($1::int IS NULL OR a.base_id = $1)
        AND ($2::int IS NULL OR a.equipment_type_id = $2)
        AND ($3::text IS NULL OR a.status = $3)
      ORDER BY a.created_at DESC
      LIMIT $4 OFFSET $5;
    `;

    const countQuery = `
      SELECT COUNT(*) AS total FROM assignments
      WHERE ($1::int IS NULL OR base_id = $1)
        AND ($2::int IS NULL OR equipment_type_id = $2)
        AND ($3::text IS NULL OR status = $3);
    `;

    const params = [baseId || null, equipmentTypeId || null, status || null];

    const [dataResult, countResult] = await Promise.all([
      db.query(query, [...params, parseInt(limit), offset]),
      db.query(countQuery, params),
    ]);

    return res.status(200).json({
      assignments: dataResult.rows.map(row => ({
        id: row.id,
        baseId: row.base_id,
        baseName: row.base_name,
        equipmentTypeId: row.equipment_type_id,
        equipmentName: row.equipment_name,
        category: row.category,
        quantity: row.quantity,
        assignedTo: row.assigned_to,
        purpose: row.purpose,
        status: row.status,
        assignedByName: row.assigned_by_name,
        createdAt: row.created_at,
        returnedAt: row.returned_at,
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

/**
 * PATCH /api/assignments/:id/return
 * Marks an assignment as returned.
 */
export const returnAssignment = async (req, res) => {
  const client = await db.getClient();
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE assignments SET status = 'RETURNED', returned_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'ACTIVE' RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Active assignment not found' });
    }

    await logAudit({
      userId: req.user.id,
      action: 'STATUS_CHANGE',
      entityType: 'assignment',
      entityId: parseInt(id),
      details: `Assignment #${id} marked as RETURNED — ${result.rows[0].quantity}x returned by ${result.rows[0].assigned_to}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Assignment returned successfully',
      assignment: result.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  } finally {
    client.release();
  }
};
