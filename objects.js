import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

export const dashRouter = Router();
dashRouter.use(authenticate);

dashRouter.get('/', async (req, res) => {
  const { month, year } = req.query;
  const m = month || new Date().getMonth() + 1;
  const y = year || new Date().getFullYear();

  const [empCount, totalSalary, totalAdvances, cashBalance, totalIncome, totalExpenses, recentLogs] =
    await Promise.all([
      query(`SELECT COUNT(*) FROM employees WHERE status='active'`),
      query(`SELECT COALESCE(SUM(net),0) as total FROM salary_calculations WHERE month=$1 AND year=$2`, [m, y]),
      query(`SELECT COALESCE(SUM(amount),0) as total FROM advances WHERE month=$1 AND year=$2`, [m, y]),
      query(`SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) as balance FROM cash_register`),
      query(`SELECT COALESCE(SUM(amount),0) as total FROM income WHERE EXTRACT(MONTH FROM date)=$1 AND EXTRACT(YEAR FROM date)=$2`, [m, y]),
      query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE EXTRACT(MONTH FROM date)=$1 AND EXTRACT(YEAR FROM date)=$2`, [m, y]),
      query(`SELECT al.*, u.name as user_name FROM audit_logs al LEFT JOIN users u ON u.id = al.user_id ORDER BY al.created_at DESC LIMIT 5`),
    ]);

  const monthlyStats = await query(
    `SELECT
       EXTRACT(MONTH FROM date) as month,
       COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as income,
       COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
     FROM cash_register
     WHERE EXTRACT(YEAR FROM date) = $1
     GROUP BY EXTRACT(MONTH FROM date) ORDER BY month`, [y]
  );

  res.json({
    employees: parseInt(empCount.rows[0].count),
    salary: parseFloat(totalSalary.rows[0].total),
    advances: parseFloat(totalAdvances.rows[0].total),
    cashBalance: parseFloat(cashBalance.rows[0].balance),
    income: parseFloat(totalIncome.rows[0].total),
    expenses: parseFloat(totalExpenses.rows[0].total),
    profit: parseFloat(totalIncome.rows[0].total) - parseFloat(totalExpenses.rows[0].total),
    monthlyStats: monthlyStats.rows,
    recentLogs: recentLogs.rows,
  });
});

export const logsRouter = Router();
logsRouter.use(authenticate, requireAdmin);

logsRouter.get('/', async (req, res) => {
  const { from, to, user_id, entity, limit = 50, offset = 0 } = req.query;
  let q = `SELECT al.*, u.name as user_name FROM audit_logs al
           LEFT JOIN users u ON u.id = al.user_id WHERE 1=1`;
  const vals = [];
  if (from) { vals.push(from); q += ` AND al.created_at >= $${vals.length}`; }
  if (to) { vals.push(to); q += ` AND al.created_at <= $${vals.length}`; }
  if (user_id) { vals.push(user_id); q += ` AND al.user_id = $${vals.length}`; }
  if (entity) { vals.push(entity); q += ` AND al.entity = $${vals.length}`; }
  q += ` ORDER BY al.created_at DESC LIMIT $${vals.length + 1} OFFSET $${vals.length + 2}`;
  vals.push(limit, offset);
  const result = await query(q, vals);
  const total = await query('SELECT COUNT(*) FROM audit_logs');
  res.json({ logs: result.rows, total: parseInt(total.rows[0].count) });
});
