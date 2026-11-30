import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pool } from './db.js';
import authRoutes from './routes/auth.js';
import medicineRoutes from './routes/medicines.js';
import logRoutes from './routes/logs.js';
import chatRoutes from './routes/chat.js';
import { warmUp } from './ai/llm.js';

const app = express();

app.use(helmet()); // safe default security headers
app.use(cors());
app.use(express.json({ limit: '50kb' })); // refuse oversized request bodies

const limiter = (windowMs, limit) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth', limiter(15 * 60 * 1000, 50)); // slows down password guessing
app.use('/api/chat', limiter(60 * 1000, 30));

app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/chat', chatRoutes);

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', database: 'unreachable' });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on http://localhost:${process.env.PORT}`);
  warmUp(); // load the AI model into memory in the background
  // Ollama unloads idle models after about 5 minutes, so ping it every 4 minutes
  setInterval(() => warmUp(true), 4 * 60 * 1000).unref();
});