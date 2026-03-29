import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const { month, year, employee_id } = req.query;
  let q = `SELECT sc.*, e.name as employee_name, o.name as object_name
           FROM salary_calculations sc
           JOIN employees e ON e.id = sc.employee_id
           LEFT JOIN objects o ON o.id = e.object_id WHERE 1=1`;
  const vals = [];
  if (month) { vals.push(month); q += ` AND sc.month=$${vals.length}`; }
  if (year) { vals.push(year); q += ` AND sc.year=$${vals.length}`; }
  if (employee_id) { vals.push(employee_id); q += ` AND sc.employee_id=$${vals.length}`; }
  if (req.user.role !== 'admin' && req.user.employee_id) {
    vals.push(req.user.employee_id); q += ` AND sc.employee_id=$${vals.length}`;
  }
  q += ' ORDER BY e.name';
  const result = await query(q, vals);
  res.json(result.rows);
});

router.post('/calculate', requireAdmin, async (req, res) => {
  const { month, year } = req.body;

  const employees = await query(
    `SELECT * FROM employees WHERE status='active'`
  );

  const results = [];

  for (const emp of employees.rows) {
    const tsResult = await query(
      'SELECT hours FROM timesheets WHERE employee_id=$1 AND month=$2 AND year=$3',
      [emp.id, month, year]
    );
    const hours = parseFloat(tsResult.rows[0]?.hours || 0);
    const gross = hours * parseFloat(emp.hourly_rate);

    const advResult = await query(
      'SELECT COALESCE(SUM(amount),0) as total FROM advances WHERE employee_id=$1 AND month=$2 AND year=$3',
      [emp.id, month, year]
    );
    const advancesTotal = parseFloat(advResult.rows[0].total);

    const housingResult = await query(
      'SELECT COALESCE(amount,0) as amount FROM housing WHERE employee_id=$1 AND month=$2 AND year=$3',
      [emp.id, month, year]
    );
    const housingAmount = parseFloat(housingResult.rows[0]?.amount || emp.housing_cost || 0);

    const customMods = await query(
      `SELECT cm.salary_effect, cr.data, cm.salary_field
       FROM custom_records cr
       JOIN custom_modules cm ON cm.id = cr.module_id
       WHERE cm.affects_salary=true AND cr.employee_id=$1 AND cr.month=$2 AND cr.year=$3`,
      [emp.id, month, year]
    );

    let customDeductions = 0, customBonuses = 0;
    for (const rec of customMods.rows) {
      const val = parseFloat(rec.data[rec.salary_field] || 0);
      if (rec.salary_effect === 'deduction') customDeductions += val;
      else customBonuses += val;
    }

    const net = gross - advancesTotal - housingAmount - customDeductions + customBonuses;

    const saved = await query(
      `INSERT INTO salary_calculations
       (employee_id, month, year, hours, hourly_rate, gross, advances, housing, custom_deductions, custom_bonuses, net)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (employee_id, month, year)
       DO UPDATE SET hours=$4, hourly_rate=$5, gross=$6, advances=$7, housing=$8,
       custom_deductions=$9, custom_bonuses=$10, net=$11, calculated_at=NOW()
       RETURNING *`,
      [emp.id, month, year, hours, emp.hourly_rate, gross.toFixed(2),
       advancesTotal.toFixed(2), housingAmount.toFixed(2),
       customDeductions.toFixed(2), customBonuses.toFixed(2), net.toFixed(2)]
    );
    results.push({ ...saved.rows[0], employee_name: emp.name });
  }

  res.json(results);
});

export default router;
