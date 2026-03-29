import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/index.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, name, role = 'user', employee_id } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows[0]) return res.status(409).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 12);
    const result = await query(
      'INSERT INTO users (email, password_hash, name, role, employee_id) VALUES ($1,$2,$3,$4,$5) RETURNING id, email, name, role, employee_id',
      [email, hash, name, role, employee_id || null]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user || !await bcrypt.compare(password, user.password_hash))
      return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    const { password_hash, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/me', authenticate, async (req, res) => {
  const result = await query(
    `SELECT u.id, u.email, u.name, u.role, u.employee_id,
            e.name as emp_name, e.hourly_rate, e.object_id
     FROM users u LEFT JOIN employees e ON e.id = u.employee_id
     WHERE u.id = $1`, [req.user.id]);
  res.json(result.rows[0]);
});

router.put('/me', authenticate, async (req, res) => {
  const { name, password } = req.body;
  const updates = [];
  const values = [];
  if (name) { updates.push(`name = $${values.length + 1}`); values.push(name); }
  if (password) {
    const hash = await bcrypt.hash(password, 12);
    updates.push(`password_hash = $${values.length + 1}`);
    values.push(hash);
  }
  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
  values.push(req.user.id);
  await query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
  res.json({ success: true });
});

export default router;
