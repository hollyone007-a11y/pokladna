import jwt from 'jsonwebtoken';
import { query } from '../db/index.js';

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await query('SELECT id, email, role, name, employee_id FROM users WHERE id = $1', [decoded.id]);
    if (!result.rows[0]) return res.status(401).json({ error: 'User not found' });
    req.user = result.rows[0];
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
};

export const auditLog = (action, entity) => async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = async (data) => {
    if (res.statusCode < 400 && req.user) {
      await query(
        `INSERT INTO audit_logs (user_id, user_name, action, entity, entity_id, new_data, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [req.user.id, req.user.name || req.user.email, action, entity,
         data?.id || req.params?.id || null,
         JSON.stringify(data), req.ip]
      ).catch(() => {});
    }
    return originalJson(data);
  };
  next();
};
