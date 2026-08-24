import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import { config, integrationStatus, serpProvider } from './src/config.js';
import api from './src/routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1);
app.use(express.json());

// CORS for the React dev/prod client.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (origin === config.clientUrl || origin.startsWith('http://localhost'))) res.header('Access-Control-Allow-Origin', origin);
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use('/api', api);

// Serve the built React app in production (client/dist copied to ./public).
const pub = path.join(__dirname, 'public');
app.use(express.static(pub));
app.get('*', (req, res, next) => { if (req.path.startsWith('/api')) return next(); res.sendFile(path.join(pub, 'index.html'), (e) => e && next()); });

app.listen(config.port, () => {
  const s = integrationStatus(); const f = (o) => (o ? 'LIVE' : 'demo');
  console.log(`\n  M4b SaaS API  →  http://localhost:${config.port}`);
  console.log(`  Client URL    →  ${config.clientUrl}`);
  console.log(`  SERP (${serpProvider()}): ${f(s.serp)}  Gemini [${config.gemini.model}]: ${f(s.gemini)}  OpenAI: ${f(s.openai)}  GBP: ${config.gbp.configured ? 'configured' : 'no'}`);
  console.log(`  Admin login   →  ${config.admin.email}`);
  console.log(`  OAuth callback →  ${config.gbp.redirectUri}\n`);
});
