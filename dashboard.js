import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const { month, year, employee_id } = req.query;
  let q = `SELECT a.*, e.name as employee_name FROM advances a
           JOIN employees e ON e.id = a.employee_id WHERE 1=1`;
  const vals = [];
  if (month) { vals.push(month); q += ` AND a.month=$${vals.length}`; }
  if (year) { vals.push(year); q += ` AND a.year=$${vals.length}`; }
  if (employee_id) { vals.push(employee_id); q += ` AND a.employee_id=$${vals.length}`; }
  if (req.user.role !== 'admin' && req.user.employee_id) {
    vals.push(req.user.employee_id); q += ` AND a.employee_id=$${vals.length}`;
  }
  q += ' ORDER BY a.date DESC';
  const result = await query(q, vals);
  res.json(result.rows);
});

router.post('/', requireAdmin, async (req, res) => {
  const { employee_id, amount, date, month, year, note } = req.body;
  const result = await query(
    `INSERT INTO advances (employee_id, amount, date, month, year, note)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [employee_id, amount, date, month, year, note]
  );
  res.status(201).json(result.rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM advances WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

export default router;
