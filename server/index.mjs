import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOllamaProvider } from './ollama-provider.mjs';
import { createTeacherServer, loadKnowledgeBase, loadLocalEnvironment } from './local-server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await loadLocalEnvironment(ROOT);
const knowledgeBase = await loadKnowledgeBase(ROOT);
const provider = createOllamaProvider({
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  model: process.env.OLLAMA_MODEL || 'qwen2.5:3b',
});
const requestedPort = Number.parseInt(process.env.PORT || '8787', 10);
const rateLimit = Number.parseInt(process.env.TEACHER_RATE_LIMIT_PER_MIN || '6', 10);
if (!Number.isInteger(requestedPort) || requestedPort < 1 || requestedPort > 65535) throw new Error('PORT inválida.');
if (!Number.isInteger(rateLimit) || rateLimit < 1 || rateLimit > 60) throw new Error('TEACHER_RATE_LIMIT_PER_MIN deve ficar entre 1 e 60.');
const server = createTeacherServer({ provider, knowledgeBase, staticRoot: ROOT, rateLimitPerMinute: rateLimit, host: '127.0.0.1' });
server.listen(requestedPort, '127.0.0.1', () => {
  console.log(`BIOVERSO local disponível em http://127.0.0.1:${requestedPort}`);
  console.log(`Provedor: Ollama local (${process.env.OLLAMA_MODEL || 'qwen2.5:3b'}); nenhuma chamada a API paga`);
  console.log('Confirme que o Ollama está em execução e que o modelo foi baixado.');
  console.log('Servidor limitado ao próprio computador; não o exponha à rede.');
});
