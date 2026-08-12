import db from '../config/db.js';

/**
 * Audit Logging Service
 *
 * Logs every mutation to the audit_logs table.
 * Supports being called within a DB transaction (by passing a client)
 * or standalone (uses the default pool).
 */
export const logAudit = async ({
  userId,
  action,
  entityType = null,
  entityId = null,
  details,
  ipAddress = null,
  client = null, // Pass a pg client if inside a transaction
}) => {
  const query = `
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id;
  `;

  const params = [userId, action, entityType, entityId, details, ipAddress];

  try {
    if (client) {
      // Use the transactional client
      return await client.query(query, params);
    }
    // Use the default pool
    return await db.query(query, params);
  } catch (error) {
    // Audit logging failures should not break the main operation
    // but we log them to stderr for monitoring
    console.error('⚠️ Audit log write failed:', error.message);
  }
};
