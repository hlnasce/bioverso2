import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createTeacherServer } from '../server/local-server.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const knowledgeBase = JSON.parse(await readFile(new URL('../assets/scientific-knowledge-base.json', import.meta.url), 'utf8'));
const provider = { complete: async ({ message, instructions }) => ({ text: `Simulação local: ${message.includes('nucleoide') ? 'região associada ao DNA' : 'resposta de teste'}. ${instructions.includes('nucleoide') ? 'Base consultada.' : ''}` }) };
const server = createTeacherServer({ provider, knowledgeBase, staticRoot: root, rateLimitPerMinute: 10 });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;
try {
  const health = await fetch(`${origin}/api/teacher/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).storage, 'none');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.match(health.headers.get('content-security-policy'), /object-src 'none'/);
  assert.match(health.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(health.headers.get('content-security-policy'), /https:\/\/cdn\.jsdelivr\.net/);
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const importMap = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(importMap, 'o mapa de módulos inline deve existir');
  const importMapHash = createHash('sha256').update(importMap[1]).digest('base64');
  assert.ok(health.headers.get('content-security-policy').includes(`'sha256-${importMapHash}'`));
  const good = await fetch(`${origin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ message: 'O nucleoide é um núcleo?', context: { selectedStructureId: 'nucleoid' } }) });
  assert.equal(good.status, 200);
  assert.equal(good.headers.get('cache-control'), 'no-store');
  const payload = await good.json();
  assert.match(payload.answer, /região associada ao DNA/);
  assert.ok(payload.referenceIds.includes('structure-ncbi'));
  const badOrigin = await fetch(`${origin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://example.org' }, body: JSON.stringify({ message: 'teste' }) });
  assert.equal(badOrigin.status, 403);
  const traversal = await fetch(`${origin}/server/index.mjs`);
  assert.equal(traversal.status, 404);
  const secretFile = await fetch(`${origin}/.env`);
  assert.equal(secretFile.status, 404);
  const wrongContentType = await fetch(`${origin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'teste' });
  assert.equal(wrongContentType.status, 415);
  const oversized = await fetch(`${origin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'x'.repeat(17000) }) });
  assert.equal(oversized.status, 413);
  const wrongMethod = await fetch(`${origin}/api/teacher/chat`);
  assert.equal(wrongMethod.status, 405);
} finally {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
const unconfigured = createTeacherServer({ provider: null, knowledgeBase, staticRoot: root, rateLimitPerMinute: 10 });
await new Promise((resolve) => unconfigured.listen(0, '127.0.0.1', resolve));
const unconfiguredOrigin = `http://127.0.0.1:${unconfigured.address().port}`;
try {
  const health = await fetch(`${unconfiguredOrigin}/api/teacher/health`);
  assert.equal((await health.json()).configured, false);
  const response = await fetch(`${unconfiguredOrigin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Pergunta sem chave configurada' }) });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'teacher_not_configured');
} finally {
  await new Promise((resolve, reject) => unconfigured.close((error) => error ? reject(error) : resolve()));
}
const limited = createTeacherServer({ provider, knowledgeBase, staticRoot: root, rateLimitPerMinute: 1 });
await new Promise((resolve) => limited.listen(0, '127.0.0.1', resolve));
const limitedOrigin = `http://127.0.0.1:${limited.address().port}`;
try {
  const first = await fetch(`${limitedOrigin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'primeira pergunta' }) });
  assert.equal(first.status, 200);
  const second = await fetch(`${limitedOrigin}/api/teacher/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'segunda pergunta' }) });
  assert.equal(second.status, 429);
  assert.ok(Number(second.headers.get('retry-after')) > 0);
} finally {
  await new Promise((resolve, reject) => limited.close((error) => error ? reject(error) : resolve()));
}
console.log('Servidor local aprovado: cabeçalhos, origem, limite de tamanho/frequência, cache, métodos e bloqueio de arquivos sensíveis.');
