import { Router } from 'express';
import { db } from '../db.js';

export const statsRouter = Router();

statsRouter.get('/', (req, res) => {
  const totalGenerated = db.prepare('SELECT COALESCE(SUM(kwh),0) as v FROM generation').get().v;
  const totalTraded = db.prepare('SELECT COALESCE(SUM(kwh),0) as v FROM trades').get().v;
  const activeProsumers = db.prepare('SELECT COUNT(DISTINCT generator) as v FROM generation').get().v;
  const avgPrice = db.prepare('SELECT COALESCE(AVG(price_per_kwh),0) as v FROM listings WHERE active=1').get().v;

  // Last 7 days chart data
  const chartData = db.prepare(`
    SELECT
      date(created_at) as date,
      COALESCE(SUM(CASE WHEN source='solar' THEN kwh END), 0) as solar,
      COALESCE(SUM(CASE WHEN source='wind' THEN kwh END), 0) as wind,
      COALESCE(SUM(CASE WHEN source='hydro' THEN kwh END), 0) as hydro
    FROM generation
    WHERE created_at >= date('now', '-7 days')
    GROUP BY date(created_at)
    ORDER BY date
  `).all();

  res.json({ totalGenerated, totalTraded, activeProsumers, avgPrice: +avgPrice.toFixed(4), chartData });
});
