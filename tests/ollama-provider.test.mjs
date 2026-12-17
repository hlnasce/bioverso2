import assert from 'node:assert/strict';
import { createOllamaProvider, ProviderError } from '../server/ollama-provider.mjs';

let captured;
const provider = createOllamaProvider({
  fetchImpl: async (url, options) => {
    captured = { url, options, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ message: { role: 'assistant', content: 'Resposta local simulada.' }, prompt_eval_count: 30, eval_count: 12 }) };
  },
});
const result = await provider.complete({ message: 'O que é nucleoide?', history: [{ role: 'user', content: 'Olá' }], instructions: 'Responda em pt-BR.' });
assert.equal(result.text, 'Resposta local simulada.');
assert.equal(result.model, 'qwen2.5:3b');
assert.equal(captured.url, 'http://127.0.0.1:11434/api/chat');
assert.equal(captured.body.stream, false);
assert.equal(captured.body.messages[0].role, 'system');
assert.equal(captured.body.messages[0].content, 'Responda em pt-BR.');
assert.equal(captured.body.messages.at(-1).content, 'O que é nucleoide?');
assert.equal(captured.body.messages[1].content, 'Olá');
assert.deepEqual(result.usage, { inputTokens: 30, outputTokens: 12 });
assert.equal('Authorization' in captured.options.headers, false);

assert.throws(() => createOllamaProvider({ baseUrl: 'https://api.example.com' }), /endereço HTTP local/);
assert.throws(() => createOllamaProvider({ baseUrl: 'http://192.168.1.10:11434' }), /endereço HTTP local/);

let missingModel;
try {
  await createOllamaProvider({ fetchImpl: async () => ({ ok: false, status: 404 }) }).complete({ message: 'teste', instructions: 'teste' });
} catch (error) { missingModel = error; }
assert.ok(missingModel instanceof ProviderError);
assert.equal(missingModel.code, 'model_not_found');

let unavailable;
try {
  await createOllamaProvider({ fetchImpl: async () => { throw new Error('offline'); } }).complete({ message: 'teste', instructions: 'teste' });
} catch (error) { unavailable = error; }
assert.equal(unavailable.code, 'provider_unavailable');
console.log('Adaptador Ollama aprovado com transporte simulado; nenhuma chamada externa ou cobrança foi feita.');
