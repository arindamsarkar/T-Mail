import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPages, PUBLIC_FILES} from '../scripts/build-pages.mjs';
import {createDemoServer} from '../scripts/serve.mjs';

test('Pages artifact contains only reviewed demo assets with relative paths and Demo notices', async () => {
  const path = await mkdtemp(join(tmpdir(), 'tmail-pages-'));
  try {
    await buildPages(path);
    assert.deepEqual((await readdir(path)).sort(), [...PUBLIC_FILES, '.nojekyll'].sort());
    for (const name of ['index.html', 'verify.html', 'service.html']) {
      const html = await readFile(join(path, name), 'utf8');
      assert.match(html, /demo-ribbon/);
      assert.match(html, /Content-Security-Policy/);
      assert.doesNotMatch(html, /(?:src|href)=["']\/(?!\/)/, 'Root URLs break project Pages hosting');
      assert.doesNotMatch(html, /<script[^>]+src=["']https?:/i, 'No remote JavaScript');
    }
  } finally { await rm(path, {recursive: true, force: true}); }
});

test('only the verification document can request the fixed DNS provider', async () => {
  const server = createDemoServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const name of ['', 'verify.html', 'service.html']) {
      const response = await fetch(`${base}/${name}`);
      assert.equal(response.status, 200);
      const csp = response.headers.get('content-security-policy');
      assert.match(csp, name === 'verify.html' ? /connect-src https:\/\/cloudflare-dns\.com/ : /connect-src 'none'/);
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
});
