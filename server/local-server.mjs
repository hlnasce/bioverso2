import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateTeacherRequest, InputError } from './teacher-input.mjs';
import { buildTeacherInstructions } from './scientific-grounding.mjs';
import { ProviderError } from './ollama-provider.mjs';
import { buildPedagogicalGuidance } from './pedagogical-engine.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(HERE, '..');
const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'], ['.svg', 'image/svg+xml'],
  ['.glb', 'model/gltf-binary'], ['.woff2', 'font/woff2'], ['.txt', 'text/plain; charset=utf-8'],
]);
const MAX_BODY = 16 * 1024;
const SAFE_STATIC_ROOT_FILES = new Set(['index.html', 'guia-visual.html', 'favicon.svg']);

function headers(extra = {}) {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'X-Permitted-Cross-Domain-Policies': 'none',
    'Permissions-Policy': 'camera=(self), microphone=(self)',
    'Content-Security-Policy': [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "script-src 'self' 'sha256-tqobcadY57Z95LgjMhVXdUGdz4c5PB8bZNym0W3YU5o=' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://unpkg.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self' http://localhost:* http://127.0.0.1:* http://[::1]:* https://cdn.jsdelivr.net https://storage.googleapis.com",
      "worker-src 'self' blob:",
      "media-src 'self' blob:",
      "frame-src 'none'",
    ].join('; '),
    ...extra,
  };
}
function sendJson(res, status, value, extra = {}) {
  const data = JSON.stringify(value);
  res.writeHead(status, headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(data), ...extra }));
  res.end(data);
}
function localHost(host = '') { return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host); }
function originIsSame(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return localHost(parsed.host) && parsed.host === req.headers.host;
  } catch { return false; }
}
async function readJson(req) {
  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') throw new InputError('O tipo de conteúdo deve ser application/json.', 415);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new InputError('A solicitação excede o limite de tamanho.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new InputError('JSON inválido.'); }
}
function makeRateLimiter(limit, windowMs = 60_000) {
  const hits = new Map();
  return (key, now = Date.now()) => {
    for (const [client, values] of hits) {
      const recent = values.filter((time) => now - time < windowMs);
      if (recent.length) hits.set(client, recent); else hits.delete(client);
    }
    const values = hits.get(key) || [];
    if (values.length >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((values[0] + windowMs - now) / 1000)) };
    values.push(now); hits.set(key, values);
    if (hits.size > 1000) hits.delete(hits.keys().next().value);
    return { allowed: true };
  };
}

export function createTeacherServer({
  provider = null,
  knowledgeBase,
  staticRoot = DEFAULT_ROOT,
  rateLimitPerMinute = 6,
  host = '127.0.0.1',
} = {}) {
  if (!knowledgeBase) throw new Error('A base científica é obrigatória para iniciar o servidor.');
  const rootPromise = realpath(staticRoot);
  const allowRequest = makeRateLimiter(rateLimitPerMinute);

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!localHost(req.headers.host || '')) return sendJson(res, 403, { error: 'local_only' });
    if (!originIsSame(req)) return sendJson(res, 403, { error: 'origin_not_allowed' });

    if (req.method === 'GET' && url.pathname === '/api/teacher/health') {
      return sendJson(res, 200, { status: 'ok', configured: Boolean(provider), storage: 'none' });
    }
    if (url.pathname === '/api/teacher/chat') {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' }, { Allow: 'POST' });
      const allowance = allowRequest(req.socket.remoteAddress || 'local');
      if (!allowance.allowed) return sendJson(res, 429, { error: 'local_rate_limit' }, { 'Retry-After': String(allowance.retryAfter) });
      if (!provider) return sendJson(res, 503, { error: 'teacher_not_configured', message: 'O serviço de IA não foi configurado neste servidor.' });
      try {
        const raw = await readJson(req);
        const input = validateTeacherRequest(raw, knowledgeBase);
        const pedagogy = buildPedagogicalGuidance({ mode: input.mode, level: input.level, context: input.context, history: input.history });
        const grounding = buildTeacherInstructions({ knowledgeBase, mode: input.mode, level: input.level, context: input.context, message: input.message });
        const instructions = `${grounding.instructions}\n\nEstratégia do motor pedagógico BIOVERSO:\n${pedagogy.instructions}`;
        const answer = await provider.complete({ message: input.message, history: input.history, instructions });
        return sendJson(res, 200, { answer: answer.text, mode: input.mode, level: input.level, groundedIds: grounding.groundedIds, referenceIds: grounding.referenceIds });
      } catch (error) {
        if (error instanceof InputError) return sendJson(res, error.status, { error: 'invalid_request', message: error.message });
        if (error instanceof ProviderError) {
          const message = error.code === 'model_not_found'
            ? 'O modelo local não foi encontrado. Baixe o modelo configurado no Ollama e tente novamente.'
            : error.code === 'provider_timeout'
              ? 'O modelo local demorou demais para responder. Tente novamente ou use o material científico local.'
              : 'O serviço local de IA está indisponível. Inicie o Ollama, confira o modelo configurado e tente novamente.';
          return sendJson(res, error.status, { error: error.code, message });
        }
        return sendJson(res, 500, { error: 'internal_error', message: 'Não foi possível processar a pergunta.' });
      }
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD' });
    try {
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/index.html';
      const segments = pathname.split('/').filter(Boolean);
      if (segments.some((part) => part.startsWith('.') || part === '..' || part.toLowerCase() === 'server' || part.toLowerCase() === 'tests')) {
        return sendJson(res, 404, { error: 'not_found' });
      }
      if (segments.length === 1 && !SAFE_STATIC_ROOT_FILES.has(segments[0])) return sendJson(res, 404, { error: 'not_found' });
      const root = await rootPromise;
      const fullPath = await realpath(path.resolve(root, `.${pathname}`));
      if (!fullPath.startsWith(`${root}${path.sep}`) && fullPath !== root) return sendJson(res, 404, { error: 'not_found' });
      const ext = path.extname(fullPath).toLowerCase();
      const type = MIME.get(ext);
      if (!type) return sendJson(res, 404, { error: 'not_found' });
      const contents = await readFile(fullPath);
      res.writeHead(200, headers({ 'Content-Type': type, 'Content-Length': contents.length, 'Cache-Control': ext === '.html' ? 'no-cache' : 'private, max-age=3600' }));
      res.end(req.method === 'HEAD' ? undefined : contents);
    } catch {
      return sendJson(res, 404, { error: 'not_found' });
    }
  });
  server.localHost = host;
  return server;
}

export async function loadKnowledgeBase(projectRoot = DEFAULT_ROOT) {
  return JSON.parse(await readFile(path.join(projectRoot, 'assets', 'scientific-knowledge-base.json'), 'utf8'));
}

export async function loadLocalEnvironment(projectRoot = DEFAULT_ROOT) {
  const envPath = path.join(projectRoot, '.env');
  let text = '';
  try { text = await readFile(envPath, 'utf8'); } catch { return; }
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1] in process.env) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}
