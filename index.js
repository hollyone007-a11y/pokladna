import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const result = await query('SELECT * FROM custom_modules ORDER BY created_at');
  res.json(result.rows);
});

router.post('/', requireAdmin, async (req, res) => {
  const { name, icon, description, fields, affects_salary, salary_effect, salary_field, link_to } = req.body;
  const result = await query(
    `INSERT INTO custom_modules (name, icon, description, fields, affects_salary, salary_effect, salary_field, link_to, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [name, icon || '📦', description, JSON.stringify(fields || []),
     affects_salary || false, salary_effect || 'deduction', salary_field, link_to || 'employee', req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { name, icon, description, fields, affects_salary, salary_effect, salary_field, link_to } = req.body;
  const result = await query(
    `UPDATE custom_modules SET name=$1, icon=$2, description=$3, fields=$4,
     affects_salary=$5, salary_effect=$6, salary_field=$7, link_to=$8 WHERE id=$9 RETURNING *`,
    [name, icon, description, JSON.stringify(fields), affects_salary, salary_effect, salary_field, link_to, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM custom_modules WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

router.get('/:moduleId/records', async (req, res) => {
  const { month, year, employee_id } = req.query;
  let q = `SELECT cr.*, e.name as employee_name, o.name as object_name
           FROM custom_records cr
           LEFT JOIN employees e ON e.id = cr.employee_id
           LEFT JOIN objects o ON o.id = cr.object_id
           WHERE cr.module_id=$1`;
  const vals = [req.params.moduleId];
  if (month) { vals.push(month); q += ` AND cr.month=$${vals.length}`; }
  if (year) { vals.push(year); q += ` AND cr.year=$${vals.length}`; }
  if (employee_id) { vals.push(employee_id); q += ` AND cr.employee_id=$${vals.length}`; }
  q += ' ORDER BY cr.created_at DESC';
  const result = await query(q, vals);
  res.json(result.rows);
});

router.post('/:moduleId/records', requireAdmin, async (req, res) => {
  const { employee_id, object_id, data, month, year } = req.body;
  const result = await query(
    `INSERT INTO custom_records (module_id, employee_id, object_id, data, month, year, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [req.params.moduleId, employee_id || null, object_id || null,
     JSON.stringify(data || {}), month || null, year || null, req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

router.put('/:moduleId/records/:id', requireAdmin, async (req, res) => {
  const { data } = req.body;
  const result = await query(
    `UPDATE custom_records SET data=$1, updated_at=NOW() WHERE id=$2 AND module_id=$3 RETURNING *`,
    [JSON.stringify(data), req.params.id, req.params.moduleId]
  );
  res.json(result.rows[0]);
});

router.delete('/:moduleId/records/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM custom_records WHERE id=$1 AND module_id=$2', [req.params.id, req.params.moduleId]);
  res.json({ success: true });
});

export default router;
