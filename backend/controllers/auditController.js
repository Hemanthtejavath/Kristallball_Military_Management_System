import db from '../config/db.js';

/**
 * GET /api/audit
 * Admin-only: Paginated audit log viewer with filters.
 */
export const getAuditLogs = async (req, res) => {
  try {
    const { action, userId, entityType, startDate, endDate, page = 1, limit = 25 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const query = `
      SELECT al.*, u.username, u.full_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE ($1::text IS NULL OR al.action = $1)
        AND ($2::int IS NULL OR al.user_id = $2)
        AND ($3::text IS NULL OR al.entity_type = $3)
        AND ($4::timestamp IS NULL OR al.created_at >= $4)
        AND ($5::timestamp IS NULL OR al.created_at <= $5)
      ORDER BY al.created_at DESC
      LIMIT $6 OFFSET $7;
    `;

    const countQuery = `
      SELECT COUNT(*) AS total FROM audit_logs
      WHERE ($1::text IS NULL OR action = $1)
        AND ($2::int IS NULL OR user_id = $2)
        AND ($3::text IS NULL OR entity_type = $3)
        AND ($4::timestamp IS NULL OR created_at >= $4)
        AND ($5::timestamp IS NULL OR created_at <= $5);
    `;

    const params = [
      action || null,
      userId ? parseInt(userId) : null,
      entityType || null,
      startDate || null,
      endDate || null,
    ];

    const [dataResult, countResult] = await Promise.all([
      db.query(query, [...params, parseInt(limit), offset]),
      db.query(countQuery, params),
    ]);

    return res.status(200).json({
      logs: dataResult.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        username: row.username,
        fullName: row.full_name,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        details: row.details,
        ipAddress: row.ip_address,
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
