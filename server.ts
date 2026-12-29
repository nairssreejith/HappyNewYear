import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  applySecurityHeaders,
  handleLoginPost,
  handleLogoutPost,
  handleSessionGet,
  handleSetupPost,
  sendJson,
  serveProtectedMedia,
} from './server/auth';

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  // Trust reverse proxy headers (Cloud Run / AI Studio / Vercel / Nginx)
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Parse small JSON bodies for auth endpoints
  app.use('/api/auth', express.json({ limit: '16kb' }));

  // Baseline privacy & security headers on every response (no X-Frame-Options)
  app.use((_req, res, next) => {
    applySecurityHeaders(res);
    next();
  });

  // ── Private Access Auth API ──────────────────────────────────────────────
  app.get('/api/auth/session', (req, res) => {
    handleSessionGet(req, res);
  });

  app.post('/api/auth/setup', (req, res) => {
    void handleSetupPost(req, res);
  });

  app.post('/api/auth/login', (req, res) => {
    void handleLoginPost(req, res);
  });

  app.post('/api/auth/logout', (req, res) => {
    handleLogoutPost(req, res);
  });

  // ── Auth-Protected Private Media Streaming ───────────────────────────────
  app.get('/api/media/:bucket/:filename', (req, res) => {
    serveProtectedMedia(req, res, req.params.bucket, req.params.filename);
  });

  app.head('/api/media/:bucket/:filename', (req, res) => {
    serveProtectedMedia(req, res, req.params.bucket, req.params.filename);
  });

  // Reject unknown API paths cleanly with JSON 404
  app.use('/api', (_req, res) => {
    sendJson(res, 404, { error: 'Not found.' });
  });

  if (!isProd) {
    // Development: mount Vite in middleware mode so HMR/module serving stays on port 3000
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve compiled SPA from dist/ (never private-assets/)
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');

    app.use(express.static(distDir, { index: false }));

    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(503).send('Application build not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
