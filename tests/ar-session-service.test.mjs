import assert from 'node:assert/strict';
import { explainARSupport, detectARSupport, createARSessionInit, requestARSession, arErrorMessage } from '../assets/ar-session-service.js';

let count = 0;
const check = (label, fn) => { fn(); count++; console.log(`✓ ${label}`); };
check('bloqueia contexto inseguro', () => assert.equal(explainARSupport({ secureContext: false, xr: {} }).code, 'insecure-context'));
check('não presume WebXR sem navigator.xr', () => assert.equal(explainARSupport({ secureContext: true, xr: null }).code, 'webxr-unavailable'));
check('detecta suporte de sessão informado pelo navegador', async () => {});
assert.equal((await detectARSupport({ secureContext: true, xr: { isSessionSupported: async (mode) => mode === 'immersive-ar' } })).supported, true);
assert.equal((await detectARSupport({ secureContext: true, xr: { isSessionSupported: async () => false } })).supported, false);
assert.equal((await detectARSupport({ secureContext: true, xr: { isSessionSupported: async () => { throw new Error('unavailable'); } } })).code, 'capability-check-failed');
count++;
check('exige hit-test real e trata âncoras como opcionais', () => {
  const init = createARSessionInit({ id: 'overlay' });
  assert.deepEqual(init.requiredFeatures, ['hit-test']);
  assert.ok(init.optionalFeatures.includes('anchors'));
  assert.equal(init.domOverlay.root.id, 'overlay');
});
check('solicita uma sessão immersive-ar com parâmetros verificáveis', async () => {});
let call;
const fakeSession = { end() {} };
assert.equal(await requestARSession({ xr: { requestSession: async (...args) => { call = args; return fakeSession; } }, domOverlayRoot: null }), fakeSession);
assert.equal(call[0], 'immersive-ar');
assert.ok(call[1].requiredFeatures.includes('hit-test'));
count++;
check('mensagens distinguem recusa, incompatibilidade e conflito de câmera', () => {
  assert.match(arErrorMessage({ name: 'NotAllowedError' }), /recusado/);
  assert.match(arErrorMessage({ name: 'NotSupportedError' }), /hit-test/);
  assert.match(arErrorMessage({ name: 'InvalidStateError' }), /sessão imersiva/);
});
console.log(`Fase 7 · sessão/compatibilidade: ${count} verificações passaram.`);
