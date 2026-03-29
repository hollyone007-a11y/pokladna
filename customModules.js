import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const expRouter = Router();
expRouter.use(authenticate);

expRouter.get('/', async (req, res) => {
  const { from, to, object_id } = req.query;
  let q = `SELECT e.*, o.name as object_name FROM expenses e LEFT JOIN objects o ON o.id = e.object_id WHERE 1=1`;
  const vals = [];
  if (from) { vals.push(from); q += ` AND e.date >= $${vals.length}`; }
  if (to) { vals.push(to); q += ` AND e.date <= $${vals.length}`; }
  if (object_id) { vals.push(object_id); q += ` AND e.object_id = $${vals.length}`; }
  q += ' ORDER BY e.date DESC';
  const result = await query(q, vals);
  res.json(result.rows);
});

expRouter.post('/', requireAdmin, async (req, res) => {
  const { object_id, amount, category, description, date } = req.body;
  const result = await query(
    `INSERT INTO expenses (object_id, amount, category, description, date, created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [object_id || null, amount, category, description, date, req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

expRouter.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM expenses WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

const incRouter = Router();
incRouter.use(authenticate);

incRouter.get('/', async (req, res) => {
  const { from, to, object_id } = req.query;
  let q = `SELECT i.*, o.name as object_name FROM income i LEFT JOIN objects o ON o.id = i.object_id WHERE 1=1`;
  const vals = [];
  if (from) { vals.push(from); q += ` AND i.date >= $${vals.length}`; }
  if (to) { vals.push(to); q += ` AND i.date <= $${vals.length}`; }
  if (object_id) { vals.push(object_id); q += ` AND i.object_id = $${vals.length}`; }
  q += ' ORDER BY i.date DESC';
  const result = await query(q, vals);
  res.json(result.rows);
});

incRouter.post('/', requireAdmin, async (req, res) => {
  const { object_id, amount, description, date } = req.body;
  const result = await query(
    `INSERT INTO income (object_id, amount, description, date, created_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [object_id || null, amount, description, date, req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

incRouter.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM income WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

export { expRouter, incRouter };
