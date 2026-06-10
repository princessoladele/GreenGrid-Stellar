import express from 'express';
import cors from 'cors';
import { statsRouter } from './routes/stats.js';
import { generationRouter } from './routes/generation.js';
import { listingsRouter } from './routes/listings.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use('/api/stats', statsRouter);
app.use('/api/generation', generationRouter);
app.use('/api/listings', listingsRouter);

app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => console.log(`GreenGrid API running on :${PORT}`));
