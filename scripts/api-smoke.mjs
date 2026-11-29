/* API integration smoke test for the MAGIC MOMENTS card backend.
   Run against local `wrangler dev` (npm run dev:api) or a deployed preview:
     API_BASE=https://… node scripts/api-smoke.mjs
   It creates its own card and never touches existing user cards. */

import assert from 'node:assert/strict';

const BASE = (process.env.API_BASE || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const results = [];
let failures = 0;

async function check(name, run) {
  try {
    await run();
    results.push(`PASS  ${name}`);
  } catch (error) {
    failures += 1;
    results.push(`FAIL  ${name}\n      ${error instanceof Error ? error.message : String(error)}`);
  }
}

function wav(seconds = 1, frequency = 440, rate = 8000) {
  const samples = Math.floor(seconds * rate);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    const value = Math.sin((2 * Math.PI * frequency * i) / rate) * 0.2 * 32767;
    buffer.writeInt16LE(Math.round(value), 44 + i * 2);
  }
  return buffer;
}

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

const id = crypto.randomUUID();
const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '');
const wrongToken = 'x'.repeat(48);
const card = {
  o: 'birthday',
  t: 'starlit',
  r: 'Api Test Recipient',
  s: 'Api Test Sender',
  m: 'A backend-persisted card used by the integration test.',
  l: 'en',
  st: 'sparkle-lullaby',
  k: ['✨'],
  c: Date.now(),
  hasVoice: false,
  voiceSeconds: 0,
};

const headers = { 'content-type': 'application/json', 'x-owner-token': token };

await check('health reports D1 + R2', async () => {
  const response = await fetch(`${BASE}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});

await check('card is stored with an owner token', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(card),
  });
  assert.equal(response.status, 200, await response.text());
});

await check('public read returns the exact card and no owner hash', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.r, card.r);
  assert.equal(body.s, card.s);
  assert.equal(body.m, card.m);
  assert.equal(body.t, card.t);
  assert.equal(body.l, card.l);
  assert.equal(body.st, card.st);
  assert.deepEqual(body.k, card.k);
  assert.equal(body.owner_hash, undefined);
  assert.equal(body.ownerToken, undefined);
});

await check('a different owner token cannot edit the card', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-owner-token': wrongToken },
    body: JSON.stringify({ ...card, m: 'hijacked' }),
  });
  assert.equal(response.status, 403);
});

await check('owner can edit the card and the change is persisted', async () => {
  const change = { ...card, m: 'Edited through the owner token.' };
  const response = await fetch(`${BASE}/api/cards/${id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(change),
  });
  assert.equal(response.status, 200);
  const read = await (await fetch(`${BASE}/api/cards/${id}`)).json();
  assert.equal(read.m, change.m);
});

await check('voice upload is owner-only', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}/voice`, {
    method: 'PUT',
    headers: { 'content-type': 'audio/wav', 'x-owner-token': wrongToken },
    body: wav(),
  });
  assert.equal(response.status, 403);
});

const audio = wav(1);
await check('voice upload stores the audio and marks the card', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}/voice`, {
    method: 'PUT',
    headers: { 'content-type': 'audio/wav', 'x-owner-token': token },
    body: audio,
  });
  assert.equal(response.status, 200, await response.text());
  const read = await (await fetch(`${BASE}/api/cards/${id}`)).json();
  assert.equal(read.hasVoice, true);
});

await check('voice is downloadable in full with the right type', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}/voice`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'audio/wav');
  const body = Buffer.from(await response.arrayBuffer());
  assert.equal(body.length, audio.length);
  assert.equal(body.subarray(0, 4).toString(), 'RIFF');
});

await check('voice supports Range requests (mobile playback)', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}/voice`, { headers: { range: 'bytes=0-99' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), `bytes 0-99/${audio.length}`);
  const body = Buffer.from(await response.arrayBuffer());
  assert.equal(body.length, 100);
});

await check('preview image is stored and served for link previews', async () => {
  const put = await fetch(`${BASE}/api/cards/${id}/preview`, {
    method: 'PUT',
    headers: { 'content-type': 'image/png', 'x-owner-token': token },
    body: png,
  });
  assert.equal(put.status, 200);
  const get = await fetch(`${BASE}/api/cards/${id}/preview`);
  assert.equal(get.status, 200);
  assert.equal(get.headers.get('content-type'), 'image/png');
});

await check('opens and reactions are counted once in activity but every time in totals', async () => {
  for (let i = 0; i < 2; i += 1) {
    await fetch(`${BASE}/api/cards/${id}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'open' }),
    });
  }
  for (let i = 0; i < 2; i += 1) {
    await fetch(`${BASE}/api/cards/${id}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'reaction', reaction: 'love' }),
    });
  }
  const read = await (await fetch(`${BASE}/api/cards/${id}`)).json();
  assert.equal(read.openedCount, 2);
  assert.equal(read.reactions.love, 2);

  const denied = await fetch(`${BASE}/api/cards/${id}/activity`);
  assert.equal(denied.status, 401);

  const activity = await fetch(`${BASE}/api/cards/${id}/activity`, { headers: { 'x-owner-token': token } });
  assert.equal(activity.status, 200);
  const body = await activity.json();
  const opens = body.events.filter((event) => event.kind === 'open').length;
  const loves = body.events.filter((event) => event.kind === 'reaction' && event.reaction === 'love').length;
  assert.equal(opens, 1);
  assert.equal(loves, 1);
});

await check('public card page carries Open Graph metadata', async () => {
  const response = await fetch(`${BASE}/c/${id}`);
  assert.equal(response.status, 200);
  assert.equal((response.headers.get('content-type') || '').startsWith('text/html'), true);
  const html = await response.text();
  assert.equal((html.match(/property="og:title"/g) || []).length, 1);
  assert.equal((html.match(/property="og:description"/g) || []).length, 1);
  assert.equal((html.match(/property="og:image"/g) || []).length, 1);
  assert.equal((html.match(/name="twitter:title"/g) || []).length, 1);
  assert.match(html, /<title>For Api Test Recipient · MAGIC MOMENTS<\/title>/);
  assert.match(html, /property="og:title" content="For Api Test Recipient · MAGIC MOMENTS"/);
  assert.match(html, /property="og:image" content="https?:\/\/[^"]+\/api\/cards\/[^"]+\/preview/);
  assert.match(html, /property="og:url" content="/);
  assert.match(html, /name="twitter:card"/);
});

await check('unknown cards return 404 on API and page', async () => {
  const api = await fetch(`${BASE}/api/cards/${crypto.randomUUID()}`);
  assert.equal(api.status, 404);
  const page = await fetch(`${BASE}/c/${crypto.randomUUID()}`);
  assert.equal(page.status, 404);
});

await check('owner deletion removes the card, voice and preview', async () => {
  const response = await fetch(`${BASE}/api/cards/${id}`, {
    method: 'DELETE',
    headers: { 'x-owner-token': token },
  });
  assert.equal(response.status, 200);
  assert.equal((await fetch(`${BASE}/api/cards/${id}`)).status, 404);
  assert.equal((await fetch(`${BASE}/api/cards/${id}/voice`)).status, 404);
  assert.equal((await fetch(`${BASE}/api/cards/${id}/preview`)).status, 404);
});

console.log(results.join('\n'));
console.log(`\n${results.length - failures}/${results.length} API checks passed against ${BASE}`);
if (failures > 0) process.exit(1);
