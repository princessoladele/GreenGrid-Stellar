import { Router } from 'express';
import { db } from '../db.js';

export const generationRouter = Router();

generationRouter.post('/', (req, res) => {
  const { generator, kwh, source } = req.body;
  if (!generator || !kwh || !source) return res.status(400).json({ error: 'Missing fields' });
  if (!['solar', 'wind', 'hydro'].includes(source)) return res.status(400).json({ error: 'Invalid source' });
  if (kwh <= 0) return res.status(400).json({ error: 'kwh must be positive' });

  const result = db.prepare(
    'INSERT INTO generation (generator, kwh, source) VALUES (?, ?, ?)'
  ).run(generator, kwh, source);

  res.status(201).json({ id: result.lastInsertRowid, generator, kwh, source });
});

generationRouter.get('/', (req, res) => {
  const { generator, limit = 50 } = req.query;
  const rows = generator
    ? db.prepare('SELECT * FROM generation WHERE generator=? ORDER BY id DESC LIMIT ?').all(generator, +limit)
    : db.prepare('SELECT * FROM generation ORDER BY id DESC LIMIT ?').all(+limit);
  res.json(rows);
});
