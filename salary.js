import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const { month, year } = req.query;
  const result = await query(
    `SELECT h.*, e.name as employee_name FROM housing h
     JOIN employees e ON e.id = h.employee_id
     WHERE h.month=$1 AND h.year=$2 ORDER BY e.name`,
    [month, year]
  );
  res.json(result.rows);
});

router.post('/calculate', requireAdmin, async (req, res) => {
  const { month, year, total_cost } = req.body;
  const emps = await query(
    `SELECT e.id FROM employees e WHERE e.status='active'`
  );
  if (!emps.rows.length) return res.status(400).json({ error: 'No active employees' });
  const perPerson = parseFloat(total_cost) / emps.rows.length;
  for (const emp of emps.rows) {
    await query(
      `INSERT INTO housing (employee_id, month, year, amount)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (employee_id, month, year) DO UPDATE SET amount=$4`,
      [emp.id, month, year, perPerson.toFixed(2)]
    );
  }
  res.json({ per_person: perPerson, count: emps.rows.length });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const result = await query(
    'UPDATE housing SET amount=$1 WHERE id=$2 RETURNING *',
    [req.body.amount, req.params.id]
  );
  res.json(result.rows[0]);
});

export default router;
