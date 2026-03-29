import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const { from, to, type, object_id } = req.query;
  let q = `SELECT c.*, o.name as object_name, u.name as created_by_name
           FROM cash_register c
           LEFT JOIN objects o ON o.id = c.object_id
           LEFT JOIN users u ON u.id = c.created_by WHERE 1=1`;
  const vals = [];
  if (from) { vals.push(from); q += ` AND c.date >= $${vals.length}`; }
  if (to) { vals.push(to); q += ` AND c.date <= $${vals.length}`; }
  if (type) { vals.push(type); q += ` AND c.type = $${vals.length}::cash_type`; }
  if (object_id) { vals.push(object_id); q += ` AND c.object_id = $${vals.length}`; }
  q += ' ORDER BY c.date DESC, c.created_at DESC';
  const result = await query(q, vals);

  const totals = await query(
    `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as total_income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as total_expense
     FROM cash_register`
  );
  res.json({ records: result.rows, totals: totals.rows[0] });
});

router.post('/', requireAdmin, async (req, res) => {
  const { type, amount, description, date, object_id } = req.body;
  const result = await query(
    `INSERT INTO cash_register (type, amount, description, date, object_id, created_by)
     VALUES ($1::cash_type,$2,$3,$4,$5,$6) RETURNING *`,
    [type, amount, description, date, object_id || null, req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM cash_register WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

export default router;
