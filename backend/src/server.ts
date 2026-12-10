import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { supabaseAdmin } from './lib/supabase';
import { attachUser } from './middleware/auth';
import { authRouter } from './routes/auth';
import { campaignsRouter } from './routes/campaigns';
import { charactersRouter } from './routes/characters';
import { notesRouter } from './routes/notes';
import { rollsRouter } from './routes/rolls';
import { scenesRouter } from './routes/scenes';

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3001;
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '2mb' }));
app.use(attachUser);

app.get('/', (_req, res) => {
  res.json({ message: 'TableMvp5e API ativa. Use /health ou /db-health.' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'TableMvp5e API' });
});

app.get('/db-health', async (_req, res) => {
  const { error } = await supabaseAdmin
    .from('campanhas')
    .select('id', { count: 'exact', head: true });

  if (error) {
    res.status(500).json({ status: 'error', message: error.message });
    return;
  }

  res.json({ status: 'ok', database: 'supabase connected' });
});

app.use('/auth', authRouter);
app.use('/campaigns', campaignsRouter);
app.use('/characters', charactersRouter);
app.use('/rolls', rollsRouter);
app.use('/notes', notesRouter);
app.use('/scenes', scenesRouter);

app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`);
});
