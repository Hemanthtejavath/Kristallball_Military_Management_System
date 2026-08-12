import db from '../config/db.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

/**
 * POST /api/transfers
 * Creates an atomic cross-base transfer using database transactions.
 * Validates sufficient stock at source base before proceeding.
 */
export const createTransfer = async (req, res) => {
  const client = await db.getClient();
  try {
    const { sourceBaseId, destinationBaseId, equipmentTypeId, quantity, notes } = req.body;
    const userId = req.user.id;

    // Validation
    if (!sourceBaseId || !destinationBaseId || !equipmentTypeId || !quantity) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'sourceBaseId, destinationBaseId, equipmentTypeId, and quantity are required.',
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Quantity must be greater than 0.',
      });
    }

    if (sourceBaseId === destinationBaseId) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Source and destination bases must be different.',
      });
    }

    await client.query('BEGIN');

    // Check available stock at source base
    const stockQuery = `
      SELECT
        COALESCE((SELECT SUM(quantity) FROM purchases WHERE base_id = $1 AND equipment_type_id = $2), 0) +
        COALESCE((SELECT SUM(quantity) FROM transfers WHERE destination_base_id = $1 AND equipment_type_id = $2 AND status = 'COMPLETED'), 0) -
        COALESCE((SELECT SUM(quantity) FROM transfers WHERE source_base_id = $1 AND equipment_type_id = $2 AND status = 'COMPLETED'), 0) -
        COALESCE((SELECT SUM(quantity) FROM assignments WHERE base_id = $1 AND equipment_type_id = $2 AND status = 'ACTIVE'), 0) -
        COALESCE((SELECT SUM(quantity) FROM expenditures WHERE base_id = $1 AND equipment_type_id = $2), 0)
      AS available_stock;
    `;

    const stockResult = await client.query(stockQuery, [sourceBaseId, equipmentTypeId]);
    const availableStock = parseInt(stockResult.rows[0].available_stock) || 0;

    if (availableStock < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient Stock',
        message: `Source base has only ${availableStock} units available. Cannot transfer ${quantity}.`,
      });
    }

    // Insert transfer record
    const transferResult = await client.query(
      `INSERT INTO transfers (source_base_id, destination_base_id, equipment_type_id, quantity, status, notes, initiated_by, completed_at)
       VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6, CURRENT_TIMESTAMP)
       RETURNING *`,
      [sourceBaseId, destinationBaseId, equipmentTypeId, quantity, notes || null, userId]
    );

    const transfer = transferResult.rows[0];

    // Get names for audit log
    const sourceBase = await client.query('SELECT name FROM bases WHERE id = $1', [sourceBaseId]);
    const destBase = await client.query('SELECT name FROM bases WHERE id = $1', [destinationBaseId]);
    const equip = await client.query('SELECT name FROM equipment_types WHERE id = $1', [equipmentTypeId]);

    // Audit log
    await logAudit({
      userId,
      action: 'TRANSFER',
      entityType: 'transfer',
      entityId: transfer.id,
      details: `Transferred ${quantity}x ${equip.rows[0]?.name} from ${sourceBase.rows[0]?.name} to ${destBase.rows[0]?.name}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Transfer completed successfully',
      transfer: {
        id: transfer.id,
        sourceBaseId: transfer.source_base_id,
        destinationBaseId: transfer.destination_base_id,
        equipmentTypeId: transfer.equipment_type_id,
        quantity: transfer.quantity,
        status: transfer.status,
        notes: transfer.notes,
        initiatedBy: transfer.initiated_by,
        createdAt: transfer.created_at,
        completedAt: transfer.completed_at,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Transfer creation error:', error);
    return res.status(500).json({ error: 'Transfer Failed', message: error.message });
  } finally {
    client.release();
  }
};

/**
 * GET /api/transfers
 * Lists transfers with optional filters.
 */
export const getTransfers = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, status, startDate, endDate, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const query = `
      SELECT t.*, sb.name AS source_base_name, db.name AS destination_base_name,
             et.name AS equipment_name, et.category,
             u.full_name AS initiated_by_name
      FROM transfers t
      JOIN bases sb ON t.source_base_id = sb.id
      JOIN bases db ON t.destination_base_id = db.id
      JOIN equipment_types et ON t.equipment_type_id = et.id
      LEFT JOIN users u ON t.initiated_by = u.id
      WHERE ($1::int IS NULL OR t.source_base_id = $1 OR t.destination_base_id = $1)
        AND ($2::int IS NULL OR t.equipment_type_id = $2)
        AND ($3::text IS NULL OR t.status = $3)
        AND ($4::timestamp IS NULL OR t.created_at >= $4)
        AND ($5::timestamp IS NULL OR t.created_at <= $5)
      ORDER BY t.created_at DESC
      LIMIT $6 OFFSET $7;
    `;

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM transfers
      WHERE ($1::int IS NULL OR source_base_id = $1 OR destination_base_id = $1)
        AND ($2::int IS NULL OR equipment_type_id = $2)
        AND ($3::text IS NULL OR status = $3)
        AND ($4::timestamp IS NULL OR created_at >= $4)
        AND ($5::timestamp IS NULL OR created_at <= $5);
    `;

    const params = [
      baseId || null,
      equipmentTypeId || null,
      status || null,
      startDate || null,
      endDate || null,
    ];

    const [dataResult, countResult] = await Promise.all([
      db.query(query, [...params, parseInt(limit), offset]),
      db.query(countQuery, params),
    ]);

    return res.status(200).json({
      transfers: dataResult.rows.map(row => ({
        id: row.id,
        sourceBaseId: row.source_base_id,
        sourceBaseName: row.source_base_name,
        destinationBaseId: row.destination_base_id,
        destinationBaseName: row.destination_base_name,
        equipmentTypeId: row.equipment_type_id,
        equipmentName: row.equipment_name,
        category: row.category,
        quantity: row.quantity,
        status: row.status,
        notes: row.notes,
        initiatedByName: row.initiated_by_name,
        createdAt: row.created_at,
        completedAt: row.completed_at,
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
 * PATCH /api/transfers/:id/status
 * Updates transfer status (e.g., PENDING → IN_TRANSIT → COMPLETED).
 */
export const updateTransferStatus = async (req, res) => {
  const client = await db.getClient();
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    await client.query('BEGIN');

    const completedAt = status === 'COMPLETED' ? 'CURRENT_TIMESTAMP' : 'NULL';
    const result = await client.query(
      `UPDATE transfers SET status = $1, completed_at = ${completedAt}
       WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Transfer not found' });
    }

    await logAudit({
      userId: req.user.id,
      action: 'STATUS_CHANGE',
      entityType: 'transfer',
      entityId: parseInt(id),
      details: `Transfer #${id} status changed to ${status}`,
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Transfer status updated',
      transfer: result.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  } finally {
    client.release();
  }
};
