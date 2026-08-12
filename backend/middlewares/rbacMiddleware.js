/**
 * Role-Based Access Control (RBAC) Middleware
 *
 * authorizeRoles(...roles) — Rejects requests from users whose role is not in the allowed list.
 * enforceBaseScope — Forces baseId query param for BASE_COMMANDER users so they only see their own base.
 */

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication Required',
        message: 'You must be authenticated to access this resource.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Access Denied',
        message: `Insufficient authorization level. Required roles: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
};

/**
 * Base Scope Enforcement
 * Admins can access all bases.
 * Base Commanders are automatically scoped to their assigned base.
 * Logistics Officers are scoped to their assigned base.
 */
export const enforceBaseScope = (req, res, next) => {
  if (req.user.role === 'ADMIN') {
    // Admins can optionally filter by base but aren't forced to
    return next();
  }

  // For non-admin users, force the base scope to their assigned base
  if (req.user.baseId) {
    req.query.baseId = String(req.user.baseId);
    // Also set in body for POST requests
    if (req.body && req.method === 'POST') {
      req.body.baseId = req.user.baseId;
    }
  }

  next();
};
