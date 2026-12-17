const DEFAULT_MODEL = 'qwen2.5:3b';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export class ProviderError extends Error {
  constructor(code, status = 503) { super(code); this.code = code; this.status = status; }
}

function localEndpoint(baseUrl) {
  let parsed;
  try { parsed = new URL(baseUrl); } catch { throw new Error('OLLAMA_BASE_URL inválida.'); }
  if (parsed.protocol !== 'http:' || !LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase()) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('OLLAMA_BASE_URL deve apontar apenas para um endereço HTTP local (localhost/127.0.0.1/[::1]).');
  }
  return `${parsed.origin}/api/chat`;
}

export function createOllamaProvider({
  baseUrl = 'http://127.0.0.1:11434',
  model = DEFAULT_MODEL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 90000,
} = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('O ambiente não oferece fetch.');
  if (typeof model !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(model)) throw new Error('OLLAMA_MODEL inválido.');
  const endpoint = localEndpoint(baseUrl);
  return {
    name: 'ollama-local-chat',
    async complete({ message, history = [], instructions }) {
      const messages = [
        { role: 'system', content: instructions },
        ...history.map(({ role, content }) => ({ role, content })),
        { role: 'user', content: message },
      ];
      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, messages, stream: false, keep_alive: '5m', options: { num_predict: 500 } }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new ProviderError('provider_timeout', 504);
        throw new ProviderError('provider_unavailable', 503);
      }
      if (!response.ok) {
        if (response.status === 404) throw new ProviderError('model_not_found', 503);
        throw new ProviderError('provider_unavailable', 503);
      }
      let payload;
      try { payload = await response.json(); } catch { throw new ProviderError('provider_invalid_response', 502); }
      const text = typeof payload?.message?.content === 'string' ? payload.message.content.trim() : '';
      if (!text || text.length > 6000) throw new ProviderError('provider_invalid_response', 502);
      return {
        text,
        model,
        usage: Number.isFinite(payload.prompt_eval_count) || Number.isFinite(payload.eval_count)
          ? { inputTokens: payload.prompt_eval_count ?? null, outputTokens: payload.eval_count ?? null }
          : null,
      };
    },
  };
}
