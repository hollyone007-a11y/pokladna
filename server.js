import { Router } from 'express';
import { query } from '../db/index.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const result = await query('SELECT * FROM objects ORDER BY name');
  res.json(result.rows);
});

router.post('/', requireAdmin, async (req, res) => {
  const { name, address } = req.body;
  const result = await query('INSERT INTO objects (name, address) VALUES ($1,$2) RETURNING *', [name, address]);
  res.status(201).json(result.rows[0]);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { name, address } = req.body;
  const result = await query('UPDATE objects SET name=$1, address=$2 WHERE id=$3 RETURNING *', [name, address, req.params.id]);
  res.json(result.rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await query('DELETE FROM objects WHERE id=$1', [req.params.id]);
  res.json({ success: true });
});

export default router;
