import db from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { logAudit } from '../middlewares/auditMiddleware.js';

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Username and password are required.',
      });
    }

    const result = await db.query(
      'SELECT id, username, password_hash, full_name, role, base_id FROM users WHERE username = $1 AND is_active = TRUE',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Authentication Failed',
        message: 'Invalid username or password.',
      });
    }

    const user = result.rows[0];

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Authentication Failed',
        message: 'Invalid username or password.',
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        role: user.role,
        baseId: user.base_id,
      },
      process.env.JWT_SECRET || 'kristallball_secret',
      { expiresIn: '24h' }
    );

    await logAudit({
      userId: user.id,
      action: 'LOGIN',
      details: `User ${user.username} (${user.role}) logged in successfully`,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role,
        baseId: user.base_id,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.username, u.full_name, u.role, u.base_id, u.created_at,
              b.name as base_name, b.location as base_location
       FROM users u
       LEFT JOIN bases b ON u.base_id = b.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    return res.status(200).json({
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      baseId: user.base_id,
      baseName: user.base_name,
      baseLocation: user.base_location,
      createdAt: user.created_at,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};

export const register = async (req, res) => {
  try {
    const { username, password, fullName, role, baseId } = req.body;

    if (!username || !password || !fullName || !role) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'username, password, fullName, and role are required.',
      });
    }

    const validRoles = ['ADMIN', 'BASE_COMMANDER', 'LOGISTICS_OFFICER'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `role must be one of: ${validRoles.join(', ')}`,
      });
    }

    const existing = await db.query('SELECT id FROM users WHERE username = $1', [username]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Username already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await db.query(
      `INSERT INTO users (username, password_hash, full_name, role, base_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, full_name, role, base_id, created_at`,
      [username, passwordHash, fullName, role, baseId || null]
    );

    const newUser = result.rows[0];

    await logAudit({
      userId: req.user.id,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: newUser.id,
      details: `Admin ${req.user.username} created user ${username} with role ${role}`,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      message: 'User created successfully',
      user: {
        id: newUser.id,
        username: newUser.username,
        fullName: newUser.full_name,
        role: newUser.role,
        baseId: newUser.base_id,
        createdAt: newUser.created_at,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
};
