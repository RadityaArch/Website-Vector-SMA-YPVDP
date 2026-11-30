import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import apiHandler from '../api/index.ts';
import { createSessionToken } from './auth.ts';
import { readSiteContent, ReadOnlyStorageError, saveUploadedImage, writeSiteContent } from './store.ts';

async function withServer(
  handler: http.RequestListener,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('readSiteContent reads data/site-content.json even when VERCEL=1', () => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    const content = readSiteContent();
    assert.ok(content.landing.heroHeadline.length > 0);
    assert.ok(Array.isArray(content.projects));
    assert.ok(Array.isArray(content.documentation));
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});

test('writeSiteContent and saveUploadedImage throw ReadOnlyStorageError when VERCEL=1', () => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    const content = readSiteContent();
    assert.throws(() => writeSiteContent(content), ReadOnlyStorageError);
    assert.throws(
      () => saveUploadedImage('data:image/png;base64,iVBORw0KGgo=', 'test.png'),
      ReadOnlyStorageError
    );
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});

test('api/index.ts serves /api/health, /api/content, /api/auth/login and handles read-only writes on Vercel', async () => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    await withServer(apiHandler, async (baseUrl) => {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = (await healthRes.json()) as {
        ok: boolean;
        readOnlyStorage: boolean;
      };
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.readOnlyStorage, true);

      const contentRes = await fetch(`${baseUrl}/api/content`);
      assert.equal(contentRes.status, 200);
      const contentJson = (await contentRes.json()) as {
        landing: { heroHeadline: string };
      };
      assert.ok(contentJson.landing.heroHeadline.length > 0);

      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: '8267130510' }),
      });
      assert.equal(loginRes.status, 200);
      const loginJson = (await loginRes.json()) as {
        authenticated: boolean;
        token: string;
      };
      assert.equal(loginJson.authenticated, true);
      assert.ok(loginJson.token);

      const token = loginJson.token || createSessionToken();
      const writeRes = await fetch(`${baseUrl}/api/content/landing`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          heroHeadline: 'Test',
          heroSubheadline: 'Test',
          heroImageUrl: '/images/hero-vector-lab.svg',
          previewPhotos: [],
        }),
      });
      assert.equal(writeRes.status, 503);
      const writeJson = (await writeRes.json()) as {
        code: string;
        requiresDatabase: boolean;
      };
      assert.equal(writeJson.code, 'READ_ONLY_FILESYSTEM');
      assert.equal(writeJson.requiresDatabase, true);
    });
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});
