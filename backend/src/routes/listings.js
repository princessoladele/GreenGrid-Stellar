import { Router } from 'express';
import { db } from '../db.js';

export const listingsRouter = Router();

listingsRouter.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, seller, kwh, price_per_kwh as pricePerKwh, source, created_at as createdAt
    FROM listings WHERE active=1 ORDER BY id DESC
  `).all();
  res.json(rows);
});

listingsRouter.post('/', (req, res) => {
  const { seller, kwh, pricePerKwh, source } = req.body;
  if (!seller || !kwh || !pricePerKwh || !source) return res.status(400).json({ error: 'Missing fields' });
  if (kwh <= 0 || pricePerKwh <= 0) return res.status(400).json({ error: 'Invalid values' });

  const result = db.prepare(
    'INSERT INTO listings (seller, kwh, price_per_kwh, source) VALUES (?, ?, ?, ?)'
  ).run(seller, kwh, pricePerKwh, source);

  res.status(201).json({ id: result.lastInsertRowid, seller, kwh, pricePerKwh, source });
});

listingsRouter.post('/:id/buy', (req, res) => {
  const { kwh, buyer } = req.body;
  const listingId = +req.params.id;

  const listing = db.prepare('SELECT * FROM listings WHERE id=? AND active=1').get(listingId);
  if (!listing) return res.status(404).json({ error: 'Listing not found or inactive' });
  if (kwh > listing.kwh) return res.status(400).json({ error: 'Insufficient energy' });
  if (buyer === listing.seller) return res.status(400).json({ error: 'Cannot buy own listing' });

  const totalCost = kwh * listing.price_per_kwh;

  const trade = db.transaction(() => {
    db.prepare('INSERT INTO trades (listing_id, buyer, kwh, total_cost) VALUES (?, ?, ?, ?)').run(
      listingId, buyer, kwh, totalCost
    );
    const remaining = listing.kwh - kwh;
    if (remaining <= 0) {
      db.prepare('UPDATE listings SET active=0, kwh=0 WHERE id=?').run(listingId);
    } else {
      db.prepare('UPDATE listings SET kwh=? WHERE id=?').run(remaining, listingId);
    }
    return { listingId, buyer, kwh, totalCost };
  });

  res.json(trade());
});
