import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app';
import { createPgRepo, createLocalRepo } from './db/repo';

const PORT = Number(process.env.PORT || 5000);
const DATA_FILE = process.env.DATA_FILE || path.resolve(import.meta.dirname, '..', 'data.json');
const DIST_DIR = path.resolve(import.meta.dirname, '..', '..', 'dist');

const repo = process.env.DATABASE_URL
  ? createPgRepo(process.env.DATABASE_URL)
  : createLocalRepo(
      fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : undefined,
      (d) => fs.promises.writeFile(DATA_FILE, JSON.stringify(d)).catch(() => {}),
    );

const app = createApp({
  repo,
  authSecret: process.env.AUTH_SECRET || 'local-dev-secret-change-me',
  corsOrigin: process.env.CORS_ORIGIN || '*',
});

if (fs.existsSync(DIST_DIR)) {
  const rel = path.relative(process.cwd(), DIST_DIR);
  app.use('/assets/*', serveStatic({ root: rel }));
  app.use('/favicon.ico', serveStatic({ root: rel }));
  app.get('*', (c) => c.html(fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')));
}

serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`CourseTrack Hono API listening on :${PORT} (storage: ${repo.driver})`);
});
