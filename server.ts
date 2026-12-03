import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { createApiApp } from './server/app.ts';

const app = createApiApp();

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  const httpServer = http.createServer(app);

  if (!isProd) {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.CONTROL_PLANE_PORT) ||
      Boolean(process.env.K_SERVICE);

    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : undefined,
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            return next();
          }
          const patched = transformed.code.replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);?/,
            '/* HMR disabled: WebSocket transport suppressed */'
          );
          res.setHeader('Cache-Control', 'no-cache');
          res.type('application/javascript').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VECTOR server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VERCEL !== '1') {
  startServer().catch((err) => {
    console.error('Failed to start VECTOR server:', err);
    process.exit(1);
  });
}

export default app;
