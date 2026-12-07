import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const TOKEN = 'test-token-0123456789abcdefghij';
const app = createApp(TOKEN);
const auth = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };

test('refuse un APP_TOKEN trop court', () => {
  assert.throws(() => createApp('court'));
});

test('health exige le jeton', async () => {
  assert.equal((await app.request('/v1/health')).status, 401);
  assert.equal((await app.request('/v1/health', { headers: { Authorization: 'Bearer mauvais-jeton-xxxxxxxxxxxxxxxx' } })).status, 401);
  const ok = await app.request('/v1/health', { headers: auth });
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true });
});

test('rejette une requête invalide sans appeler l’IA', async () => {
  const r = await app.request('/v1/messages/suggest', { method: 'POST', headers: auth, body: JSON.stringify({ conversation: [] }) });
  assert.equal(r.status, 400);
  const r2 = await app.request('/v1/text/correct', { method: 'POST', headers: auth, body: 'pas du json' });
  assert.equal(r2.status, 400);
  const r3 = await app.request('/v1/listings/generate', { method: 'POST', headers: auth, body: JSON.stringify({ photos: ['a', 'b', 'c', 'd', 'e'] }) });
  assert.equal(r3.status, 400);
});

test('rejette une requête trop volumineuse', async () => {
  const big = 'x'.repeat(13 * 1024 * 1024);
  const r = await app.request('/v1/text/correct', { method: 'POST', headers: { ...auth, 'Content-Length': String(big.length) }, body: big });
  assert.equal(r.status, 413);
});

test('route inconnue', async () => {
  assert.equal((await app.request('/v1/nope', { headers: auth })).status, 404);
});

test('health public pour l’hébergeur', async () => {
  assert.equal((await app.request('/health')).status, 200);
});
