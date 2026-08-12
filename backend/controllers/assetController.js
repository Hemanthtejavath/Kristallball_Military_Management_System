import db from '../config/db.js';

/**
 * GET /api/assets/dashboard
 * Dynamic inventory calculation using CTEs.
 * Computes: Opening Balance, Net Movement, Assigned, Expended, Closing Balance.
 *
 * Query params: baseId, equipmentTypeId, startDate, endDate
 */
export const getDashboardMetrics = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, startDate, endDate } = req.query;

    const query = `
      WITH purchase_total AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM purchases
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
      ),
      purchase_period AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM purchases
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3)
          AND ($4::timestamp IS NULL OR created_at <= $4)
      ),
      purchase_before AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM purchases
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at < $3)
      ),
      transfer_in_total AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR destination_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
      ),
      transfer_in_period AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR destination_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3)
          AND ($4::timestamp IS NULL OR created_at <= $4)
      ),
      transfer_in_before AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR destination_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at < $3)
      ),
      transfer_out_total AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR source_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
      ),
      transfer_out_period AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR source_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3)
          AND ($4::timestamp IS NULL OR created_at <= $4)
      ),
      transfer_out_before AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM transfers
        WHERE status = 'COMPLETED'
          AND ($1::int IS NULL OR source_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at < $3)
      ),
      assignment_total AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM assignments
        WHERE status = 'ACTIVE'
          AND ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
      ),
      assignment_period AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM assignments
        WHERE status = 'ACTIVE'
          AND ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3)
          AND ($4::timestamp IS NULL OR created_at <= $4)
      ),
      assignment_before AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM assignments
        WHERE status = 'ACTIVE'
          AND ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at < $3)
      ),
      expenditure_total AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM expenditures
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
      ),
      expenditure_period AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM expenditures
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3)
          AND ($4::timestamp IS NULL OR created_at <= $4)
      ),
      expenditure_before AS (
        SELECT COALESCE(SUM(quantity), 0) AS total
        FROM expenditures
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at < $3)
      )
      SELECT
        -- Opening balance (all activity before start date)
        (pb.total + tib.total - tob.total - ab.total - eb.total) AS opening_balance,
        -- Period activity
        pp.total AS purchases,
        tip.total AS transfers_in,
        top_p.total AS transfers_out,
        (pp.total + tip.total - top_p.total) AS net_movement,
        asp.total AS assigned,
        ep.total AS expended,
        -- Closing balance
        (pb.total + tib.total - tob.total - ab.total - eb.total
         + pp.total + tip.total - top_p.total - asp.total - ep.total) AS closing_balance,
        -- All-time totals
        pt.total AS total_purchases,
        tit.total AS total_transfers_in,
        tot.total AS total_transfers_out,
        at_t.total AS total_assigned,
        et.total AS total_expended
      FROM
        purchase_total pt,
        purchase_period pp,
        purchase_before pb,
        transfer_in_total tit,
        transfer_in_period tip,
        transfer_in_before tib,
        transfer_out_total tot,
        transfer_out_period top_p,
        transfer_out_before tob,
        assignment_total at_t,
        assignment_period asp,
        assignment_before ab,
        expenditure_total et,
        expenditure_period ep,
        expenditure_before eb;
    `;

    const result = await db.query(query, [
      baseId || null,
      equipmentTypeId || null,
      startDate || null,
      endDate || null,
    ]);

    const row = result.rows[0];

    return res.status(200).json({
      openingBalance: parseInt(row.opening_balance) || 0,
      purchases: parseInt(row.purchases) || 0,
      transfersIn: parseInt(row.transfers_in) || 0,
      transfersOut: parseInt(row.transfers_out) || 0,
      netMovement: parseInt(row.net_movement) || 0,
      assigned: parseInt(row.assigned) || 0,
      expended: parseInt(row.expended) || 0,
      closingBalance: parseInt(row.closing_balance) || 0,
      totals: {
        purchases: parseInt(row.total_purchases) || 0,
        transfersIn: parseInt(row.total_transfers_in) || 0,
        transfersOut: parseInt(row.total_transfers_out) || 0,
        assigned: parseInt(row.total_assigned) || 0,
        expended: parseInt(row.total_expended) || 0,
      },
    });
  } catch (error) {
    console.error('Dashboard metrics error:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};

/**
 * GET /api/assets/summary
 * Per-equipment-type summary with base breakdown.
 */
export const getAssetSummary = async (req, res) => {
  try {
    const { baseId } = req.query;

    const query = `
      SELECT
        et.id AS equipment_type_id,
        et.name AS equipment_name,
        et.category,
        COALESCE(p.qty, 0) AS total_purchased,
        COALESCE(ti.qty, 0) AS total_transferred_in,
        COALESCE(tout.qty, 0) AS total_transferred_out,
        COALESCE(a.qty, 0) AS total_assigned,
        COALESCE(e.qty, 0) AS total_expended,
        (COALESCE(p.qty, 0) + COALESCE(ti.qty, 0) - COALESCE(tout.qty, 0) - COALESCE(a.qty, 0) - COALESCE(e.qty, 0)) AS current_stock
      FROM equipment_types et
      LEFT JOIN (
        SELECT equipment_type_id, SUM(quantity) AS qty
        FROM purchases WHERE ($1::int IS NULL OR base_id = $1)
        GROUP BY equipment_type_id
      ) p ON et.id = p.equipment_type_id
      LEFT JOIN (
        SELECT equipment_type_id, SUM(quantity) AS qty
        FROM transfers WHERE status = 'COMPLETED' AND ($1::int IS NULL OR destination_base_id = $1)
        GROUP BY equipment_type_id
      ) ti ON et.id = ti.equipment_type_id
      LEFT JOIN (
        SELECT equipment_type_id, SUM(quantity) AS qty
        FROM transfers WHERE status = 'COMPLETED' AND ($1::int IS NULL OR source_base_id = $1)
        GROUP BY equipment_type_id
      ) tout ON et.id = tout.equipment_type_id
      LEFT JOIN (
        SELECT equipment_type_id, SUM(quantity) AS qty
        FROM assignments WHERE status = 'ACTIVE' AND ($1::int IS NULL OR base_id = $1)
        GROUP BY equipment_type_id
      ) a ON et.id = a.equipment_type_id
      LEFT JOIN (
        SELECT equipment_type_id, SUM(quantity) AS qty
        FROM expenditures WHERE ($1::int IS NULL OR base_id = $1)
        GROUP BY equipment_type_id
      ) e ON et.id = e.equipment_type_id
      ORDER BY et.category, et.name;
    `;

    const result = await db.query(query, [baseId || null]);

    return res.status(200).json({
      summary: result.rows.map(row => ({
        equipmentTypeId: row.equipment_type_id,
        equipmentName: row.equipment_name,
        category: row.category,
        totalPurchased: parseInt(row.total_purchased),
        totalTransferredIn: parseInt(row.total_transferred_in),
        totalTransferredOut: parseInt(row.total_transferred_out),
        totalAssigned: parseInt(row.total_assigned),
        totalExpended: parseInt(row.total_expended),
        currentStock: parseInt(row.current_stock),
      })),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};

/**
 * GET /api/assets/recent-activity
 * Returns the most recent transactions across all types.
 */
export const getRecentActivity = async (req, res) => {
  try {
    const { baseId, limit = 10 } = req.query;

    const query = `
      SELECT * FROM (
        SELECT 'PURCHASE' AS type, p.id, et.name AS equipment_name, p.quantity,
               b.name AS base_name, NULL AS dest_base_name,
               u.full_name AS performed_by, p.created_at
        FROM purchases p
        JOIN equipment_types et ON p.equipment_type_id = et.id
        JOIN bases b ON p.base_id = b.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE ($1::int IS NULL OR p.base_id = $1)
        UNION ALL
        SELECT 'TRANSFER' AS type, t.id, et.name AS equipment_name, t.quantity,
               sb.name AS base_name, db.name AS dest_base_name,
               u.full_name AS performed_by, t.created_at
        FROM transfers t
        JOIN equipment_types et ON t.equipment_type_id = et.id
        JOIN bases sb ON t.source_base_id = sb.id
        JOIN bases db ON t.destination_base_id = db.id
        LEFT JOIN users u ON t.initiated_by = u.id
        WHERE ($1::int IS NULL OR t.source_base_id = $1 OR t.destination_base_id = $1)
        UNION ALL
        SELECT 'EXPENDITURE' AS type, e.id, et.name AS equipment_name, e.quantity,
               b.name AS base_name, NULL AS dest_base_name,
               u.full_name AS performed_by, e.created_at
        FROM expenditures e
        JOIN equipment_types et ON e.equipment_type_id = et.id
        JOIN bases b ON e.base_id = b.id
        LEFT JOIN users u ON e.expended_by = u.id
        WHERE ($1::int IS NULL OR e.base_id = $1)
      ) ORDER BY created_at DESC LIMIT $2;
    `;

    const result = await db.query(query, [baseId || null, parseInt(limit)]);

    return res.status(200).json({ activities: result.rows });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};
