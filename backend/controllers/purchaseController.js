import db from '../config/db.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

/**
 * POST /api/purchases
 * Creates a new purchase record and logs it to audit trail.
 */
export const createPurchase = async (req, res) => {
  const client = await db.getClient();
  try {
    const { baseId, equipmentTypeId, quantity, unitCost, supplier, notes } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'baseId, equipmentTypeId, and quantity are required.',
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Quantity must be greater than 0.',
      });
    }

    await client.query('BEGIN');

    // Insert purchase record
    const purchaseResult = await client.query(
      `INSERT INTO purchases (base_id, equipment_type_id, quantity, unit_cost, supplier, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [baseId, equipmentTypeId, quantity, unitCost || 0, supplier || null, notes || null, userId]
    );

    const purchase = purchaseResult.rows[0];

    // Get names for audit log
    const baseResult = await client.query('SELECT name FROM bases WHERE id = $1', [baseId]);
    const equipResult = await client.query('SELECT name FROM equipment_types WHERE id = $1', [equipmentTypeId]);

    // Audit log
    await logAudit({
      userId,
      action: 'PURCHASE',
      entityType: 'purchase',
      entityId: purchase.id,
      details: `Purchased ${quantity}x ${equipResult.rows[0]?.name || equipmentTypeId} for ${baseResult.rows[0]?.name || baseId}${supplier ? ` from ${supplier}` : ''}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Purchase recorded successfully',
      purchase: {
        id: purchase.id,
        baseId: purchase.base_id,
        equipmentTypeId: purchase.equipment_type_id,
        quantity: purchase.quantity,
        unitCost: purchase.unit_cost,
        supplier: purchase.supplier,
        notes: purchase.notes,
        createdBy: purchase.created_by,
        createdAt: purchase.created_at,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Purchase creation error:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  } finally {
    client.release();
  }
};

/**
 * GET /api/purchases
 * Lists purchases with optional filters.
 * Query params: baseId, equipmentTypeId, startDate, endDate, page, limit
 */
export const getPurchases = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, startDate, endDate, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const query = `
      SELECT p.*, b.name AS base_name, et.name AS equipment_name, et.category,
             u.full_name AS created_by_name
      FROM purchases p
      JOIN bases b ON p.base_id = b.id
      JOIN equipment_types et ON p.equipment_type_id = et.id
      LEFT JOIN users u ON p.created_by = u.id
      WHERE ($1::int IS NULL OR p.base_id = $1)
        AND ($2::int IS NULL OR p.equipment_type_id = $2)
        AND ($3::timestamp IS NULL OR p.created_at >= $3)
        AND ($4::timestamp IS NULL OR p.created_at <= $4)
      ORDER BY p.created_at DESC
      LIMIT $5 OFFSET $6;
    `;

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM purchases
      WHERE ($1::int IS NULL OR base_id = $1)
        AND ($2::int IS NULL OR equipment_type_id = $2)
        AND ($3::timestamp IS NULL OR created_at >= $3)
        AND ($4::timestamp IS NULL OR created_at <= $4);
    `;

    const params = [
      baseId || null,
      equipmentTypeId || null,
      startDate || null,
      endDate || null,
    ];

    const [dataResult, countResult] = await Promise.all([
      db.query(query, [...params, parseInt(limit), offset]),
      db.query(countQuery, params),
    ]);

    return res.status(200).json({
      purchases: dataResult.rows.map(row => ({
        id: row.id,
        baseId: row.base_id,
        baseName: row.base_name,
        equipmentTypeId: row.equipment_type_id,
        equipmentName: row.equipment_name,
        category: row.category,
        quantity: row.quantity,
        unitCost: row.unit_cost,
        supplier: row.supplier,
        notes: row.notes,
        createdByName: row.created_by_name,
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
