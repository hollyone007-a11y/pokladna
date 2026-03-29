import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const isMonthClosed = async (month, year) => {
  const r = await query('SELECT id FROM month_closings WHERE month=$1 AND year=$2', [month, year]);
  return r.rows.length > 0;
};

router.get('/', async (req, res) => {
  const { month, year, employee_id } = req.query;
  let q = `SELECT t.*, e.name as employee_name, e.hourly_rate, o.name as object_name
           FROM timesheets t
           JOIN employees e ON e.id = t.employee_id
           LEFT JOIN objects o ON o.id = e.object_id WHERE 1=1`;
  const vals = [];
  if (month) { vals.push(month); q += ` AND t.month=$${vals.length}`; }
  if (year) { vals.push(year); q += ` AND t.year=$${vals.length}`; }
  if (employee_id) { vals.push(employee_id); q += ` AND t.employee_id=$${vals.length}`; }
  if (req.user.role !== 'admin' && req.user.employee_id) {
    vals.push(req.user.employee_id); q += ` AND t.employee_id=$${vals.length}`;
  }
  q += ' ORDER BY e.name';
  const result = await query(q, vals);
  res.json(result.rows);
});

router.post('/', requireAdmin, async (req, res) => {
  const { employee_id, month, year, hours, note } = req.body;
  if (await isMonthClosed(month, year)) return res.status(403).json({ error: 'Month is closed' });
  const result = await query(
    `INSERT INTO timesheets (employee_id, month, year, hours, note)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (employee_id, month, year)
     DO UPDATE SET hours=$4, note=$5, updated_at=NOW()
     RETURNING *`,
    [employee_id, month, year, hours, note]
  );
  res.json(result.rows[0]);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { hours, note, month, year } = req.body;
  if (month && year && await isMonthClosed(month, year))
    return res.status(403).json({ error: 'Month is closed' });
  const result = await query(
    'UPDATE timesheets SET hours=$1, note=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
    [hours, note, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const ts = await query('SELECT month, year FROM timesheets WHERE id=$1', [req.params.id]);
  if (ts.rows[0] && await isMonthClosed(ts.rows[0].month, ts.rows[0].year))
    return res.status(403).json({ error: 'Month is closed' });
  await query('DELETE FROM timesheets WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

export default router;
